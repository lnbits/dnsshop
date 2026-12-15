// Adapted from Subdomains by grmkris, copyright 2023 LNbits
const {call, request, followTheme} = window.dnsshopBridge
function notify(message, type = 'positive') {
  Quasar.Notify.create({type, message})
}
const error = e => notify(e.message || 'Request failed', 'negative')
async function copy(text) {
  try {
    await Quasar.copyToClipboard(text)
    notify('Copied to clipboard')
  } catch {
    Quasar.Dialog.create({title: 'Copy manually', message: text})
  }
}
async function rows(path) {
  const values = []
  do {
    const page = await call(path + '?all_wallets=true&offset=' + values.length)
    values.push(...page)
    if (page.length < 100) return values
  } while (values.length < 100000)
  throw new Error('Too many records to display together.')
}
const admin = {
  render: adminView,
  data() {
    return {
      domains: [],
      subdomains: [],
      wallets: [],
      saving: false,
      loading: true,
      dnsRecordTypes: [
        'A',
        'AAAA',
        'CNAME',
        'HTTPS',
        'TXT',
        'SRV',
        'LOC',
        'MX',
        'NS',
        'SPF',
        'CERT',
        'DNSKEY',
        'DS',
        'NAPTR',
        'SMIMEA',
        'SSHFP',
        'SVCB',
        'TLSA',
        'URI'
      ],
      domainsTable: {
        columns: [
          {name: 'id', align: 'left', label: 'ID', field: 'id'},
          {
            name: 'domain',
            align: 'left',
            label: 'Domain name',
            field: 'domain'
          },
          {
            name: 'allowed_record_types',
            align: 'left',
            label: 'Allowed record types',
            field: 'allowed_record_types'
          },
          {name: 'wallet', align: 'left', label: 'Wallet', field: 'wallet'},
          {
            name: 'webhook',
            align: 'left',
            label: 'Webhook',
            field: 'webhook'
          },
          {
            name: 'description',
            align: 'left',
            label: 'Description',
            field: 'description'
          },
          {
            name: 'cost',
            align: 'left',
            label: 'Cost Per Day',
            field: 'cost'
          }
        ],
        pagination: {
          rowsPerPage: 10
        }
      },
      subdomainsTable: {
        columns: [
          {
            name: 'subdomain',
            align: 'left',
            label: 'Subdomain name',
            field: 'subdomain'
          },
          {
            name: 'domain',
            align: 'left',
            label: 'Domain name',
            field: 'domain_name'
          },
          {
            name: 'record_type',
            align: 'left',
            label: 'Record type',
            field: 'record_type'
          },
          {
            name: 'email',
            align: 'left',
            label: 'Email',
            field: 'email'
          },
          {
            name: 'ip',
            align: 'left',
            label: 'IP address',
            field: 'ip'
          },
          {
            name: 'sats',
            align: 'left',
            label: 'Sats paid',
            field: 'sats'
          },
          {
            name: 'duration',
            align: 'left',
            label: 'Duration in days',
            field: 'duration'
          },
          {name: 'state', align: 'left', label: 'Status', field: 'state'},
          {
            name: 'delivery',
            align: 'left',
            label: 'Webhook',
            field: 'delivery'
          },
          {name: 'id', align: 'left', label: 'ID', field: 'id'}
        ],
        pagination: {
          rowsPerPage: 10
        }
      },
      domainDialog: {show: false, data: {}}
    }
  },
  async mounted() {
    this.wallets = await call('/wallets')
    await this.refresh()
  },
  methods: {
    copy,
    open(url) {
      return request({action: 'navigation.open_new_tab', url})
    },
    async refresh() {
      this.loading = true
      try {
        this.domains = await rows('/domains')
        this.subdomains = await rows('/subdomains')
      } finally {
        this.loading = false
      }
    },
    edit(row) {
      this.domainDialog = {
        show: true,
        data: row
          ? {
              id: row.id,
              wallet: row.wallet,
              description: row.description,
              cost: row.cost,
              domain: row.domain,
              allowed_record_types: row.allowed_record_types.split(', ')
            }
          : {allowed_record_types: [], description: '', wallet: null}
      }
    },
    async sendFormData() {
      if (this.saving) return
      this.saving = true
      try {
        const data = {...this.domainDialog.data}
        data.allowed_record_types = data.allowed_record_types.join(', ')
        if (data.webhook === '-') data.webhook = ''
        else if (!data.webhook) delete data.webhook
        await call(
          data.id ? '/domains/' + data.id : '/domains',
          data.id ? 'PUT' : 'POST',
          data
        )
        this.domainDialog.show = false
        await this.refresh()
      } finally {
        this.saving = false
      }
    },
    remove(path, message) {
      Quasar.Dialog.create({message, cancel: true}).onOk(async () => {
        try {
          await call(path, 'DELETE')
          await this.refresh()
        } catch (e) {
          error(e)
        }
      })
    },
    deleteDomain(id) {
      this.remove(
        '/domains/' + id,
        'Are you sure you want to delete this domain link?'
      )
    },
    deleteSubdomain(id) {
      this.remove(
        '/subdomains/' + id,
        'Delete this order from DNS Shop? The Cloudflare record will remain in place.'
      )
    },
    async reconcile(row) {
      const run = async payment_hash => {
        try {
          await call('/subdomains/' + row.id + '/reconcile', 'POST', {
            payment_hash
          })
          await this.refresh()
        } catch (e) {
          error(e)
        }
      }
      if (row.state === 'issuing') {
        Quasar.Dialog.create({
          title: 'Reconcile invoice',
          message: 'Enter the original invoice hash.',
          prompt: {model: ''},
          cancel: true
        }).onOk(run)
      } else await run()
    },
    exportDomainsCSV() {
      return this.exportRows('domains')
    },
    exportSubdomainsCSV() {
      return this.exportRows('subdomains')
    },
    async exportRows(name) {
      const cols = this[name + 'Table'].columns
      return request({
        action: 'ui.download_csv',
        filename: name + '.csv',
        columns: cols.map(c => c.label),
        rows: this[name].map(row => cols.map(c => row[c.field] ?? ''))
      })
    }
  }
}

