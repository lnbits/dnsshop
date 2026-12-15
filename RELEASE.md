# DNS Shop 0.1.0

A Rust WASM migration of [Subdomains](https://github.com/lnbits/subdomains/tree/9ac3ac679cf0764b2d0748badd9fc101d62c6c8d) by grmkris and LNbits. Sell subdomains by the day, collect Lightning invoices, provision Cloudflare records and receive optional webhooks.

**Requires [LNbits dev e3a66e8035a8708cae1614312dadfe57cd26d21e](https://github.com/lnbits/lnbits/commit/e3a66e8035a8708cae1614312dadfe57cd26d21e).** The numbered 1.7.1 release lacks the required transaction and invoice status methods. Fresh installs only.

Use `dnsshop-0.1.0.zip` and check its digest against `SHA256SUMS`. Approve Cloudflare and each webhook origin separately. See the [README](https://github.com/lnbits/dnsshop/blob/v0.1.0/README.md) for permissions, setup, recovery and limitations. Tests use FakeWallet and provider fixtures.
