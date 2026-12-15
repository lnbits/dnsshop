use crate::{
    Result,
    lnbits::extension::host as wit,
    model::{Domain, Order, Stage, content, hex},
};
use serde_json::{Value, json};

const API: &str = "https://api.cloudflare.com/client/v4/zones";
const ERROR: &str = "Could not verify the Cloudflare response.";

#[derive(PartialEq, Debug)]
pub enum Lookup {
    Free,
    Owned(String),
    Conflict,
}

pub fn verify(zone: &Domain) -> Result<()> {
    let value = request(zone, "", None)?;
    let info = &value["result"];
    if info["name"] != zone.domain || info["id"] != zone.cf_zone_id || info["status"] != "active" {
        return Err("The active Cloudflare zone must match this domain.");
    }
    Ok(())
}

pub fn lookup(zone: &Domain, order: &Order) -> Result<Lookup> {
    let result = request(
        zone,
        &format!("/dns_records?name.exact={}&per_page=5", order.fqdn()),
        None,
    )?;
    classify(order, &result)
}

pub fn classify(order: &Order, result: &Value) -> Result<Lookup> {
    let rows = result["result"].as_array().ok_or(ERROR)?;
    if result["result_info"]["total_count"].as_u64() != Some(rows.len() as u64) {
        return Err(ERROR);
    }
    if rows.is_empty() {
        return Ok(Lookup::Free);
    }
    if rows.len() == 1 {
        let record = &rows[0];
        if record["name"] == order.fqdn()
            && record["type"] == record_type(order)
            && record["comment"] == marker(order)
            && let Some(id) = record["id"].as_str().filter(|v| hex(v, 32))
            && record["proxied"] != true
            && matches_data(order, record)?
        {
            return Ok(Lookup::Owned(id.into()));
        }
    }
    Ok(Lookup::Conflict)
}

pub fn create(zone: &Domain, order: &Order) -> Result<()> {
    if !order.paid || order.state != Stage::Provisioning {
        return Err("DNS is reserved for paid orders.");
    }
    request(zone, "/dns_records", Some(payload(order)?))?;
    Ok(())
}

pub fn payload(order: &Order) -> Result {
    let mut value = json!({"name":order.fqdn(),"type":record_type(order),"comment":marker(order),"ttl":1,"proxied":false});
    match order.record_type.as_str() {
        "TXT" | "SPF" => {
            value["content"] = json!(json!(order.ip).to_string());
        }
        "A" | "AAAA" | "CNAME" | "MX" | "NS" => {
            value["content"] = json!(order.ip);
            if order.record_type == "MX" {
                value["priority"] = json!(10)
            }
        }
        _ => value["data"] = serde_json::from_str(&order.ip).map_err(|_| "Invalid DNS data.")?,
    }
    if order.record_type == "URI" {
        value["priority"] = json!(10);
    }
    Ok(value)
}

pub fn notify(order: &Order) -> Result<bool> {
    let mut record = payload(order)?;
    record["id"] = json!(order.record_id);
    let body = json!({"domain":order.domain_name,"subdomain":order.subdomain,
 "record_type":order.record_type,"email":order.email,"ip":order.ip,"cost:":format!("{} sats",order.sats),
 "duration":format!("{} days",order.duration),"cf_response":{"success":true,"result":record}});
    let r = wit::http_request(&wit::HttpRequestOptions {
        method: "POST".into(),
        url: order.webhook.clone(),
        headers: vec![
            ("Content-Type".into(), "application/json".into()),
            ("Idempotency-Key".into(), order.id.clone()),
        ],
        body: Some(body.to_string()),
    });
    Ok((200..300).contains(&r.status_code))
}

fn record_type(order: &Order) -> &str {
    if order.record_type == "SPF" {
        "TXT"
    } else {
        &order.record_type
    }
}

fn marker(order: &Order) -> String {
    format!("dnsshop:{}", order.id)
}
fn matches_data(order: &Order, record: &Value) -> Result<bool> {
    let expected = payload(order)?;
    if expected.get("priority").is_some() && record["priority"] != expected["priority"] {
        return Ok(false);
    }
    if let Some(data) = expected.get("data") {
        return Ok(record["data"] == *data);
    }
    let Some(value) = record["content"].as_str() else {
        return Ok(false);
    };
    Ok(content(&order.record_type, value).ok().as_deref() == Some(&order.ip))
}
fn request(zone: &Domain, path: &str, body: Option<Value>) -> Result {
    let r = wit::http_request(&wit::HttpRequestOptions {
        method: if body.is_some() { "POST" } else { "GET" }.into(),
        url: format!("{API}/{}{path}", zone.cf_zone_id),
        headers: vec![
            ("Authorization".into(), format!("Bearer {}", zone.cf_token)),
            ("Content-Type".into(), "application/json".into()),
        ],
        body: body.map(|data| data.to_string()),
    });
    if !(200..300).contains(&r.status_code) {
        return Err("Cloudflare rejected the request. Check the zone and token permissions.");
    }
    let value: Value = serde_json::from_str(&r.body).map_err(|_| ERROR)?;
    if value["success"] != true {
        return Err(ERROR);
    }
    Ok(value)
}
