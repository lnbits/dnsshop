const adminView = (()=>{
const { createTextVNode: _createTextVNode, resolveComponent: _resolveComponent, withCtx: _withCtx, createVNode: _createVNode, createElementVNode: _createElementVNode, renderList: _renderList, Fragment: _Fragment, openBlock: _openBlock, createElementBlock: _createElementBlock, toDisplayString: _toDisplayString, createBlock: _createBlock, createCommentVNode: _createCommentVNode, withModifiers: _withModifiers, resolveDirective: _resolveDirective, withDirectives: _withDirectives } = Vue

const _hoisted_1 = { class: "row q-col-gutter-md" }
const _hoisted_2 = { class: "col-12 col-md-8 col-lg-7 q-gutter-y-md" }
const _hoisted_3 = { class: "row items-center no-wrap q-mb-md" }
const _hoisted_4 = { class: "col-auto" }
const _hoisted_5 = { class: "row items-center no-wrap q-mb-md" }
const _hoisted_6 = { class: "col-auto" }
const _hoisted_7 = { class: "col-12 col-md-4 col-lg-5 q-gutter-y-md" }
const _hoisted_8 = ["onClick"]
const _hoisted_9 = ["onClick"]
const _hoisted_10 = { class: "q-gutter-md" }
const _hoisted_11 = { class: "row q-mt-lg" }

return function render(_ctx, _cache) {
  const _component_q_btn = _resolveComponent("q-btn")
  const _component_q_card_section = _resolveComponent("q-card-section")
  const _component_q_card = _resolveComponent("q-card")
  const _component_q_th = _resolveComponent("q-th")
  const _component_q_tr = _resolveComponent("q-tr")
  const _component_q_td = _resolveComponent("q-td")
  const _component_q_table = _resolveComponent("q-table")
  const _component_q_separator = _resolveComponent("q-separator")
  const _component_q_expansion_item = _resolveComponent("q-expansion-item")
  const _component_q_list = _resolveComponent("q-list")
  const _component_q_select = _resolveComponent("q-select")
  const _component_q_input = _resolveComponent("q-input")
  const _component_q_dialog = _resolveComponent("q-dialog")
  const _directive_close_popup = _resolveDirective("close-popup")

  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createElementVNode("div", _hoisted_2, [
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [
              _createVNode(_component_q_btn, {
                unelevated: "",
                color: "primary",
                onClick: $event => (_ctx.edit())
              }, {
                default: _withCtx(() => [...(_cache[0] || (_cache[0] = [
                  _createTextVNode("New Domain", -1 /* CACHED */)
                ]))]),
                _: 1 /* STABLE */
              }, 8 /* PROPS */, ["onClick"])
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      }),
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [
              _createElementVNode("div", _hoisted_3, [
                _cache[2] || (_cache[2] = _createElementVNode("div", { class: "col" }, [
                  _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, "Domains")
                ], -1 /* CACHED */)),
                _createElementVNode("div", _hoisted_4, [
                  _createVNode(_component_q_btn, {
                    flat: "",
                    color: "grey",
                    onClick: _ctx.exportDomainsCSV
                  }, {
                    default: _withCtx(() => [...(_cache[1] || (_cache[1] = [
                      _createTextVNode("Export to CSV", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  }, 8 /* PROPS */, ["onClick"])
                ])
              ]),
              _createVNode(_component_q_table, {
                dense: "",
                flat: "",
                rows: _ctx.domains,
                "row-key": "id",
                columns: _ctx.domainsTable.columns,
                loading: _ctx.loading,
                pagination: _ctx.domainsTable.pagination,
                "onUpdate:pagination": $event => ((_ctx.domainsTable.pagination) = $event)
              }, {
                header: _withCtx((props) => [
                  _createVNode(_component_q_tr, { props: props }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_th, { "auto-width": "" }),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                        return (_openBlock(), _createBlock(_component_q_th, {
                          key: col.name,
                          props: props,
                          textContent: _toDisplayString(col.label)
                        }, null, 8 /* PROPS */, ["props", "textContent"]))
                      }), 128 /* KEYED_FRAGMENT */)),
                      _createVNode(_component_q_th, { "auto-width": "" })
                    ]),
                    _: 2 /* DYNAMIC */
                  }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                ]),
                body: _withCtx((props) => [
                  _createVNode(_component_q_tr, { props: props }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_btn, {
                            unelevated: "",
                            dense: "",
                            size: "xs",
                            icon: "link",
                            color: (_ctx.$q.dark.isActive) ? 'grey-7' : 'grey-5',
                            "aria-label": "Open public form",
                            onClick: $event => (_ctx.open('/ext/dnsshop/' + props.row.id))
                          }, null, 8 /* PROPS */, ["color", "onClick"])
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                        return (_openBlock(), _createBlock(_component_q_td, {
                          key: col.name,
                          props: props,
                          textContent: _toDisplayString(col.value)
                        }, null, 8 /* PROPS */, ["props", "textContent"]))
                      }), 128 /* KEYED_FRAGMENT */)),
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_btn, {
                            flat: "",
                            dense: "",
                            size: "xs",
                            onClick: $event => (_ctx.edit(props.row)),
                            icon: "edit",
                            color: "light-blue"
                          }, null, 8 /* PROPS */, ["onClick"])
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */),
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_btn, {
                            flat: "",
                            dense: "",
                            size: "xs",
                            onClick: $event => (_ctx.deleteDomain(props.row.id)),
                            icon: "cancel",
                            color: "pink"
                          }, null, 8 /* PROPS */, ["onClick"])
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */)
                    ]),
                    _: 2 /* DYNAMIC */
                  }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                ]),
                _: 1 /* STABLE */
              }, 8 /* PROPS */, ["rows", "columns", "loading", "pagination", "onUpdate:pagination"])
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      }),
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [
              _createElementVNode("div", _hoisted_5, [
                _cache[4] || (_cache[4] = _createElementVNode("div", { class: "col" }, [
                  _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, "Subdomains")
                ], -1 /* CACHED */)),
                _createElementVNode("div", _hoisted_6, [
                  _createVNode(_component_q_btn, {
                    flat: "",
                    color: "grey",
                    onClick: _ctx.exportSubdomainsCSV
                  }, {
                    default: _withCtx(() => [...(_cache[3] || (_cache[3] = [
                      _createTextVNode("Export to CSV", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  }, 8 /* PROPS */, ["onClick"])
                ])
              ]),
              _createVNode(_component_q_table, {
                dense: "",
                flat: "",
                rows: _ctx.subdomains,
                "row-key": "id",
                columns: _ctx.subdomainsTable.columns,
                loading: _ctx.loading,
                pagination: _ctx.subdomainsTable.pagination,
                "onUpdate:pagination": $event => ((_ctx.subdomainsTable.pagination) = $event)
              }, {
                header: _withCtx((props) => [
                  _createVNode(_component_q_tr, { props: props }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_th, { "auto-width": "" }),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                        return (_openBlock(), _createBlock(_component_q_th, {
                          key: col.name,
                          props: props,
                          textContent: _toDisplayString(col.label)
                        }, null, 8 /* PROPS */, ["props", "textContent"]))
                      }), 128 /* KEYED_FRAGMENT */))
                    ]),
                    _: 2 /* DYNAMIC */
                  }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                ]),
                body: _withCtx((props) => [
                  _createVNode(_component_q_tr, { props: props }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_btn, {
                            unelevated: "",
                            dense: "",
                            size: "xs",
                            icon: "email",
                            color: (_ctx.$q.dark.isActive) ? 'grey-7' : 'grey-5',
                            "aria-label": "Copy email",
                            disable: !props.row.email,
                            onClick: $event => (_ctx.copy(props.row.email))
                          }, null, 8 /* PROPS */, ["color", "disable", "onClick"])
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(props.cols, (col) => {
                        return (_openBlock(), _createBlock(_component_q_td, {
                          key: col.name,
                          props: props,
                          textContent: _toDisplayString(col.value)
                        }, null, 8 /* PROPS */, ["props", "textContent"]))
                      }), 128 /* KEYED_FRAGMENT */)),
                      _createVNode(_component_q_td, { "auto-width": "" }, {
                        default: _withCtx(() => [
                          (!['complete','expired'].includes(props.row.state))
                            ? (_openBlock(), _createBlock(_component_q_btn, {
                                key: 0,
                                flat: "",
                                dense: "",
                                size: "xs",
                                color: "primary",
                                icon: "refresh",
                                "aria-label": "Reconcile order",
                                onClick: $event => (_ctx.reconcile(props.row))
                              }, null, 8 /* PROPS */, ["onClick"]))
                            : (_openBlock(), _createBlock(_component_q_btn, {
                                key: 1,
                                flat: "",
                                dense: "",
                                size: "xs",
                                "aria-label": "Delete order",
                                onClick: $event => (_ctx.deleteSubdomain(props.row.id)),
                                icon: "cancel",
                                color: "pink"
                              }, null, 8 /* PROPS */, ["onClick"]))
                        ]),
                        _: 2 /* DYNAMIC */
                      }, 1024 /* DYNAMIC_SLOTS */)
                    ]),
                    _: 2 /* DYNAMIC */
                  }, 1032 /* PROPS, DYNAMIC_SLOTS */, ["props"])
                ]),
                _: 1 /* STABLE */
              }, 8 /* PROPS */, ["rows", "columns", "loading", "pagination", "onUpdate:pagination"])
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      })
    ]),
    _createElementVNode("div", _hoisted_7, [
      _createVNode(_component_q_card, null, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, null, {
            default: _withCtx(() => [...(_cache[5] || (_cache[5] = [
              _createElementVNode("h6", { class: "text-subtitle1 q-my-none" }, "LNbits Subdomain extension", -1 /* CACHED */)
            ]))]),
            _: 1 /* STABLE */
          }),
          _createVNode(_component_q_card_section, { class: "q-pa-none" }, {
            default: _withCtx(() => [
              _createVNode(_component_q_separator),
              _createVNode(_component_q_list, null, {
                default: _withCtx(() => [
                  _createVNode(_component_q_expansion_item, {
                    group: "extras",
                    icon: "swap_vertical_circle",
                    label: "About lnSubdomains",
                    "content-inset-level": 0.5
                  }, {
                    default: _withCtx(() => [
                      _createVNode(_component_q_card, null, {
                        default: _withCtx(() => [
                          _createVNode(_component_q_card_section, null, {
                            default: _withCtx(() => [
                              _cache[10] || (_cache[10] = _createElementVNode("h5", { class: "text-subtitle1 q-my-none" }, " lnSubdomains: Get paid sats to sell your subdomains ", -1 /* CACHED */)),
                              _createElementVNode("p", null, [
                                _cache[7] || (_cache[7] = _createTextVNode(" Charge people for using your subdomain name...", -1 /* CACHED */)),
                                _cache[8] || (_cache[8] = _createElementVNode("br", null, null, -1 /* CACHED */)),
                                _createElementVNode("a", {
                                  class: "text-secondary",
                                  href: "#",
                                  onClick: _withModifiers($event => (_ctx.open('https://github.com/lnbits/subdomains')), ["prevent"])
                                }, "More details", 8 /* PROPS */, _hoisted_8),
                                _cache[9] || (_cache[9] = _createElementVNode("br", null, null, -1 /* CACHED */)),
                                _createElementVNode("small", null, [
                                  _cache[6] || (_cache[6] = _createTextVNode(" Created by, ", -1 /* CACHED */)),
                                  _createElementVNode("a", {
                                    class: "text-secondary",
                                    href: "#",
                                    onClick: _withModifiers($event => (_ctx.open('https://github.com/grmkris')), ["prevent"])
                                  }, "Kris", 8 /* PROPS */, _hoisted_9)
                                ])
                              ])
                            ]),
                            _: 1 /* STABLE */
                          }),
                          _createVNode(_component_q_btn, {
                            flat: "",
                            label: "Swagger API",
                            onClick: $event => (_ctx.open('/docs#/dnsshop'))
                          }, null, 8 /* PROPS */, ["onClick"])
                        ]),
                        _: 1 /* STABLE */
                      })
                    ]),
                    _: 1 /* STABLE */
                  })
                ]),
                _: 1 /* STABLE */
              })
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      })
    ]),
    _createVNode(_component_q_dialog, {
      modelValue: _ctx.domainDialog.show,
      "onUpdate:modelValue": $event => ((_ctx.domainDialog.show) = $event),
      position: "top",
      onHide: $event => (_ctx.domainDialog.data = {})
    }, {
      default: _withCtx(() => [
        _createVNode(_component_q_card, { class: "q-pa-lg q-pt-xl lnbits__dialog-card" }, {
          default: _withCtx(() => [
            _createElementVNode("div", _hoisted_10, [
              _createVNode(_component_q_select, {
                filled: "",
                dense: "",
                "emit-value": "",
                "map-options": "",
                modelValue: _ctx.domainDialog.data.wallet,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.wallet) = $event),
                options: _ctx.wallets,
                label: "Wallet *"
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options"]),
              _createVNode(_component_q_select, {
                dense: "",
                filled: "",
                modelValue: _ctx.domainDialog.data.allowed_record_types,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.allowed_record_types) = $event),
                multiple: "",
                options: _ctx.dnsRecordTypes,
                label: "Allowed record types",
                hint: _ctx.domainDialog.data.allowed_record_types?.includes('SPF') ? 'SPF is published as TXT.' : undefined
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options", "hint"]),
              _createVNode(_component_q_input, {
                filled: "",
                dense: "",
                "emit-value": "",
                modelValue: _ctx.domainDialog.data.domain,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.domain) = $event),
                modelModifiers: { trim: true },
                type: "text",
                label: "Domain name "
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
              _createVNode(_component_q_input, {
                filled: "",
                dense: "",
                modelValue: _ctx.domainDialog.data.cf_token,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.cf_token) = $event),
                modelModifiers: { trim: true },
                type: "password",
                autocomplete: "new-password",
                label: "Cloudflare API token"
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
              _createVNode(_component_q_input, {
                filled: "",
                dense: "",
                modelValue: _ctx.domainDialog.data.cf_zone_id,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.cf_zone_id) = $event),
                modelModifiers: { trim: true },
                type: "password",
                autocomplete: "new-password",
                label: "Cloudflare Zone Id"
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
              _createVNode(_component_q_input, {
                filled: "",
                dense: "",
                modelValue: _ctx.domainDialog.data.webhook,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.webhook) = $event),
                modelModifiers: { trim: true },
                type: "password",
                autocomplete: "new-password",
                label: "Webhook (optional)",
                hint: _ctx.domainDialog.data.id ? 'Leave credentials blank to keep them. Type - to clear webhook.' : 'Called after DNS provisioning. Requires approval of the webhook origin.'
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "hint"]),
              _createVNode(_component_q_input, {
                filled: "",
                dense: "",
                modelValue: _ctx.domainDialog.data.description,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.description) = $event),
                modelModifiers: { trim: true },
                type: "textarea",
                label: "Description "
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
              _createVNode(_component_q_input, {
                filled: "",
                dense: "",
                modelValue: _ctx.domainDialog.data.cost,
                "onUpdate:modelValue": $event => ((_ctx.domainDialog.data.cost) = $event),
                modelModifiers: { number: true },
                type: "number",
                label: "Amount per day in satoshis"
              }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
              _createElementVNode("div", _hoisted_11, [
                (_ctx.domainDialog.data.id)
                  ? (_openBlock(), _createBlock(_component_q_btn, {
                      key: 0,
                      unelevated: "",
                      color: "primary",
                      type: "button",
                      loading: _ctx.saving,
                      onClick: _ctx.sendFormData
                    }, {
                      default: _withCtx(() => [...(_cache[11] || (_cache[11] = [
                        _createTextVNode("Update Form", -1 /* CACHED */)
                      ]))]),
                      _: 1 /* STABLE */
                    }, 8 /* PROPS */, ["loading", "onClick"]))
                  : (_openBlock(), _createBlock(_component_q_btn, {
                      key: 1,
                      unelevated: "",
                      color: "primary",
                      disable: _ctx.domainDialog.data.cost == null || _ctx.domainDialog.data.cost <= 0 || _ctx.domainDialog.data.domain == null,
                      type: "button",
                      loading: _ctx.saving,
                      onClick: _ctx.sendFormData
                    }, {
                      default: _withCtx(() => [...(_cache[12] || (_cache[12] = [
                        _createTextVNode("Create Domain", -1 /* CACHED */)
                      ]))]),
                      _: 1 /* STABLE */
                    }, 8 /* PROPS */, ["disable", "loading", "onClick"])),
                _withDirectives((_openBlock(), _createBlock(_component_q_btn, {
                  flat: "",
                  color: "grey",
                  class: "q-ml-auto"
                }, {
                  default: _withCtx(() => [...(_cache[13] || (_cache[13] = [
                    _createTextVNode("Cancel", -1 /* CACHED */)
                  ]))]),
                  _: 1 /* STABLE */
                })), [
                  [_directive_close_popup]
                ])
              ])
            ])
          ]),
          _: 1 /* STABLE */
        })
      ]),
      _: 1 /* STABLE */
    }, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "onHide"])
  ]))
}
})()
const publicView = (()=>{
const { toDisplayString: _toDisplayString, createElementVNode: _createElementVNode, resolveComponent: _resolveComponent, createVNode: _createVNode, createTextVNode: _createTextVNode, withCtx: _withCtx, openBlock: _openBlock, createBlock: _createBlock, createCommentVNode: _createCommentVNode, resolveDirective: _resolveDirective, withDirectives: _withDirectives, createElementBlock: _createElementBlock } = Vue

const _hoisted_1 = { class: "row q-col-gutter-md justify-center" }
const _hoisted_2 = { class: "col-12 col-md-7 col-lg-6 q-gutter-y-md" }
const _hoisted_3 = { class: "q-my-none domain-heading" }
const _hoisted_4 = { class: "q-my-none domain-heading" }
const _hoisted_5 = { class: "q-gutter-md" }
const _hoisted_6 = { class: "row q-mt-lg" }
const _hoisted_7 = { class: "text-center q-mb-lg" }
const _hoisted_8 = ["href"]
const _hoisted_9 = { class: "row q-mt-lg" }

return function render(_ctx, _cache) {
  const _component_q_input = _resolveComponent("q-input")
  const _component_q_select = _resolveComponent("q-select")
  const _component_q_btn = _resolveComponent("q-btn")
  const _component_q_card_section = _resolveComponent("q-card-section")
  const _component_q_card = _resolveComponent("q-card")
  const _component_qrcode_vue = _resolveComponent("qrcode-vue")
  const _component_q_responsive = _resolveComponent("q-responsive")
  const _component_q_dialog = _resolveComponent("q-dialog")
  const _directive_close_popup = _resolveDirective("close-popup")

  return (_openBlock(), _createElementBlock("div", _hoisted_1, [
    _createElementVNode("div", _hoisted_2, [
      _createVNode(_component_q_card, { class: "q-pa-lg" }, {
        default: _withCtx(() => [
          _createVNode(_component_q_card_section, { class: "q-pa-none" }, {
            default: _withCtx(() => [
              _createElementVNode("h3", _hoisted_3, _toDisplayString(_ctx.shop.domain), 1 /* TEXT */),
              _cache[3] || (_cache[3] = _createElementVNode("br", null, null, -1 /* CACHED */)),
              _createElementVNode("h5", _hoisted_4, _toDisplayString(_ctx.shop.description), 1 /* TEXT */),
              _cache[4] || (_cache[4] = _createElementVNode("br", null, null, -1 /* CACHED */)),
              _createElementVNode("div", _hoisted_5, [
                _createVNode(_component_q_input, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.form.email,
                  "onUpdate:modelValue": $event => ((_ctx.form.email) = $event),
                  modelModifiers: { trim: true },
                  type: "email",
                  label: "Your email (optional, if you want a reply)"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                _createVNode(_component_q_select, {
                  dense: "",
                  filled: "",
                  modelValue: _ctx.form.record_type,
                  "onUpdate:modelValue": $event => ((_ctx.form.record_type) = $event),
                  options: _ctx.shop.allowed_record_types.split(', '),
                  label: "Record type",
                  hint: _ctx.form.record_type === 'SPF' ? 'SPF is published as TXT.' : undefined
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "options", "hint"]),
                _createVNode(_component_q_input, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.form.subdomain,
                  "onUpdate:modelValue": $event => ((_ctx.form.subdomain) = $event),
                  modelModifiers: { trim: true },
                  type: "text",
                  label: "Subdomain you want"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                _createVNode(_component_q_input, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.form.ip,
                  "onUpdate:modelValue": $event => ((_ctx.form.ip) = $event),
                  modelModifiers: { trim: true },
                  type: "text",
                  label: ['A','AAAA',''].includes(_ctx.form.record_type) ? 'Ip of your server' : ['CNAME','MX','NS','TXT','SPF'].includes(_ctx.form.record_type) ? 'DNS record content' : 'Cloudflare data (JSON)'
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "label"]),
                _createVNode(_component_q_input, {
                  filled: "",
                  dense: "",
                  modelValue: _ctx.form.duration,
                  "onUpdate:modelValue": $event => ((_ctx.form.duration) = $event),
                  modelModifiers: { number: true },
                  min: "1",
                  step: "1",
                  type: "number",
                  label: "Number of days"
                }, null, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue"]),
                _createElementVNode("p", null, [
                  _createTextVNode(" Cost per day: " + _toDisplayString(_ctx.shop.cost) + " sats", 1 /* TEXT */),
                  _cache[0] || (_cache[0] = _createElementVNode("br", null, null, -1 /* CACHED */)),
                  _createTextVNode(" Total cost: " + _toDisplayString(_ctx.amountSats) + " sats ", 1 /* TEXT */)
                ]),
                _createElementVNode("div", _hoisted_6, [
                  _createVNode(_component_q_btn, {
                    unelevated: "",
                    color: "primary",
                    disable: _ctx.form.subdomain == '' || _ctx.form.ip == '' || !_ctx.form.record_type || _ctx.form.duration < 1,
                    type: "button",
                    loading: _ctx.saving,
                    onClick: _ctx.submitInvoice
                  }, {
                    default: _withCtx(() => [...(_cache[1] || (_cache[1] = [
                      _createTextVNode("Submit", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  }, 8 /* PROPS */, ["disable", "loading", "onClick"]),
                  _createVNode(_component_q_btn, {
                    onClick: _ctx.resetForm,
                    flat: "",
                    color: "grey",
                    class: "q-ml-auto"
                  }, {
                    default: _withCtx(() => [...(_cache[2] || (_cache[2] = [
                      _createTextVNode("Cancel", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  }, 8 /* PROPS */, ["onClick"])
                ])
              ])
            ]),
            _: 1 /* STABLE */
          })
        ]),
        _: 1 /* STABLE */
      })
    ]),
    _createVNode(_component_q_dialog, {
      modelValue: _ctx.receive.show,
      "onUpdate:modelValue": $event => ((_ctx.receive.show) = $event),
      position: "top",
      onHide: _ctx.closeReceiveDialog
    }, {
      default: _withCtx(() => [
        (!_ctx.receive.payment_request)
          ? (_openBlock(), _createBlock(_component_q_card, {
              key: 0,
              class: "q-pa-lg q-pt-xl lnbits__dialog-card"
            }))
          : (_openBlock(), _createBlock(_component_q_card, {
              key: 1,
              class: "q-pa-lg q-pt-xl lnbits__dialog-card"
            }, {
              default: _withCtx(() => [
                _createElementVNode("div", _hoisted_7, [
                  _createElementVNode("a", {
                    class: "text-secondary",
                    href: 'lightning:' + _ctx.receive.payment_request
                  }, [
                    _createVNode(_component_q_responsive, {
                      ratio: 1,
                      class: "q-mx-xl"
                    }, {
                      default: _withCtx(() => [
                        _createVNode(_component_qrcode_vue, {
                          value: 'lightning:' + _ctx.receive.payment_request.toUpperCase(),
                          size: 340,
                          margin: 4,
                          class: "rounded-borders"
                        }, null, 8 /* PROPS */, ["value"])
                      ]),
                      _: 1 /* STABLE */
                    })
                  ], 8 /* PROPS */, _hoisted_8)
                ]),
                _cache[7] || (_cache[7] = _createElementVNode("p", { class: "text-center" }, "Waiting for payment...", -1 /* CACHED */)),
                _createElementVNode("div", _hoisted_9, [
                  _createVNode(_component_q_btn, {
                    outline: "",
                    color: "grey",
                    onClick: $event => (_ctx.copy(_ctx.receive.payment_request))
                  }, {
                    default: _withCtx(() => [...(_cache[5] || (_cache[5] = [
                      _createTextVNode("Copy invoice", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  }, 8 /* PROPS */, ["onClick"]),
                  _withDirectives((_openBlock(), _createBlock(_component_q_btn, {
                    flat: "",
                    color: "grey",
                    class: "q-ml-auto"
                  }, {
                    default: _withCtx(() => [...(_cache[6] || (_cache[6] = [
                      _createTextVNode("Close", -1 /* CACHED */)
                    ]))]),
                    _: 1 /* STABLE */
                  })), [
                    [_directive_close_popup]
                  ])
                ])
              ]),
              _: 1 /* STABLE */
            }))
      ]),
      _: 1 /* STABLE */
    }, 8 /* PROPS */, ["modelValue", "onUpdate:modelValue", "onHide"])
  ]))
}
})()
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