const blank = () => ({
  ip: '',
  subdomain: '',
  duration: '',
  email: '',
  record_type: ''
})
function storefront(shop) {
  let timer
  return {
    render: publicView,
    data() {
      return {shop, form: blank(), receive: {show: false}, saving: false}
    },
    computed: {
      amountSats() {
        return this.form.duration * this.shop.cost
      }
    },
    beforeUnmount() {
      clearInterval(timer)
    },
    methods: {
      copy,
      resetForm() {
        this.form = blank()
      },
      closeReceiveDialog() {
        clearInterval(timer)
        this.receive = {show: false}
      },
      async submitInvoice() {
        if (this.saving) return
        this.saving = true
        try {
          const data = {...this.form, domain: shop.id, sats: this.amountSats}
          const invoice = await call('/subdomains/' + shop.id, 'POST', data)
          this.receive = {...invoice, show: true}
          timer = setInterval(() => this.check(), 2000)
        } finally {
          this.saving = false
        }
      },
      async check() {
        const current = this.receive
        if (!current.show || current.checking) return
        current.checking = true
        try {
          const status = await call('/subdomains/' + current.payment_hash)
          if (!current.show || current !== this.receive) return
          if (status.paid || status.failed) {
            current.show = false
            clearInterval(timer)
            if (status.paid) {
              this.resetForm()
              notify('Sent, thank you!')
            } else notify('Payment expired or failed.', 'negative')
          }
        } catch (e) {
          if (current === this.receive && current.show) error(e)
        } finally {
          current.checking = false
        }
      }
    }
  }
}

async function start() {
  const context = await request({action: 'context'})
  const view = context.public
    ? storefront(await call('/domains/' + context.routeParams.domain_id))
    : admin
  const app = Vue.createApp(view)
  app.use(Quasar, {plugins: {Notify: Quasar.Notify, Dialog: Quasar.Dialog}})
  app.component('qrcode-vue', QrcodeVue.default)
  app.config.errorHandler = error
  await followTheme()
  app.mount('#dnsshop')
}
start().catch(e => {
  document.querySelector('#dnsshop').textContent = e.message
})
