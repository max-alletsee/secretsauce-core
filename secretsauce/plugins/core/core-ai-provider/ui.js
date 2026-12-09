import { defineComponent as pe, ref as k, computed as F, watch as me, onMounted as ve, resolveComponent as h, openBlock as i, createElementBlock as d, createBlock as x, withCtx as Z, createTextVNode as w, toDisplayString as p, createCommentVNode as V, createElementVNode as o, createVNode as n, Fragment as I, renderList as N } from "vue";
import { useSecretSauce as fe } from "@secretsauce/ui";
const ge = { class: "ai-settings" }, _e = { class: "fields" }, ye = { class: "api-key" }, be = { class: "models-section" }, ke = { class: "models-header" }, he = { class: "model-rows" }, Ve = { class: "model-row default-row" }, Ie = { class: "model-row decision-row" }, Se = { class: "prices-section" }, we = { class: "price-source" }, $e = {
  class: "price-rows",
  role: "group",
  "aria-labelledby": "ai-prices-title"
}, Me = { class: "price-model" }, Ce = {
  key: 0,
  class: "price-missing"
}, Ue = { class: "budget-toggle" }, Ae = { class: "actions" }, Oe = { class: "usage-header" }, De = { class: "stats" }, Le = {
  key: 2,
  class: "usage-list"
}, Fe = {
  key: 3,
  class: "usage-list recent-calls",
  "aria-labelledby": "recent-ai-calls"
}, Ne = { class: "call-task" }, xe = { class: "call-model" }, Pe = {
  key: 0,
  class: "call-cost"
}, Re = { key: 4 }, Te = /* @__PURE__ */ pe({
  __name: "AiSettings",
  setup($) {
    const _ = fe(), S = k(!1), v = k(""), m = k({
      provider: "gemini",
      model: "gemini-3.8-flash",
      models: { default: "gemini-3.8-flash" },
      model_classes: { default: "llm" },
      gemini_api_key: "",
      openai_api_key: "",
      openrouter_api_key: "",
      enforce_budget: !1,
      monthly_budget: 10,
      prices: {}
    }), C = k("gemini-3.8-flash"), U = k(""), M = k([]);
    let P = 1;
    const ee = [
      { id: "llm", label: "LLM" },
      { id: "decision", label: "Decision Model" }
    ], le = [
      { id: "gemini", label: "Google Gemini" },
      { id: "openai", label: "OpenAI" },
      { id: "openrouter", label: "OpenRouter" }
    ], R = F(() => `${m.value.provider}_api_key`), O = k({}), A = k(null), y = k({}), D = F(() => [
      ...new Set([C.value, U.value, ...M.value.map((e) => e.value)].map((e) => e.trim()).filter(Boolean))
    ]);
    me(D, (e) => {
      var l;
      for (const a of e) (l = y.value)[a] ?? (l[a] = { input: null, output: null });
    }, { immediate: !0 });
    function T(e) {
      var a;
      const l = e != null && e.prices && typeof e.prices == "object" ? e.prices : {};
      y.value = Object.fromEntries(Object.entries(l).map(([r, c]) => [r, { input: c.input, output: c.output }]));
      for (const r of D.value) (a = y.value)[r] ?? (a[r] = { input: null, output: null });
    }
    function te(e) {
      const l = y.value[e];
      return (l == null ? void 0 : l.input) != null && (l == null ? void 0 : l.output) != null;
    }
    function oe(e) {
      return !!A.value && e in O.value && !O.value[e] && !te(e);
    }
    function B(e, l) {
      const a = O.value[e];
      return a ? String(a[l]) : "not set";
    }
    const se = F(() => {
      const e = A.value ? new Date(A.value) : null;
      return e && !Number.isNaN(e.getTime()) ? e.toLocaleDateString(void 0, { dateStyle: "medium" }) : "";
    }), f = k({
      total_cost_usd: 0,
      month_cost_usd: 0,
      month_unpriced_calls: 0,
      total_input_tokens: 0,
      total_output_tokens: 0,
      breakdown_by_plugin: [],
      recent_calls: []
    }), j = F(
      () => (f.value.recent_calls || []).map((e) => ({ ...e, tag: ie(e) }))
    ), E = {
      blocked_budget: "budget exceeded",
      blocked_no_key: "no API key",
      blocked_no_decision_model: "no decision model"
    };
    function ie(e) {
      return e.status === "error" ? { value: "error", severity: "danger" } : e.status.startsWith("fallback_") ? { value: `${e.model_key} → default`, severity: "warn" } : e.status in E ? { value: E[e.status], severity: "warn" } : null;
    }
    function G(e) {
      return e.status.startsWith("blocked_") ? "" : e.estimated_cost_usd == null ? "no price" : `$${e.estimated_cost_usd.toFixed(4)}`;
    }
    function ne(e) {
      const l = new Date(e);
      return Number.isNaN(l.getTime()) ? e : l.toLocaleString(void 0, { dateStyle: "short", timeStyle: "short" });
    }
    function K(e) {
      const l = e != null && e.models && typeof e.models == "object" ? e.models : { default: (e == null ? void 0 : e.model) || "gemini-3.8-flash" }, a = e != null && e.model_classes && typeof e.model_classes == "object" ? e.model_classes : {};
      C.value = l.default || (e == null ? void 0 : e.model) || "gemini-3.8-flash", U.value = l.decision ? String(l.decision) : "", M.value = Object.entries(l).filter(([r]) => r !== "default" && r !== "decision").map(([r, c]) => ({
        id: P++,
        key: r,
        value: String(c),
        modelClass: a[r] === "decision" ? "decision" : "llm"
      }));
    }
    function ae() {
      M.value.push({ id: P++, key: "", value: "", modelClass: "llm" });
    }
    function ue(e) {
      M.value.splice(e, 1);
    }
    async function de() {
      try {
        const e = await _.api.get("/api/x/core-ai-provider/settings");
        Object.assign(m.value, e), K(e), T(e);
      } catch (e) {
        v.value = (e == null ? void 0 : e.message) || "Failed to load AI settings";
      }
    }
    async function W() {
      try {
        const e = await _.api.get("/api/x/core-ai-provider/prices");
        O.value = (e == null ? void 0 : e.defaults) || {}, A.value = (e == null ? void 0 : e.updated_at) || null;
      } catch (e) {
        v.value = (e == null ? void 0 : e.message) || "Failed to load AI prices";
      }
    }
    async function z() {
      try {
        f.value = await _.api.get("/api/x/core-ai-provider/usage");
      } catch (e) {
        v.value = (e == null ? void 0 : e.message) || "Failed to load AI usage";
      }
    }
    async function re() {
      if (S.value) return;
      v.value = "";
      const e = C.value.trim();
      if (!e) {
        v.value = "The default fallback model name must not be empty";
        return;
      }
      const l = { default: e }, a = { default: "llm" }, r = U.value.trim();
      r && (l.decision = r, a.decision = "decision");
      for (const u of M.value) {
        const s = u.key.trim(), L = u.value.trim();
        if (!s || !L) {
          v.value = "All model keys and model names must be non-empty";
          return;
        }
        if (s === "default" || s === "decision" || s in l) {
          v.value = `Duplicate model key: ${s}`;
          return;
        }
        l[s] = L, a[s] = u.modelClass === "decision" ? "decision" : "llm";
      }
      const c = {};
      for (const u of D.value) {
        const s = y.value[u];
        if (!((s == null ? void 0 : s.input) == null && (s == null ? void 0 : s.output) == null)) {
          if (s.input == null || s.output == null) {
            v.value = `Enter both an input and an output price for ${u}, or neither to use OpenRouter's price`;
            return;
          }
          c[u] = { input: s.input, output: s.output };
        }
      }
      S.value = !0;
      try {
        const u = { ...m.value, model: l.default, models: l, model_classes: a, prices: c }, s = await _.api.put("/api/x/core-ai-provider/settings", u);
        Object.assign(m.value, s), K(s), T(s), await W(), _.notify({ level: "success", message: "AI settings updated successfully." });
      } catch (u) {
        v.value = (u == null ? void 0 : u.message) || "Failed to update AI settings";
      } finally {
        S.value = !1;
      }
    }
    return ve(() => {
      de(), W(), z();
    }), (e, l) => {
      var H, J, Q, X, Y;
      const a = h("Message"), r = h("Select"), c = h("InputText"), u = h("Button"), s = h("InputNumber"), L = h("ToggleSwitch"), ce = h("Divider"), q = h("Tag");
      return i(), d("div", ge, [
        v.value ? (i(), x(a, {
          key: 0,
          severity: "error"
        }, {
          default: Z(() => [
            w(
              p(v.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : V("v-if", !0),
        o("div", _e, [
          o("div", null, [
            l[6] || (l[6] = o(
              "label",
              { for: "ai-provider" },
              "Provider engine",
              -1
              /* CACHED */
            )),
            n(r, {
              inputId: "ai-provider",
              "aria-label": "Provider engine",
              modelValue: m.value.provider,
              "onUpdate:modelValue": l[0] || (l[0] = (t) => m.value.provider = t),
              options: le,
              optionLabel: "label",
              optionValue: "id",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          o("div", ye, [
            l[7] || (l[7] = o(
              "label",
              { for: "ai-key" },
              "API key",
              -1
              /* CACHED */
            )),
            n(c, {
              id: "ai-key",
              modelValue: m.value[R.value],
              "onUpdate:modelValue": l[1] || (l[1] = (t) => m.value[R.value] = t),
              type: "password",
              autocomplete: "new-password",
              fluid: ""
            }, null, 8, ["modelValue"]),
            l[8] || (l[8] = o(
              "small",
              null,
              "Stored keys are masked. Leave the mask unchanged to keep the saved key.",
              -1
              /* CACHED */
            ))
          ]),
          o("div", be, [
            o("div", ke, [
              l[9] || (l[9] = o(
                "span",
                { class: "models-title" },
                "Model definitions (key / class / provider model)",
                -1
                /* CACHED */
              )),
              n(u, {
                label: "Add model",
                icon: "pi pi-plus",
                size: "small",
                outlined: "",
                class: "btn-add-model",
                onClick: ae
              })
            ]),
            o("div", he, [
              o("div", Ve, [
                n(c, {
                  id: "ai-model-key-default",
                  modelValue: "default",
                  "aria-label": "Fallback model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(c, {
                  id: "ai-model-class-default",
                  modelValue: "LLM",
                  "aria-label": "Fallback model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(c, {
                  id: "ai-model",
                  "aria-label": "Model name",
                  modelValue: C.value,
                  "onUpdate:modelValue": l[2] || (l[2] = (t) => C.value = t),
                  class: "model-input",
                  fluid: ""
                }, null, 8, ["modelValue"]),
                l[10] || (l[10] = o(
                  "span",
                  {
                    class: "row-spacer",
                    "aria-hidden": "true"
                  },
                  null,
                  -1
                  /* CACHED */
                ))
              ]),
              o("div", Ie, [
                n(c, {
                  id: "ai-model-key-decision",
                  modelValue: "decision",
                  "aria-label": "Decision model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(c, {
                  id: "ai-model-class-decision",
                  modelValue: "Decision Model",
                  "aria-label": "Decision model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(c, {
                  id: "ai-model-decision",
                  "aria-label": "Decision model name",
                  modelValue: U.value,
                  "onUpdate:modelValue": l[3] || (l[3] = (t) => U.value = t),
                  class: "decision-model-input",
                  placeholder: "Optional (e.g. gemini-decision-1, typesafe/jev-1.14)",
                  fluid: ""
                }, null, 8, ["modelValue"]),
                l[11] || (l[11] = o(
                  "span",
                  {
                    class: "row-spacer",
                    "aria-hidden": "true"
                  },
                  null,
                  -1
                  /* CACHED */
                ))
              ]),
              (i(!0), d(
                I,
                null,
                N(M.value, (t, g) => (i(), d("div", {
                  key: t.id,
                  class: "model-row"
                }, [
                  n(c, {
                    id: `ai-model-key-${g}`,
                    "aria-label": `Model key ${g + 1}`,
                    modelValue: t.key,
                    "onUpdate:modelValue": (b) => t.key = b,
                    class: "model-key-input",
                    placeholder: "Key (e.g. fast)",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  n(r, {
                    inputId: `ai-model-class-${g}`,
                    "aria-label": `Model class ${g + 1}`,
                    modelValue: t.modelClass,
                    "onUpdate:modelValue": (b) => t.modelClass = b,
                    options: ee,
                    optionLabel: "label",
                    optionValue: "id",
                    class: "model-class-select",
                    fluid: ""
                  }, null, 8, ["inputId", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  n(c, {
                    id: `ai-model-value-${g}`,
                    "aria-label": `Model name ${g + 1}`,
                    modelValue: t.value,
                    "onUpdate:modelValue": (b) => t.value = b,
                    class: "model-value-input",
                    placeholder: "Provider model name",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  n(u, {
                    icon: "pi pi-trash",
                    severity: "danger",
                    text: "",
                    rounded: "",
                    "aria-label": `Remove model ${t.key || g + 1}`,
                    class: "btn-remove-model",
                    onClick: (b) => ue(g)
                  }, null, 8, ["aria-label", "onClick"])
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          o("div", Se, [
            l[13] || (l[13] = o(
              "span",
              {
                id: "ai-prices-title",
                class: "section-title"
              },
              "Prices (USD per 1M tokens)",
              -1
              /* CACHED */
            )),
            o("small", we, [
              A.value ? (i(), d(
                I,
                { key: 0 },
                [
                  w(
                    "Leave a price empty to use OpenRouter's list price (as of " + p(se.value) + ").",
                    1
                    /* TEXT */
                  )
                ],
                64
                /* STABLE_FRAGMENT */
              )) : (i(), d(
                I,
                { key: 1 },
                [
                  w("OpenRouter's price list hasn't been downloaded yet; until then only the prices entered here are used.")
                ],
                64
                /* STABLE_FRAGMENT */
              )),
              m.value.provider === "openrouter" ? (i(), d(
                I,
                { key: 2 },
                [
                  w(" OpenRouter also reports what each call cost; these prices are only used when it doesn't.")
                ],
                64
                /* STABLE_FRAGMENT */
              )) : V("v-if", !0)
            ]),
            o("div", $e, [
              l[12] || (l[12] = o(
                "div",
                {
                  class: "price-row price-header",
                  "aria-hidden": "true"
                },
                [
                  o("span", null, "Model"),
                  o("span", null, "Input"),
                  o("span", null, "Output")
                ],
                -1
                /* CACHED */
              )),
              (i(!0), d(
                I,
                null,
                N(D.value, (t, g) => (i(), d("div", {
                  key: t,
                  class: "price-row"
                }, [
                  o("span", Me, [
                    w(
                      p(t),
                      1
                      /* TEXT */
                    ),
                    oe(t) ? (i(), d("small", Ce, "No price: calls are logged without a cost")) : V("v-if", !0)
                  ]),
                  y.value[t] ? (i(), d(
                    I,
                    { key: 0 },
                    [
                      n(s, {
                        modelValue: y.value[t].input,
                        "onUpdate:modelValue": (b) => y.value[t].input = b,
                        inputId: `ai-price-input-${g}`,
                        "aria-label": `Input price for ${t}`,
                        placeholder: B(t, "input"),
                        min: 0,
                        maxFractionDigits: 4,
                        class: "price-input",
                        fluid: ""
                      }, null, 8, ["modelValue", "onUpdate:modelValue", "inputId", "aria-label", "placeholder"]),
                      n(s, {
                        modelValue: y.value[t].output,
                        "onUpdate:modelValue": (b) => y.value[t].output = b,
                        inputId: `ai-price-output-${g}`,
                        "aria-label": `Output price for ${t}`,
                        placeholder: B(t, "output"),
                        min: 0,
                        maxFractionDigits: 4,
                        class: "price-output",
                        fluid: ""
                      }, null, 8, ["modelValue", "onUpdate:modelValue", "inputId", "aria-label", "placeholder"])
                    ],
                    64
                    /* STABLE_FRAGMENT */
                  )) : V("v-if", !0)
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          o("div", Ue, [
            n(L, {
              inputId: "enforce-budget",
              modelValue: m.value.enforce_budget,
              "onUpdate:modelValue": l[4] || (l[4] = (t) => m.value.enforce_budget = t)
            }, null, 8, ["modelValue"]),
            l[14] || (l[14] = o(
              "label",
              { for: "enforce-budget" },
              "Enforce monthly budget limit",
              -1
              /* CACHED */
            ))
          ]),
          o("div", null, [
            l[15] || (l[15] = o(
              "label",
              { for: "ai-budget" },
              "Monthly budget limit ($)",
              -1
              /* CACHED */
            )),
            n(s, {
              inputId: "ai-budget",
              modelValue: m.value.monthly_budget,
              "onUpdate:modelValue": l[5] || (l[5] = (t) => m.value.monthly_budget = t),
              min: 0,
              step: 0.5,
              maxFractionDigits: 2,
              fluid: ""
            }, null, 8, ["modelValue"])
          ])
        ]),
        o("div", Ae, [
          n(u, {
            label: "Save Settings",
            class: "save-btn",
            icon: "pi pi-check",
            loading: S.value,
            onClick: re
          }, null, 8, ["loading"])
        ]),
        n(ce),
        o("div", Oe, [
          l[16] || (l[16] = o(
            "h4",
            null,
            "Usage & cost",
            -1
            /* CACHED */
          )),
          n(u, {
            label: "Refresh",
            icon: "pi pi-refresh",
            text: "",
            onClick: z
          })
        ]),
        f.value.month_unpriced_calls ? (i(), x(a, {
          key: 1,
          severity: "warn",
          class: "unpriced-warning"
        }, {
          default: Z(() => [
            w(
              p(f.value.month_unpriced_calls) + " AI " + p(f.value.month_unpriced_calls === 1 ? "call" : "calls") + " this month used a model without a price and " + p(f.value.month_unpriced_calls === 1 ? "is" : "are") + " not in the month spend. Set its price under Prices.",
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : V("v-if", !0),
        o("div", De, [
          o("div", null, [
            l[17] || (l[17] = o(
              "span",
              null,
              "Month spend",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              "$" + p(((H = f.value.month_cost_usd) == null ? void 0 : H.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            l[18] || (l[18] = o(
              "span",
              null,
              "All-time spend",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              "$" + p(((J = f.value.total_cost_usd) == null ? void 0 : J.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            l[19] || (l[19] = o(
              "span",
              null,
              "Input tokens",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              p(((Q = f.value.total_input_tokens) == null ? void 0 : Q.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            l[20] || (l[20] = o(
              "span",
              null,
              "Output tokens",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              p(((X = f.value.total_output_tokens) == null ? void 0 : X.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ])
        ]),
        (Y = f.value.breakdown_by_plugin) != null && Y.length ? (i(), d("ul", Le, [
          (i(!0), d(
            I,
            null,
            N(f.value.breakdown_by_plugin, (t) => (i(), d("li", {
              key: t.calling_plugin
            }, [
              o(
                "span",
                null,
                p(t.calling_plugin),
                1
                /* TEXT */
              ),
              n(q, {
                value: `$${t.cost.toFixed(4)} (${t.call_count} calls)`,
                severity: "secondary"
              }, null, 8, ["value"])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : V("v-if", !0),
        l[21] || (l[21] = o(
          "span",
          {
            id: "recent-ai-calls",
            class: "section-title"
          },
          "Recent AI calls",
          -1
          /* CACHED */
        )),
        j.value.length ? (i(), d("ul", Fe, [
          (i(!0), d(
            I,
            null,
            N(j.value, (t) => (i(), d("li", {
              key: t.id
            }, [
              o("span", Ne, [
                w(
                  p(t.calling_plugin) + " · " + p(t.call_type),
                  1
                  /* TEXT */
                ),
                o(
                  "small",
                  null,
                  p(ne(t.timestamp)),
                  1
                  /* TEXT */
                )
              ]),
              o("span", xe, [
                o(
                  "small",
                  null,
                  p(t.model || "—"),
                  1
                  /* TEXT */
                ),
                G(t) ? (i(), d(
                  "small",
                  Pe,
                  p(G(t)),
                  1
                  /* TEXT */
                )) : V("v-if", !0),
                t.tag ? (i(), x(q, {
                  key: 1,
                  value: t.tag.value,
                  severity: t.tag.severity
                }, null, 8, ["value", "severity"])) : V("v-if", !0)
              ])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : (i(), d("small", Re, "No AI calls yet."))
      ]);
    };
  }
}), Be = ($, _) => {
  const S = $.__vccOpts || $;
  for (const [v, m] of _)
    S[v] = m;
  return S;
}, je = /* @__PURE__ */ Be(Te, [["__scopeId", "data-v-d5984418"]]);
function Ke($) {
  var _;
  (_ = $.settings) != null && _.section && $.settings.section({
    id: "core-ai-provider",
    title: "AI & Budget",
    component: je,
    order: 80
  });
}
export {
  Ke as default
};
