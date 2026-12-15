use crate::Result;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::net::{Ipv4Addr, Ipv6Addr};

const RECORD_TYPES: &str =
    "A AAAA CNAME HTTPS TXT SRV LOC MX NS SPF CERT DNSKEY DS NAPTR SMIMEA SSHFP SVCB TLSA URI";
const MAX_SAT: u64 = 2_100_000_000_000_000;

#[derive(Deserialize, Serialize, Clone)]
pub struct Domain {
    pub id: String,
    pub wallet: String,
    pub domain: String,
    pub cf_token: String,
    pub cf_zone_id: String,
    pub webhook: String,
    pub description: String,
    pub cost: u64,
    pub allowed_record_types: String,
    pub amountmade: u64,
    pub time: u64,
}
#[derive(Deserialize)]
pub struct Settings {
    wallet: String,
    domain: String,
    #[serde(default)]
    cf_token: String,
    #[serde(default)]
    cf_zone_id: String,
    webhook: Option<String>,
    description: String,
    cost: u64,
    allowed_record_types: String,
}

impl Domain {
    pub fn new(id: String, time: u64, settings: Settings, prior: Option<&Self>) -> Result<Self> {
        let Settings {
            wallet,
            domain,
            mut cf_token,
            mut cf_zone_id,
            webhook,
            description,
            cost,
            allowed_record_types,
        } = settings;
        let domain = domain.trim_end_matches('.').to_ascii_lowercase();
        let webhook =
            webhook.unwrap_or_else(|| prior.map_or_else(String::new, |d| d.webhook.clone()));
        if let Some(old) = prior {
            if cf_token.is_empty() {
                cf_token = old.cf_token.clone()
            }
            if cf_zone_id.is_empty() {
                cf_zone_id = old.cf_zone_id.clone()
            }
        }
        if !hostname(&domain)
            || domain.len() > 251
            || !hex(&cf_zone_id, 32)
            || cf_token.is_empty()
            || cf_token.len() > 512
            || !cf_token.bytes().all(|c| c.is_ascii_graphic())
        {
            return Err("Check the domain, Cloudflare zone ID and token.");
        }
        if !webhook.is_empty() && !valid_webhook(&webhook) {
            return Err("Use an approved public HTTPS webhook.");
        }
        if cost == 0 || cost > MAX_SAT || description.len() > 2048 || description.contains('\0') {
            return Err("Enter a positive price in whole sats and a description up to 2048 bytes.");
        }
        let mut records = vec![];
        for item in allowed_record_types.split(',').map(str::trim) {
            if !RECORD_TYPES.split_whitespace().any(|r| r == item) || records.contains(&item) {
                return Err("Select valid record types.");
            }
            records.push(item);
        }
        Ok(Self {
            id,
            wallet,
            domain,
            cf_token,
            cf_zone_id,
            webhook,
            description,
            cost,
            allowed_record_types: records.join(", "),
            amountmade: prior.map_or(0, |old| old.amountmade),
            time: prior.map_or(time, |old| old.time),
        })
    }
    pub fn view(&self, owner: bool) -> Value {
        let mut v = json!({"id":self.id,"domain":self.domain,"description":self.description,"cost":self.cost,"allowed_record_types":self.allowed_record_types});
        if owner {
            v["wallet"] = json!(self.wallet);
            v["webhook"] = json!(
                self.webhook
                    .split(['?', '#'])
                    .next()
                    .and_then(|s| s.strip_prefix("https://"))
                    .and_then(|s| s.split('/').next())
                    .map_or(String::new(), |s| format!("https://{s}/…"))
            );
            v["amountmade"] = json!(self.amountmade);
            v["time"] = json!(self.time);
        }
        v
    }
}

#[derive(Deserialize)]
pub struct Purchase {
    domain: String,
    subdomain: String,
    #[serde(default)]
    email: String,
    ip: String,
    sats: u64,
    duration: u64,
    record_type: String,
}

