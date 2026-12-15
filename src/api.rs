use crate::{
    Result,
    cloudflare::{self, Lookup},
    host,
    model::{Domain, Order, Stage, hex},
    parse,
};
use serde_json::{Value, json};

pub fn list_wallets(_: Value) -> Result {
    Ok(json!(host::wallets()))
}
pub fn domains(input: Value) -> Result {
    let rows: Vec<Domain> = host::page(
        "domains",
        filters(&input),
        "time",
        100,
        offset(&input)?,
        None,
    )?;
    Ok(Value::Array(rows.iter().map(|d| d.view(true)).collect()))
}
pub fn subdomains(input: Value) -> Result {
    let rows: Vec<Order> = host::page(
        "orders",
        filters(&input),
        "time",
        100,
        offset(&input)?,
        None,
    )?;
    Ok(Value::Array(rows.iter().map(Order::view).collect()))
}
pub fn display(input: Value) -> Result {
    let d: Domain = host::get("domains", key(&input, "domain_id")?)?;
    Ok(d.view(false))
}
pub fn create_domain(input: Value) -> Result {
    save(input, None)
}
pub fn update_domain(input: Value) -> Result {
    let prior: Domain = host::get("domains", key(&input, "domain_id")?)?;
    save(input, Some(prior))
}
pub fn delete_domain(input: Value) -> Result {
    let id = key(&input, "domain_id")?;
    host::transaction(|tx| {
        let d: Domain = host::get_in("domains", id, Some(tx))?;
        require_empty(id, tx)?;
        host::remove("zones", &d.domain, tx)?;
        host::remove("domains", id, tx)?;
        Ok(Value::Null)
    })
}
pub fn buy(input: Value) -> Result {
    let id = key(&input, "domain_id")?;
    let d: Domain = host::get("domains", id)?;
    let order = Order::reserve(host::id("dns"), host::now(), &d, parse(input)?)?;
    let fqdn = order.fqdn();
    if host::exists_in("claims", &fqdn, None) {
        return Err("Subdomain already taken.");
    }
    cloudflare::verify(&d)?;
    if cloudflare::lookup(&d, &order)? != Lookup::Free {
        return Err("Subdomain already taken.");
    }
    host::transaction(|tx| {
        if host::exists_in("claims", &fqdn, Some(tx)) {
            return Err("Subdomain already taken.");
        }
        host::set_in("claims", &json!({"id":fqdn,"order_id":order.id}), Some(tx))?;
        host::set_in("orders", &order, Some(tx))
    })?;
    // The immutable order, never a caller-selected wallet, is the invoice source.
    let (hash, request, _) = host::invoice(
        &order.id,
        order.sats,
        "sat",
        &format!(
            "subdomain {fqdn} for {} sats for {} days",
            order.sats, order.duration
        ),
    )?;
    bind(&order.id, &hash)?;
    Ok(json!({"payment_hash":hash,"payment_request":request}))
}
pub fn check(input: Value) -> Result {
    let order = receipt(key(&input, "payment_hash")?)?;
    let pending = order.state == Stage::Pending;
    let status = pending.then(|| host::status(&order.payment_hash, &order.id));
    let paid = order.paid
        || status.as_ref().is_some_and(|s| {
            s.paid && !s.failed && !s.pending && s.amount_msat == (order.sats * 1000) as i64
        });
    Ok(
        json!({"paid":paid,"failed":order.state==Stage::Expired||status.is_some_and(|s|s.failed),"provisioned":order.state==Stage::Complete}),
    )
}
pub fn delete_subdomain(input: Value) -> Result {
    let order = by_key(&input)?;
    host::transaction(|tx| {
        let row: Order = host::get_in("orders", &order.id, Some(tx))?;
        if !matches!(row.state, Stage::Complete | Stage::Expired) {
            return Err("Reconcile open orders before deleting them.");
        }
        if row.state == Stage::Complete {
            release(&row, tx)?;
        }
        host::remove("receipts", &row.payment_hash, tx)?;
        host::remove("orders", &row.id, tx)?;
        Ok(Value::Null)
    })
}
pub fn record_payment(evt: Value) -> Result {
    let id = key(&evt["extra"], "source_id")?;
    let order: Order = host::get("orders", id)?;
    order.validate_event(&evt)?;
    let hash = key(&evt, "paymentHash")?;
    if order.state == Stage::Issuing {
        // A crash between receiving the invoice and binding its hash may leave only
        // the source ID. Require core's immutable incoming-payment context first.
        let s = host::status(hash, id);
        if !s.paid || s.failed || s.pending || s.amount_msat != (order.sats * 1000) as i64 {
            return Err("Unconfirmed invoice.");
        }
        bind(id, hash)?;
    }
    advance(id)?;
    Ok(json!({"ok":true}))
}
pub fn reconcile(input: Value) -> Result {
    let order = by_key(&input)?;
    if order.state == Stage::Issuing {
        let hash = key(&input, "payment_hash")?;
        if !hex(hash, 64) {
            return Err("Supply the original invoice hash.");
        }
        let s = host::status(hash, &order.id);
        if s.amount_msat != (order.sats * 1000) as i64 {
            return Err("Invoice amount mismatch.");
        }
        bind(&order.id, hash)?;
    }
    advance(&order.id)?;
    let row: Order = host::get("orders", &order.id)?;
    Ok(row.view())
}
pub fn recover(_: Value) -> Result {
    // Rotate the oldest work first. Move each attempt to the back before I/O
    // so that a provider timeout cannot starve the rest of the queue.
    let rows: Vec<Order> = host::page("orders", json!({"active":true}), "checked", 3, 0, None)?;
    let mut reviewed = 0;
    for mut row in rows {
        row.checked = host::now();
        host::set("orders", &row)?;
        if advance(&row.id).is_ok() {
            reviewed += 1
        }
    }
    Ok(json!({"reviewed":reviewed}))
}
fn save(input: Value, old: Option<Domain>) -> Result {
    let id = old
        .as_ref()
        .map_or_else(|| host::id("zone"), |d| d.id.clone());
    let d = Domain::new(id, host::now(), parse(input)?, old.as_ref())?;
    if !host::wallets().iter().any(|w| w["value"] == d.wallet) {
        return Err("Choose an owned Lightning wallet.");
    }
    cloudflare::verify(&d)?;
    host::ensure_job()?;
    host::transaction(|tx| {
        if let Some(prior) = old {
            if prior.domain != d.domain
                || prior.cf_zone_id != d.cf_zone_id
                || prior.wallet != d.wallet
            {
                require_empty(&d.id, tx)?;
            }
            if prior.domain != d.domain {
                host::remove("zones", &prior.domain, tx)?;
            }
        }
        if host::exists_in("zones", &d.domain, Some(tx))
            && host::get_in::<Value>("zones", &d.domain, Some(tx))?["domain"] != d.id
        {
            return Err("This domain is already registered.");
        }
        host::set_in("zones", &json!({"id":d.domain,"domain":d.id}), Some(tx))?;
        host::set_in("domains", &d, Some(tx))?;
        Ok(d.view(true))
    })
}
fn require_empty(id: &str, tx: &str) -> Result<()> {
    if !host::page::<Value>("orders", json!({"domain":id}), "time", 1, 0, Some(tx))?.is_empty() {
        return Err("Remove this domain's orders first.");
    }
    Ok(())
}
fn bind(id: &str, hash: &str) -> Result<()> {
    host::transaction(|tx| {
        let mut order: Order = host::get_in("orders", id, Some(tx))?;
        if order.payment_hash == hash && !hash.is_empty() {
            return Ok(());
        }
        order.bind(hash)?;
        if host::exists_in("receipts", hash, Some(tx)) {
            return Err("Invoice already used.");
        }
        host::set_in("receipts", &json!({"id":hash,"order_id":id}), Some(tx))?;
        host::set_in("orders", &order, Some(tx))
    })
}
fn release(order: &Order, tx: &str) -> Result<()> {
    let target = order.fqdn();
    if host::get_in::<Value>("claims", &target, Some(tx))?["order_id"] != order.id {
        return Err("Order no longer holds the name.");
    }
    host::remove("claims", &target, tx)
}
fn advance(id: &str) -> Result<()> {
    let mut order: Order = host::get("orders", id)?;
    if order.state == Stage::Pending {
        let status = host::status(&order.payment_hash, id);
        if status.pending {
            return Ok(());
        }
        order = host::transaction(|tx| {
            let mut row: Order = host::get_in("orders", id, Some(tx))?;
            if row.state != Stage::Pending || row.payment_hash != order.payment_hash {
                return Err("Order changed during settlement.");
            }
            if status.failed && !status.paid {
                row.state = Stage::Expired;
                row.active = false;
                release(&row, tx)?;
            } else if status.paid && !status.failed {
                let mut d: Domain = host::get_in("domains", &row.domain, Some(tx))?;
                row.settle(&mut d, status.amount_msat)?;
                host::set_in("domains", &d, Some(tx))?;
            } else {
                return Err("Unknown settlement status.");
            }
            host::set_in("orders", &row, Some(tx))?;
            Ok(row)
        })?;
    }
    if !order.paid || order.state == Stage::Complete {
        return Ok(());
    }
    let zone: Domain = host::get("domains", &order.domain)?;
    if zone.domain != order.domain_name
        || zone.wallet != order.wallet
        || host::get::<Value>("claims", &order.fqdn())?["order_id"] != order.id
    {
        return Err("Claim does not match this order.");
    }
    cloudflare::verify(&zone)?;
    let mut result = cloudflare::lookup(&zone, &order)?;
    if result == Lookup::Free && order.state == Stage::Paid {
        // Persist before sending. A trap leaves a read-only reconciliation operation.
        order.state = Stage::Provisioning;
        host::set("orders", &order)?;
        cloudflare::create(&zone, &order)?;
        result = cloudflare::lookup(&zone, &order)?;
    }
    match result {
        Lookup::Free => return Ok(()),
        Lookup::Conflict => {
            order.state = Stage::Conflict;
            order.active = false;
            return host::set("orders", &order);
        }
        Lookup::Owned(record_id) => {
            order.record_id = record_id;
            order.state = Stage::Complete;
            order.active = false;
        }
    }
    // Do not forward historical customer details to a new or revoked endpoint.
    let send = !order.webhook.is_empty() && zone.webhook == order.webhook;
    if !send && !order.webhook.is_empty() {
        order.delivery = "revoked".into();
    }
    if send {
        order.delivery = "unconfirmed".into();
    }
    host::set("orders", &order)?;
    if send {
        order.delivery = if cloudflare::notify(&order)? {
            "delivered"
        } else {
            "failed"
        }
        .into();
        host::set("orders", &order)?;
    }
    Ok(())
}

fn receipt(hash: &str) -> Result<Order> {
    let receipt: Value = host::get("receipts", hash)?;
    let order: Order = host::get("orders", key(&receipt, "order_id")?)?;
    if order.payment_hash != hash {
        return Err("Receipt mismatch.");
    }
    Ok(order)
}
fn by_key(input: &Value) -> Result<Order> {
    let id = key(input, "subdomain_id")?;
    if id.starts_with("dns_") {
        host::get("orders", id)
    } else {
        receipt(id)
    }
}
fn key<'a>(input: &'a Value, name: &str) -> Result<&'a str> {
    input[name]
        .as_str()
        .filter(|s| !s.is_empty() && s.len() <= 128)
        .ok_or("Missing or invalid identifier.")
}
fn filters(input: &Value) -> Value {
    if let Some(wallet) = input["wallet"].as_str() {
        json!({"wallet":wallet})
    } else {
        json!({})
    }
}
fn offset(input: &Value) -> Result<u32> {
    input.get("offset").map_or(Ok(0), |n| {
        n.as_str()
            .and_then(|s| s.parse().ok())
            .ok_or("Invalid offset.")
    })
}
