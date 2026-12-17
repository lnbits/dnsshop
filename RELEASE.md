# DNS Shop 0.1.1

A Rust WASM migration of [Subdomains](https://github.com/lnbits/subdomains/tree/9ac3ac679cf0764b2d0748badd9fc101d62c6c8d) by grmkris and LNbits. Sell subdomains by the day, collect Lightning invoices, provision Cloudflare records and receive optional webhooks.

This patch raises the minimum LNbits version to **1.8.0-rc1** for transactional subdomain claims and invoice status checks. Tested against core [b8e160f74](https://github.com/lnbits/lnbits/commit/b8e160f74de0118bc2e0e25f7b905000c059d0a8). Fresh installs only.

Use `dnsshop-0.1.1.zip` and check its digest against `SHA256SUMS`. Approve Cloudflare and each webhook origin separately. See the [README](https://github.com/lnbits/dnsshop/blob/v0.1.1/README.md) for permissions, setup, recovery and limitations. Tests use FakeWallet and provider fixtures.
