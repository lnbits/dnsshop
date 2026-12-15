# DNS Shop

A Rust WASM migration of **[LNbits Subdomains by grmkris](https://github.com/lnbits/subdomains/tree/9ac3ac679cf0764b2d0748badd9fc101d62c6c8d)**. Publish a storefront for each Cloudflare zone, charge sats per day and create the selected record after a verified Lightning payment.

**Requires [LNbits dev e3a66e8035a8708cae1614312dadfe57cd26d21e](https://github.com/lnbits/lnbits/commit/e3a66e8035a8708cae1614312dadfe57cd26d21e).** The checkout identifies itself as 1.7.1, but the released 1.7.1 lacks storage transactions and invoice status. Use the exact dev revision for fresh installations. Existing Python data is separate.

![Domain management in light mode](docs/merchant.png)

![Mobile purchase form in dark mode](docs/storefront.png)

## Install and configure

1. Download `dnsshop-0.1.0.zip` and `SHA256SUMS` from the release. Check the ZIP with `shasum -a 256 -c SHA256SUMS`. Use the release ZIP with your development instance's WASM extension manager. The GitHub source archive includes development files and cannot be installed.
2. Approve the permissions below, activate DNS Shop and enable it for your account. For each optional callback, add just its public HTTPS origin under **Manage → Extension Permissions → Connect to external websites**.
3. Set up an active Cloudflare zone. Limit the API token to that zone and give it access to [zone details](https://developers.cloudflare.com/api/zones/methods/get/), [record lookup](https://developers.cloudflare.com/api/dns/records/methods/list/) and [record creation](https://developers.cloudflare.com/api/dns/records/methods/create/). Use a dedicated domain for untrusted customers.
4. Open **New Domain**, select a Lightning wallet and record types, and enter the zone name, API token, zone ID, description and daily price in whole sats. The credentials are write-only. Leave them blank on edits to retain them. Type `-` in the webhook field to remove it. Only the webhook origin appears in lists and CSV.
5. Use the link icon to open the public form. A buyer chooses a single DNS label, a permitted record, the content, the number of days and an optional email. The server verifies the price and availability, then shows the invoice QR code. A purchase reserves the name while the invoice is pending.

Like the Python project, DNS Shop tracks the purchased duration. The merchant manages record expiration and removal at Cloudflare. Deleting a completed order removes its local receipt and leaves DNS unchanged. Delete orders before deleting a domain or changing its zone or wallet.

## Permissions

| Permission | Purpose |
| --- | --- |
| `ext.storage.read`, `ext.storage.write`, `ext.storage.transaction` | Keep private settings, reserve names and credit the seller once. |
| `wallet.list` | Offer owned receiving wallets. |
| `wallet.create_invoice_public` | Issue an invoice only for the wallet bound to an existing order. |
| `wallet.invoice_status`, `utils.basic` | Verify the signed invoice amount and hash, then the trusted incoming settlement. |
| `http.request` | Use `https://api.cloudflare.com` and separately approved webhook origins. |
| `scheduler.user` | Reconcile up to three outstanding orders per owner each minute, oldest check first. |

Protect the server database and backups. The extension stores provider secrets in private owner-scoped rows. It never grants access to spend sats. The optional webhook receives the customer-supplied address and email, daily sale total, duration and a limited DNS result. The legacy `cost:` key is preserved. The order ID goes in `Idempotency-Key`. A changed or removed endpoint cancels delivery for outstanding purchases. Unknown delivery outcomes remain unconfirmed for operator review.

## API and recovery

The authenticated page is `/ext/dnsshop` and storefronts use `/ext/dnsshop/{domain_id}`. API paths below are relative to `/api/v1/ext/dnsshop`. Use LNbits account authentication on private routes. The WASM iframe uses the parent bridge.

| Audience | Method and path | Function |
| --- | --- | --- |
| Merchant | `GET /wallets` | List owned Lightning wallets. |
| Merchant | `GET /domains`, `GET /subdomains` | List up to 100 rows, optionally filtered by `wallet` and paged with `offset`. |
| Merchant | `POST /domains`, `PUT /domains/{domain_id}`, `DELETE /domains/{domain_id}` | Create, edit or remove a shop. |
| Public | `GET /domains/{domain_id}` | Retrieve the display name, description, allowed types and price. |
| Public | `POST /subdomains/{domain_id}` | Supply `domain`, `subdomain`, `record_type`, `ip`, `duration`, `sats` and optional `email` to receive `payment_hash` and `payment_request`. |
| Public | `GET /subdomains/{payment_hash}` | Read paid, failed and provisioned flags only. |
| Merchant | `POST /subdomains/{id}/reconcile` | Recheck the incoming invoice or DNS record. |
| Merchant | `DELETE /subdomains/{id}` | Remove an expired or completed order. |

Availability checks never write unpaid DNS entries. A successful payment credits the merchant once. Before creating a record, the component checks the active zone and the entire exact-name result, then persists a provisioning state. If Cloudflare times out, the next reconciliation checks the name, content, type and unique `dnsshop:<order_id>` comment. It never blindly sends a second create. If a different record exists, inspect it in Cloudflare before resolving the conflict manually. Use the refresh button to check again. For an interrupted invoice issue, supply the original payment hash from the seller's wallet. Uncertain outcomes keep their reservation.

The DNS API accepts IPv4 and IPv6 values, hostnames for CNAME, MX and NS, and text values for TXT and SPF. Cloudflare no longer offers the legacy SPF type in its [creation API](https://developers.cloudflare.com/api/dns/records/methods/create/). The SPF option accepts a policy starting with `v=spf1 ` and explicitly publishes it as TXT. MX and URI use priority 10. For structured types enter a Cloudflare `data` object as JSON in the content field. Provider-specific record restrictions still apply. The authenticated email button copies the address because the parent navigation bridge accepts HTTP and HTTPS. The dialog covers the extension frame, so the parent navigation remains accessible.

## Build and verification

Use Rust 1.96.1, Node 24, Python 3.12 and uv with a clean checkout of the required LNbits dev revision. Use a separate core checkout without a production environment file. Set `LNBITS_REGISTRY_PATH` to a checkout of [lnbits-extensions-wasm at f8fc89e](https://github.com/lnbits/lnbits-extensions-wasm/tree/f8fc89e69dd1ee6c6a90f42f33405ddf7cf25687).

```sh
export LNBITS_CORE_PATH=/absolute/path/to/lnbits
export LNBITS_REGISTRY_PATH=/absolute/path/to/lnbits-extensions-wasm
export RUSTUP_TOOLCHAIN=1.96.1
rustup toolchain install 1.96.1 --profile minimal --component rustfmt,clippy --target wasm32-wasip2
(cd "$LNBITS_CORE_PATH" && uv sync --locked && npm ci && npx playwright install chromium)
npm ci --ignore-scripts
make check
make package PYTHON="$LNBITS_CORE_PATH/.venv/bin/python"
make test-integration PYTHON="$LNBITS_CORE_PATH/.venv/bin/python"
```

- `make check` checks formatting, native and WASM Clippy with warnings denied, and locked Rust tests for prices, inputs, projections, settlement, replay and record ownership.
- `make package` compiles the Vue templates and WASM component and checks the runtime ZIP with the registry validator.
- `make test-integration` runs the real installer and Playwright against disposable SQLite and FakeWallet on loopback. It covers permission approval, schema creation, reactivation, wallet isolation, conflicting reservations, settlement, duplicate events, scheduling, recovery and webhook delivery. Tests use synthetic provider responses. They do not operate a live Cloudflare zone.
- Set `SUBDOMAINS_SOURCE` to a clean checkout containing commit `9ac3ac679cf0764b2d0748badd9fc101d62c6c8d` to compare original and WASM screens in `dist/`. Set `DNS_TEST_PORT` to change the default test port 18101.

## Release

Review the comparison screenshots and verify the main workflow before tagging that commit `v0.1.0`. The tag workflow verifies the exact ZIP and uploads it with `SHA256SUMS` and the release notes. The write-enabled job publishes that verified artifact. Fetch both public assets again and check the digest before considering registration. Wait for a compatible numbered core release before adding a registry entry.

The original MIT license and contributor credit are preserved. Bridge, WIT, build and test patterns are adapted from [Sat Pool](https://github.com/lnbits/satpool) and [Hash Lottery](https://github.com/lnbits/hashlottery). See `THIRD_PARTY_LICENSE`.
