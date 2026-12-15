import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createRequire} from 'node:module'

const {
  BASE_URL: base,
  ADMIN_TOKEN: owner,
  LNBITS_CORE_PATH: core,
  DNS_FIXTURE_TOKEN: credential
} = process.env
assert.ok(base.startsWith('http://127.0.0.1:'))
const endpoint = '/api/v1/ext/dnsshop'
async function http(
  path,
  method = 'GET',
  body,
  token = owner,
  key = null,
  expected = 200
) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {Authorization: 'Bearer ' + token} : {}),
      ...(key ? {'X-Api-Key': key} : {})
    },
    body: JSON.stringify(body)
  })
  const raw = await res.text()
  if (path.startsWith(endpoint)) assert.ok(!raw.includes(credential))
  assert.ok(
    expected === 200 ? res.ok : res.status === expected,
    method + ' ' + path + ' ' + res.status
  )
  return raw ? JSON.parse(raw) : null
}
const call = (path, method, body, token, expected) =>
  http(endpoint + path, method, body, token, null, expected)
const password = randomUUID()
await http('/users/api/v1/user', 'POST', {
  username: 'visitor',
  password,
  password_repeat: password
})
const {access_token: visitor} = await http(
  '/api/v1/auth',
  'POST',
  {username: 'visitor', password},
  null
)
await http('/api/v1/extension/dnsshop/enable', 'PUT', undefined, visitor)
const guestWallet = (await http('/api/v1/auth', 'GET', undefined, visitor))
  .wallets[0]
await http('/users/api/v1/balance', 'PUT', {id: guestWallet.id, amount: 5000})
const pay = bolt11 =>
  http(
    '/api/v1/payments',
    'POST',
    {out: true, bolt11},
    null,
    guestWallet.adminkey
  )
const wallet = (await call('/wallets'))[0].value
const params = {
  wallet,
  domain: 'shop.example',
  cf_token: credential,
  cf_zone_id: 'a'.repeat(32),
  webhook: 'https://hooks.example.org/orders',
  description: 'Choose your subdomain',
  cost: 21,
  allowed_record_types: 'A, AAAA, TXT'
}
await call('/domains', 'POST', params, visitor, 400)
await call(
  '/domains',
  'POST',
  {...params, cf_zone_id: 'b'.repeat(32)},
  owner,
  400
)
const shop = await call('/domains', 'POST', params)
assert.ok(
  !shop.cf_zone_id && !shop.cf_token && !shop.webhook.includes('orders')
)
const id = shop.id
assert.deepEqual(await call('/domains', 'GET', undefined, visitor), [])
await call('/domains/' + id, 'PUT', params, visitor, 400)
await call('/domains/' + id, 'DELETE', undefined, visitor, 400)
const publicShop = await call('/domains/' + id, 'GET', undefined, null)
assert.deepEqual(Object.keys(publicShop).sort(), [
  'allowed_record_types',
  'cost',
  'description',
  'domain',
  'id'
])
const order = {
  domain: id,
  subdomain: 'tea',
  ip: '192.0.2.3',
  email: '',
  duration: 2,
  sats: 42,
  record_type: 'A'
}
const buy = (data, expected) =>
  call('/subdomains/' + id, 'POST', {...order, ...data}, null, expected)
for (const invalid of [
  {domain: 'foreign'},
  {sats: 1},
  {record_type: 'AA'},
  {subdomain: 'occupied'}
])
  await buy(invalid, 400)
console.log(
  'Verified domain ownership, wallet isolation, prices and name checks.'
)
const original = Boolean(process.env.SUBDOMAINS_SOURCE)
const merchant = (await http('/api/v1/auth')).wallets.find(w => w.id === wallet)
const legacyZone = original
  ? await http(
      '/subdomains/api/v1/domains',
      'POST',
      {...params, cf_token: 'synthetic', webhook: ''},
      null,
      merchant.adminkey
    )
  : null
