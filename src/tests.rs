use crate::{
    cloudflare::{self, Lookup},
    model::{Domain, Order, Stage},
    parse,
};
use serde_json::{Value, json};

fn settings() -> Value {
    json!({"domain":"Shop.Example","wallet":"seller","cf_zone_id":"a".repeat(32),"cf_token":"test-only","description":"Example","allowed_record_types":"A, AAAA, TXT, CNAME, MX","cost":21,"webhook":"https://hook.example/secret?key=data"})
}
fn zone() -> Domain {
    Domain::new("zone".into(), 10, parse(settings()).unwrap(), None).unwrap()
}
fn purchase() -> Value {
    json!({"domain":"zone","subdomain":"Tea","record_type":"A","email":"tea@example.org","ip":"192.0.2.3","duration":5,"sats":105})
}
fn reserve(v: Value) -> crate::Result<Order> {
    Order::reserve("order".into(), 20, &zone(), parse(v)?)
}
fn order() -> Order {
    reserve(purchase()).unwrap()
}
fn hash() -> String {
    "ab".repeat(32)
}

#[test]
fn projections_hide_secrets_and_public_identifiers() {
    let d = zone();
    for owner in [true, false] {
        let result = d.view(owner);
        for field in ["cf_token", "cf_zone_id"] {
            assert!(result.get(field).is_none())
        }
        assert!(!result.to_string().contains("secret"));
        assert_eq!(result.get("wallet").is_some(), owner);
        assert_eq!(result.get("webhook").is_some(), owner);
    }
    let row = order();
    assert_eq!(row.fqdn(), "tea.shop.example");
    assert!(!row.view().to_string().contains("secret"));
    assert_eq!(parse::<Order>(json!(row)).unwrap().fqdn(), row.fqdn());
}

#[test]
fn safety_checks_on_zone_and_callback() {
    for (field, bad) in [
        ("cf_zone_id", "../../x"),
        ("cf_token", "x\r\nAuthorization: forge"),
        ("domain", "*.example.org"),
        ("domain", "test..example"),
        ("webhook", "http://hook.example/"),
        ("webhook", "https://user:pw@host.example/"),
        ("webhook", "https://127.0.0.1/x"),
        ("webhook", "https://api.cloudflare.com/"),
        ("webhook", "https://a.example:65536"),
        ("allowed_record_types", "A, AXFR"),
    ] {
        let mut v = settings();
        v[field] = json!(bad);
        assert!(
            Domain::new("id".into(), 1, parse(v).unwrap(), None).is_err(),
            "{field}"
        );
    }
}

#[test]
fn update_retains_write_only_credentials() {
    let d = zone();
    let mut data = settings();
    for key in ["cf_zone_id", "cf_token", "webhook"] {
        data.as_object_mut().unwrap().remove(key);
    }
    let updated = Domain::new(d.id.clone(), 999, parse(data).unwrap(), Some(&d)).unwrap();
    assert_eq!(d.cf_token, updated.cf_token);
    assert_eq!(d.cf_zone_id, updated.cf_zone_id);
    assert_eq!(d.webhook, updated.webhook);
    assert_eq!(d.time, updated.time);
}

#[test]
fn price_is_authoritative() {
    for (field, bad) in [
        ("sats", json!(104)),
        ("sats", json!(106)),
        ("sats", json!(105.1)),
        ("duration", json!(0)),
        ("duration", json!(-1)),
        ("duration", json!(u64::MAX)),
    ] {
        let mut p = purchase();
        p[field] = bad;
        assert!(reserve(p).is_err());
    }
    let mut p = purchase();
    p["sats"] = json!(2_100_000_000_000_000u64);
    p["duration"] = json!(100_000_000_000_000u64);
    assert!(reserve(p).is_ok());
}

#[test]
fn purchase_rejects_spoofing_and_bad_records() {
    for (field, bad) in [
        ("ip", "1.2.3"),
        ("domain", "another-zone"),
        ("subdomain", "*"),
        ("subdomain", "-host"),
        ("subdomain", "a.b"),
        ("subdomain", "../abc?"),
        ("record_type", "AA"),
        ("record_type", "NS"),
        ("email", "invalid@"),
        ("email", "a@b.c?bcc=c@d.e"),
    ] {
        let mut data = purchase();
        data[field] = json!(bad);
        assert!(reserve(data).is_err(), "{field}");
    }
    let mut p = purchase();
    p["subdomain"] = json!("a".repeat(63));
    assert!(reserve(p.clone()).is_ok());
    p["subdomain"] = json!("a".repeat(64));
    assert!(reserve(p).is_err());
}