#[derive(Deserialize, Serialize, PartialEq, Debug, Clone, Copy)]
#[serde(rename_all = "snake_case")]
pub enum Stage {
    Issuing,
    Pending,
    Expired,
    Paid,
    Provisioning,
    Conflict,
    Complete,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct Order {
    pub id: String,
    pub domain: String,
    pub domain_name: String,
    pub wallet: String,
    pub subdomain: String,
    pub ip: String,
    pub record_type: String,
    pub email: String,
    pub sats: u64,
    pub duration: u64,
    pub time: u64,
    pub payment_hash: String,
    pub state: Stage,
    pub paid: bool,
    pub webhook: String,
    pub delivery: String,
    pub record_id: String,
    pub active: bool,
    pub checked: u64,
}

impl Order {
    pub fn reserve(id: String, time: u64, zone: &Domain, input: Purchase) -> Result<Self> {
        let Purchase {
            domain,
            subdomain,
            email,
            ip,
            sats,
            duration,
            record_type,
        } = input;
        let subdomain = subdomain.to_ascii_lowercase();
        if domain != zone.id || !label(&subdomain) || subdomain.len() + zone.domain.len() + 1 > 253
        {
            return Err("Invalid domain or subdomain.");
        }
        if duration == 0
            || zone.cost.checked_mul(duration) != Some(sats)
            || sats > MAX_SAT
            || sats == 0
        {
            return Err("Invalid price or duration.");
        }
        if !email.is_empty()
            && (email.len() > 254
                || !email.is_ascii()
                || email.bytes().any(|b| {
                    b.is_ascii_control() || b.is_ascii_whitespace() || b"?#&".contains(&b)
                })
                || !email
                    .split_once('@')
                    .is_some_and(|(local, host)| !local.is_empty() && hostname(host)))
        {
            return Err("Invalid email address.");
        }
        if !zone
            .allowed_record_types
            .split(", ")
            .any(|r| r == record_type)
        {
            return Err("Record type not allowed.");
        }
        let ip = content(&record_type, &ip)?;
        if record_type == "CNAME" && ip == format!("{subdomain}.{}", zone.domain) {
            return Err("A CNAME cannot point to itself.");
        }
        Ok(Self {
            id,
            domain,
            domain_name: zone.domain.clone(),
            wallet: zone.wallet.clone(),
            subdomain,
            ip,
            record_type,
            email,
            sats,
            duration,
            time,
            payment_hash: String::new(),
            state: Stage::Issuing,
            paid: false,
            webhook: zone.webhook.clone(),
            delivery: String::new(),
            record_id: String::new(),
            active: true,
            checked: 0,
        })
    }
    pub fn fqdn(&self) -> String {
        format!("{}.{}", self.subdomain, self.domain_name)
    }
    pub fn bind(&mut self, hash: &str) -> Result<()> {
        if !hex(hash, 64) || self.state != Stage::Issuing || !self.payment_hash.is_empty() {
            return Err("Invoice already bound or invalid.");
        }
        self.payment_hash = hash.to_owned();
        self.state = Stage::Pending;
        Ok(())
    }
    pub fn validate_event(&self, evt: &Value) -> Result<()> {
        if evt["extension"] != "dnsshop"
            || evt["status"] != "success"
            || evt["pending"] != false
            || evt["amount"] != self.sats * 1000
            || evt["walletId"] != self.wallet
            || evt["extra"]["source_id"] != self.id
            || (!self.payment_hash.is_empty() && evt["paymentHash"] != self.payment_hash)
        {
            return Err("Payment event does not match the order.");
        }
        Ok(())
    }
    pub fn settle(&mut self, domain: &mut Domain, msat: i64) -> Result<()> {
        if self.state != Stage::Pending
            || self.paid
            || self.payment_hash.is_empty()
            || domain.id != self.domain
            || self.domain_name != domain.domain
            || self.wallet != domain.wallet
            || msat <= 0
            || self.sats.checked_mul(1000) != Some(msat as u64)
        {
            return Err("Settlement does not match the order.");
        }
        domain.amountmade = domain
            .amountmade
            .checked_add(self.sats)
            .filter(|n| *n <= i64::MAX as u64)
            .ok_or("Revenue limit reached.")?;
        self.state = Stage::Paid;
        self.paid = true;
        Ok(())
    }
    pub fn view(&self) -> Value {
        json!({"id":if self.payment_hash.is_empty(){&self.id}else{&self.payment_hash},
  "order_id":self.id,"domain":self.domain,"domain_name":self.domain_name,"wallet":self.wallet,
  "subdomain":self.subdomain,"record_type":self.record_type,"ip":self.ip,"email":self.email,
  "sats":self.sats,"duration":self.duration,"time":self.time,"paid":self.paid,"state":self.state,"delivery":self.delivery})
    }
}

pub fn hex(s: &str, n: usize) -> bool {
    s.len() == n && s.bytes().all(|c| c.is_ascii_hexdigit())
}
fn label(s: &str) -> bool {
    !s.is_empty()
        && s.len() <= 63
        && !s.starts_with('-')
        && !s.ends_with('-')
        && s.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
}
fn hostname(s: &str) -> bool {
    s.contains('.')
        && s.len() <= 253
        && s.split('.').all(label)
        && s.rsplit('.')
            .next()
            .is_some_and(|t| t.bytes().any(|c| c.is_ascii_alphabetic()))
}
fn valid_webhook(s: &str) -> bool {
    if s.len() > 2048 || s.contains(['#', '\\']) || !s.bytes().all(|b| b.is_ascii_graphic()) {
        return false;
    }
    let Some(rest) = s.strip_prefix("https://") else {
        return false;
    };
    let authority = rest.split(['/', '?']).next().unwrap_or_default();
    let host = if let Some((host, port)) = authority.split_once(':') {
        if !port.parse::<u16>().is_ok_and(|n| n > 0) {
            return false;
        }
        host
    } else {
        authority
    };
    hostname(host)
        && !host.eq_ignore_ascii_case("api.cloudflare.com")
        && !host.to_ascii_lowercase().ends_with(".localhost")
}

pub fn content(kind: &str, s: &str) -> Result<String> {
    let bad = "Invalid DNS record content.";
    if s.is_empty() || s.len() > 2048 || s.chars().any(char::is_control) {
        return Err(bad);
    }
    match kind {
        "A" => s
            .parse::<Ipv4Addr>()
            .map(|v| v.to_string())
            .map_err(|_| bad),
        "AAAA" => s
            .parse::<Ipv6Addr>()
            .map(|v| v.to_string())
            .map_err(|_| bad),
        "NS" | "CNAME" | "MX" => {
            let v = s.trim_end_matches('.').to_ascii_lowercase();
            if hostname(&v) { Ok(v) } else { Err(bad) }
        }
        "TXT" | "SPF" => {
            let text = if s.starts_with('"') {
                serde_json::from_str::<String>(s).map_err(|_| bad)?
            } else {
                s.to_owned()
            };
            if text.is_empty()
                || text.chars().any(char::is_control)
                || (kind == "SPF" && !text.starts_with("v=spf1 "))
            {
                return Err(bad);
            }
            Ok(text)
        }
        _ => {
            let v: Value =
                serde_json::from_str(s).map_err(|_| "Supply a Cloudflare data object as JSON.")?;
            let fields = v.as_object().ok_or(bad)?;
            // Never forward buyer-supplied zone, record name or provider options.
            let (words, numbers) = match kind {
                "CERT" => ("certificate", "algorithm key_tag type"),
                "DNSKEY" => ("public_key", "algorithm flags protocol"),
                "DS" => ("digest", "algorithm digest_type key_tag"),
                "HTTPS" | "SVCB" => ("target value", "priority"),
                "LOC" => (
                    "lat_direction long_direction",
                    "altitude lat_degrees lat_minutes lat_seconds long_degrees long_minutes long_seconds precision_horz precision_vert size",
                ),
                "NAPTR" => ("flags regex replacement service", "order preference"),
                "SMIMEA" | "TLSA" => ("certificate", "matching_type selector usage"),
                "SRV" => ("target", "port priority weight"),
                "SSHFP" => ("fingerprint", "algorithm type"),
                "URI" => ("target", "weight"),
                _ => return Err(bad),
            };
            if fields.len() != words.split_whitespace().count() + numbers.split_whitespace().count()
                || !words.split_whitespace().all(|key| {
                    v[key]
                        .as_str()
                        .is_some_and(|word| !word.chars().any(char::is_control))
                })
                || !numbers.split_whitespace().all(|key| {
                    if kind == "LOC" {
                        v[key].is_number()
                    } else {
                        v[key].as_u64().is_some_and(|n| n <= 65535)
                    }
                })
                || (kind == "SRV"
                    && !v["target"]
                        .as_str()
                        .is_some_and(|t| hostname(t.trim_end_matches('.'))))
            {
                return Err(bad);
            }
            Ok(v.to_string())
        }
    }
}