const {chromium} = createRequire(core + '/package.json')('playwright')
const browser = await chromium.launch()
try {
  for (const [width, height] of [
    [1440, 960],
    [390, 844]
  ]) {
    for (const dark of [false, true]) {
      for (const legacy of original ? [true, false] : [false]) {
        const profile = await browser.newContext({
          viewport: {width, height},
          timezoneId: 'UTC'
        })
        const page = await profile.newPage()
        page.setDefaultTimeout(15000)
        const errors = []
        page.on('pageerror', e =>
          errors.push(e.name + ' ' + e.message.slice(0, 120))
        )
        page.on('console', m => {
          if (m.type() === 'error' || /content security policy/i.test(m.text()))
            errors.push(m.text().slice(0, 120))
        })
        await page.addInitScript(() => {
          if (window === window.top && location.protocol === 'http:')
            localStorage.setItem('lnbits.disclaimerShown', 'true')
        })
        await profile.addCookies([
          {name: 'cookie_access_token', value: owner, url: base},
          {name: 'is_lnbits_user_authorized', value: 'true', url: base}
        ])
        const prefix = legacy ? '/subdomains/' : '/ext/dnsshop'
        const name =
          (legacy ? 'original' : 'dnsshop') +
          '-' +
          width +
          '-' +
          (dark ? 'dark' : 'light')
        const snap = async suffix => {
          await page.waitForTimeout(360)
          await page.screenshot({path: 'dist/' + name + '-' + suffix + '.png'})
        }
        try {
          await page.goto(base + prefix + '?dark=' + dark)
          const ui = legacy
            ? page
            : page.frameLocator('iframe.wasm-extension-frame')
          await ui.getByText('shop.example', {exact: true}).first().waitFor()
          await ui
            .locator(dark ? 'body.body--dark' : 'body.body--light')
            .waitFor()
          await snap('admin')
          await ui
            .getByRole('button', {name: 'New Domain', exact: true})
            .click()
          await ui.getByText('Cloudflare API token', {exact: true}).waitFor()
          await snap('form')
          const form = ui.locator('.q-dialog')
          await form.getByRole('button', {name: 'Cancel', exact: true}).click()
          if (!legacy && width === 1440 && !dark) {
            await ui.locator('button').filter({hasText: 'edit'}).first().click()
            await form.locator('input[type="password"]').first().waitFor()
            for (const input of await form
              .locator('input[type="password"]')
              .all())
              assert.equal(await input.inputValue(), '')
            await form.locator('textarea').fill('Your subdomain')
            await form.getByRole('button', {name: 'Update Form'}).click()
            await ui.getByText('Your subdomain', {exact: true}).waitFor()
            await call('/domains/' + id, 'PUT', params)
            const download = page.waitForEvent('download')
            await ui
              .getByRole('button', {name: 'Export to CSV'})
              .first()
              .click()
            await page
              .locator('.q-dialog')
              .getByRole('button', {name: 'OK', exact: true})
              .click()
            const csv = await download
            assert.equal(csv.suggestedFilename(), 'domains.csv')
            const {readFile} = await import('node:fs/promises')
            const contents = await readFile(await csv.path(), 'utf8')
            assert.ok(
              contents.includes('shop.example') &&
                !contents.includes(credential) &&
                !contents.includes('/orders')
            )
          }
          await page.goto('about:blank')
          await profile.clearCookies()
          await page.goto(
            base +
              (legacy ? prefix + legacyZone.id : prefix + '/' + id) +
              '?dark=' +
              dark
          )
          await ui.getByText('Choose your subdomain', {exact: true}).waitFor()
          await ui
            .locator(dark ? 'body.body--dark' : 'body.body--light')
            .waitFor()
          await ui.locator('.q-select').first().click()
          await ui.getByText('A', {exact: true}).first().click()
          await ui.locator('input[type="text"]').nth(0).fill('tea')
          await ui.locator('input[type="text"]').nth(1).fill('192.0.2.3')
          await ui.locator('input[type="number"]').fill('2')
          await ui.getByText(/Total cost: 42 sats/).waitFor()
          await snap('public')
          if (legacy && width === 390 && dark) {
            const result = page.waitForResponse(
              r =>
                r.url().includes('/subdomains/api/v1/subdomains/') &&
                r.request().method() === 'POST'
            )
            await ui.getByRole('button', {name: 'Submit'}).click()
            const invoice = await (await result).json()
            assert.ok(invoice.payment_request)
            await ui.getByText('Copy invoice').waitFor()
            await snap('invoice')
          }
          if (!legacy && width === 390 && dark) {
            const result = page.waitForResponse(
              r =>
                r.url() === base + endpoint + '/subdomains/' + id &&
                r.request().method() === 'POST'
            )
            await ui.getByRole('button', {name: 'Submit'}).click()
            const invoice = await (await result).json()
            await ui.locator('canvas').waitFor()
            await snap('invoice')
            assert.equal(
              (
                await call(
                  '/subdomains/' + invoice.payment_hash,
                  'GET',
                  undefined,
                  null
                )
              ).paid,
              false
            )
            await pay(invoice.payment_request)
            await ui.getByText('Sent, thank you!').waitFor({timeout: 30000})
            assert.equal(
              await ui.locator('input[type="number"]').inputValue(),
              ''
            )
          }
          if (!legacy) assert.deepEqual(errors, [])
          console.log('Verified', name)
        } catch (e) {
          console.error(
            'Browser failed',
            name,
            errors.map(s => s.slice(0, 90))
          )
          throw e
        } finally {
          await profile.close()
        }
      }
    }
  }
} finally {
  await browser.close()
}

const attempts = await Promise.allSettled([
  buy({subdomain: 'race'}),
  buy({subdomain: 'RACE'})
])
assert.equal(attempts.filter(r => r.status === 'fulfilled').length, 1)
const race = attempts.find(r => r.status === 'fulfilled').value
await buy({subdomain: 'race'}, 400)
assert.deepEqual(await call('/subdomains', 'GET', undefined, visitor), [])
await call(
  '/subdomains/' + race.payment_hash,
  'DELETE',
  undefined,
  visitor,
  400
)
await call('/subdomains/' + race.payment_hash, 'DELETE', undefined, owner, 400)
await call('/domains/' + id, 'DELETE', undefined, owner, 400)
await pay(race.payment_request)
for (let n = 0; n < 100; n++) {
  if (
    (await call('/subdomains/' + race.payment_hash, 'GET', undefined, null))
      .provisioned
  )
    break
  await new Promise(resolve => setTimeout(resolve, 200))
}
assert.equal(
  (await call('/subdomains/' + race.payment_hash, 'GET', undefined, null))
    .provisioned,
  true
)
const late = await buy({subdomain: 'late'})
await pay(late.payment_request)
const timeout = await buy({subdomain: 'timeout'})
await pay(timeout.payment_request)
console.log('Verified concurrent reservations and paid provisioning.')