#[test]
fn validate_event_binding() {
    let mut o = order();
    o.bind(&hash()).unwrap();
    let evt = json!({"extension":"dnsshop","status":"success","amount":105000,"walletId":"seller","pending":false,"paymentHash":hash(),"extra":{"source_id":"order"}});
    assert!(o.validate_event(&evt).is_ok());
    for (k, v) in [
        ("amount", json!(-105000)),
        ("amount", json!(105)),
        ("pending", json!(true)),
        ("status", json!("failed")),
        ("extension", json!("another")),
        ("walletId", json!("buyer")),
        ("paymentHash", json!("ff".repeat(32))),
        ("extra", json!({"source_id":"another"})),
    ] {
        let mut invalid = evt.clone();
        invalid[k] = v;
        assert!(o.validate_event(&invalid).is_err());
    }
}
#[test]
fn no_double_credit_or_rebinding() {
    let mut d = zone();
    let mut o = order();
    assert!(o.settle(&mut d, 105000).is_err());
    o.bind(&hash()).unwrap();
    assert!(o.bind(&hash()).is_err());
    for msat in [-105000, 0, 105, 104999, 105001] {
        assert!(o.settle(&mut d, msat).is_err());
    }
    assert_eq!(d.amountmade, 0);
    o.settle(&mut d, 105000).unwrap();
    assert_eq!(o.state, Stage::Paid);
    assert!(o.settle(&mut d, 105000).is_err());
    assert_eq!(d.amountmade, 105);
}
#[test]
fn recovery_requires_marker_exact_target_and_complete_lookup() {
    let o = order();
    let mut record = cloudflare::payload(&o).unwrap();
    let id = "ab".repeat(16);
    record["id"] = json!(id);
    let lookup = |row: Value| {
        cloudflare::classify(&o, &json!({"result":[row],"result_info":{"total_count":1}})).unwrap()
    };
    assert_eq!(lookup(record.clone()), Lookup::Owned(id));
    for (field, bad) in [
        ("name", "other.example"),
        ("comment", "dnsshop:other"),
        ("content", "192.0.2.4"),
        ("type", "TXT"),
        ("id", "invalid"),
    ] {
        let mut foreign = record.clone();
        foreign[field] = json!(bad);
        assert_eq!(lookup(foreign), Lookup::Conflict)
    }
    assert!(cloudflare::classify(&o, &json!({"result":[]})).is_err());
    assert!(
        cloudflare::classify(&o, &json!({"result":[],"result_info":{"total_count":1}})).is_err()
    );
    assert_eq!(
        cloudflare::classify(&o, &json!({"result":[],"result_info":{"total_count":0}})).unwrap(),
        Lookup::Free
    );
    assert_eq!(
        cloudflare::classify(
            &o,
            &json!({"result":[record,record],"result_info":{"total_count":2}})
        )
        .unwrap(),
        Lookup::Conflict
    );
}

#[test]
fn cloudflare_records_are_scoped_and_structured() {
    use crate::model::content;
    let mut row = order();
    row.record_type = "TXT".into();
    row.ip = content("TXT", "hello").unwrap();
    assert_eq!(cloudflare::payload(&row).unwrap()["content"], "\"hello\"");
    row.record_type = "SPF".into();
    row.ip = content("SPF", "v=spf1 -all").unwrap();
    assert_eq!(cloudflare::payload(&row).unwrap()["type"], "TXT");
    assert!(content("SPF", "invalid").is_err());
    let mut p = purchase();
    p["record_type"] = json!("CNAME");
    p["ip"] = json!("TEA.shop.example.");
    assert!(reserve(p).is_err());
    for (kind, input) in [
        ("AAAA", "2001:db8::1"),
        ("CNAME", "alias.example.org"),
        ("NS", "ns.example.org"),
        ("MX", "mail.example.org"),
        (
            "SRV",
            r#"{"port":443,"priority":0,"target":"service.example.org","weight":10}"#,
        ),
        ("HTTPS", r#"{"priority":1,"target":".","value":"alpn=h2"}"#),
        ("URI", r#"{"weight":1,"target":"https://example.org"}"#),
    ] {
        row.record_type = kind.into();
        row.ip = content(kind, input).unwrap();
        let mut record = cloudflare::payload(&row).unwrap();
        record["id"] = json!("a".repeat(32));
        assert_eq!(
            cloudflare::classify(
                &row,
                &json!({"result":[record],"result_info":{"total_count":1}})
            )
            .unwrap(),
            Lookup::Owned("a".repeat(32))
        );
    }
    for bad in [
        r#"{"name":"unrelated.example"}"#,
        r#"{"port":65536,"priority":0,"target":"example.com","weight":0}"#,
        r#"{"port":80,"priority":0,"target":"../x","weight":0}"#,
    ] {
        assert!(content("SRV", bad).is_err());
    }
}
