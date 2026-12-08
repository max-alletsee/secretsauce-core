import { defineComponent as de, ref as k, computed as L, watch as re, onMounted as ce, resolveComponent as V, openBlock as n, createElementBlock as c, createBlock as x, withCtx as X, createTextVNode as $, toDisplayString as m, createCommentVNode as h, createElementVNode as o, createVNode as i, Fragment as M, renderList as O } from "vue";
import { useSecretSauce as pe } from "@secretsauce/ui";
const me = { class: "ai-settings" }, ve = { class: "fields" }, fe = { class: "api-key" }, ge = { class: "models-section" }, _e = { class: "models-header" }, ye = { class: "model-rows" }, be = { class: "model-row default-row" }, ke = { class: "model-row decision-row" }, Ve = { class: "prices-section" }, he = {
  class: "price-rows",
  role: "group",
  "aria-labelledby": "ai-prices-title"
}, Ie = { class: "price-model" }, Se = {
  key: 0,
  class: "price-missing"
}, we = { class: "budget-toggle" }, $e = { class: "actions" }, Me = { class: "usage-header" }, Ce = { class: "stats" }, Ue = {
  key: 2,
  class: "usage-list"
}, Ae = {
  key: 3,
  class: "usage-list recent-calls",
  "aria-labelledby": "recent-ai-calls"
}, Fe = { class: "call-task" }, Oe = { class: "call-model" }, De = {
  key: 0,
  class: "call-cost"
}, Le = { key: 4 }, xe = /* @__PURE__ */ de({
  __name: "AiSettings",
  setup(S) {
    const _ = pe(), I = k(!1), v = k(""), p = k({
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
    }), C = k("gemini-3.8-flash"), U = k(""), w = k([]);
    let P = 1;
    const Y = [
      { id: "llm", label: "LLM" },
      { id: "decision", label: "Decision Model" }
    ], Z = [
      { id: "gemini", label: "Google Gemini" },
      { id: "openai", label: "OpenAI" },
      { id: "openrouter", label: "OpenRouter" }
    ], N = L(() => `${p.value.provider}_api_key`), D = k({}), y = k({}), A = L(() => [
      ...new Set([C.value, U.value, ...w.value.map((l) => l.value)].map((l) => l.trim()).filter(Boolean))
    ]);
    re(A, (l) => {
      var e;
      for (const a of l) (e = y.value)[a] ?? (e[a] = { input: null, output: null });
    }, { immediate: !0 });
    function T(l) {
      var a;
      const e = l != null && l.prices && typeof l.prices == "object" ? l.prices : {};
      y.value = Object.fromEntries(Object.entries(e).map(([d, r]) => [d, { input: r.input, output: r.output }]));
      for (const d of A.value) (a = y.value)[d] ?? (a[d] = { input: null, output: null });
    }
    function ee(l) {
      const e = y.value[l];
      return (e == null ? void 0 : e.input) != null && (e == null ? void 0 : e.output) != null;
    }
    function j(l, e) {
      const a = D.value[l];
      return a ? String(a[e]) : "not set";
    }
    const f = k({
      total_cost_usd: 0,
      month_cost_usd: 0,
      month_unpriced_calls: 0,
      total_input_tokens: 0,
      total_output_tokens: 0,
      breakdown_by_plugin: [],
      recent_calls: []
    }), B = L(
      () => (f.value.recent_calls || []).map((l) => ({ ...l, tag: le(l) }))
    ), R = {
      blocked_budget: "budget exceeded",
      blocked_no_key: "no API key",
      blocked_no_decision_model: "no decision model"
    };
    function le(l) {
      return l.status === "error" ? { value: "error", severity: "danger" } : l.status.startsWith("fallback_") ? { value: `${l.model_key} → default`, severity: "warn" } : l.status in R ? { value: R[l.status], severity: "warn" } : null;
    }
    function E(l) {
      return l.status.startsWith("blocked_") ? "" : l.estimated_cost_usd == null ? "no price" : `$${l.estimated_cost_usd.toFixed(4)}`;
    }
    function te(l) {
      const e = new Date(l);
      return Number.isNaN(e.getTime()) ? l : e.toLocaleString(void 0, { dateStyle: "short", timeStyle: "short" });
    }
    function G(l) {
      const e = l != null && l.models && typeof l.models == "object" ? l.models : { default: (l == null ? void 0 : l.model) || "gemini-3.8-flash" }, a = l != null && l.model_classes && typeof l.model_classes == "object" ? l.model_classes : {};
      C.value = e.default || (l == null ? void 0 : l.model) || "gemini-3.8-flash", U.value = e.decision ? String(e.decision) : "", w.value = Object.entries(e).filter(([d]) => d !== "default" && d !== "decision").map(([d, r]) => ({
        id: P++,
        key: d,
        value: String(r),
        modelClass: a[d] === "decision" ? "decision" : "llm"
      }));
    }
    function oe() {
      w.value.push({ id: P++, key: "", value: "", modelClass: "llm" });
    }
    function se(l) {
      w.value.splice(l, 1);
    }
    async function ie() {
      try {
        const l = await _.api.get("/api/x/core-ai-provider/settings");
        Object.assign(p.value, l), G(l), T(l);
      } catch (l) {
        v.value = (l == null ? void 0 : l.message) || "Failed to load AI settings";
      }
    }
    async function ne() {
      try {
        D.value = (await _.api.get("/api/x/core-ai-provider/prices")).built_in || {};
      } catch (l) {
        v.value = (l == null ? void 0 : l.message) || "Failed to load AI prices";
      }
    }
    async function K() {
      try {
        f.value = await _.api.get("/api/x/core-ai-provider/usage");
      } catch (l) {
        v.value = (l == null ? void 0 : l.message) || "Failed to load AI usage";
      }
    }
    async function ae() {
      if (I.value) return;
      v.value = "";
      const l = C.value.trim();
      if (!l) {
        v.value = "The default fallback model name must not be empty";
        return;
      }
      const e = { default: l }, a = { default: "llm" }, d = U.value.trim();
      d && (e.decision = d, a.decision = "decision");
      for (const u of w.value) {
        const s = u.key.trim(), F = u.value.trim();
        if (!s || !F) {
          v.value = "All model keys and model names must be non-empty";
          return;
        }
        if (s === "default" || s === "decision" || s in e) {
          v.value = `Duplicate model key: ${s}`;
          return;
        }
        e[s] = F, a[s] = u.modelClass === "decision" ? "decision" : "llm";
      }
      const r = {};
      for (const u of A.value) {
        const s = y.value[u];
        if (!((s == null ? void 0 : s.input) == null && (s == null ? void 0 : s.output) == null)) {
          if (s.input == null || s.output == null) {
            v.value = `Enter both an input and an output price for ${u}, or neither to use the built-in price`;
            return;
          }
          r[u] = { input: s.input, output: s.output };
        }
      }
      I.value = !0;
      try {
        const u = { ...p.value, model: e.default, models: e, model_classes: a, prices: r }, s = await _.api.put("/api/x/core-ai-provider/settings", u);
        Object.assign(p.value, s), G(s), T(s), _.notify({ level: "success", message: "AI settings updated successfully." });
      } catch (u) {
        v.value = (u == null ? void 0 : u.message) || "Failed to update AI settings";
      } finally {
        I.value = !1;
      }
    }
    return ce(() => {
      ie(), ne(), K();
    }), (l, e) => {
      var z, q, H, J, Q;
      const a = V("Message"), d = V("Select"), r = V("InputText"), u = V("Button"), s = V("InputNumber"), F = V("ToggleSwitch"), ue = V("Divider"), W = V("Tag");
      return n(), c("div", me, [
        v.value ? (n(), x(a, {
          key: 0,
          severity: "error"
        }, {
          default: X(() => [
            $(
              m(v.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : h("v-if", !0),
        o("div", ve, [
          o("div", null, [
            e[6] || (e[6] = o(
              "label",
              { for: "ai-provider" },
              "Provider engine",
              -1
              /* CACHED */
            )),
            i(d, {
              inputId: "ai-provider",
              "aria-label": "Provider engine",
              modelValue: p.value.provider,
              "onUpdate:modelValue": e[0] || (e[0] = (t) => p.value.provider = t),
              options: Z,
              optionLabel: "label",
              optionValue: "id",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          o("div", fe, [
            e[7] || (e[7] = o(
              "label",
              { for: "ai-key" },
              "API key",
              -1
              /* CACHED */
            )),
            i(r, {
              id: "ai-key",
              modelValue: p.value[N.value],
              "onUpdate:modelValue": e[1] || (e[1] = (t) => p.value[N.value] = t),
              type: "password",
              autocomplete: "new-password",
              fluid: ""
            }, null, 8, ["modelValue"]),
            e[8] || (e[8] = o(
              "small",
              null,
              "Stored keys are masked. Leave the mask unchanged to keep the saved key.",
              -1
              /* CACHED */
            ))
          ]),
          o("div", ge, [
            o("div", _e, [
              e[9] || (e[9] = o(
                "span",
                { class: "models-title" },
                "Model definitions (key / class / provider model)",
                -1
                /* CACHED */
              )),
              i(u, {
                label: "Add model",
                icon: "pi pi-plus",
                size: "small",
                outlined: "",
                class: "btn-add-model",
                onClick: oe
              })
            ]),
            o("div", ye, [
              o("div", be, [
                i(r, {
                  id: "ai-model-key-default",
                  modelValue: "default",
                  "aria-label": "Fallback model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(r, {
                  id: "ai-model-class-default",
                  modelValue: "LLM",
                  "aria-label": "Fallback model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(r, {
                  id: "ai-model",
                  "aria-label": "Model name",
                  modelValue: C.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (t) => C.value = t),
                  class: "model-input",
                  fluid: ""
                }, null, 8, ["modelValue"]),
                e[10] || (e[10] = o(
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
              o("div", ke, [
                i(r, {
                  id: "ai-model-key-decision",
                  modelValue: "decision",
                  "aria-label": "Decision model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(r, {
                  id: "ai-model-class-decision",
                  modelValue: "Decision Model",
                  "aria-label": "Decision model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(r, {
                  id: "ai-model-decision",
                  "aria-label": "Decision model name",
                  modelValue: U.value,
                  "onUpdate:modelValue": e[3] || (e[3] = (t) => U.value = t),
                  class: "decision-model-input",
                  placeholder: "Optional (e.g. gemini-decision-1, typesafe/jev-1.14)",
                  fluid: ""
                }, null, 8, ["modelValue"]),
                e[11] || (e[11] = o(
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
              (n(!0), c(
                M,
                null,
                O(w.value, (t, g) => (n(), c("div", {
                  key: t.id,
                  class: "model-row"
                }, [
                  i(r, {
                    id: `ai-model-key-${g}`,
                    "aria-label": `Model key ${g + 1}`,
                    modelValue: t.key,
                    "onUpdate:modelValue": (b) => t.key = b,
                    class: "model-key-input",
                    placeholder: "Key (e.g. fast)",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  i(d, {
                    inputId: `ai-model-class-${g}`,
                    "aria-label": `Model class ${g + 1}`,
                    modelValue: t.modelClass,
                    "onUpdate:modelValue": (b) => t.modelClass = b,
                    options: Y,
                    optionLabel: "label",
                    optionValue: "id",
                    class: "model-class-select",
                    fluid: ""
                  }, null, 8, ["inputId", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  i(r, {
                    id: `ai-model-value-${g}`,
                    "aria-label": `Model name ${g + 1}`,
                    modelValue: t.value,
                    "onUpdate:modelValue": (b) => t.value = b,
                    class: "model-value-input",
                    placeholder: "Provider model name",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  i(u, {
                    icon: "pi pi-trash",
                    severity: "danger",
                    text: "",
                    rounded: "",
                    "aria-label": `Remove model ${t.key || g + 1}`,
                    class: "btn-remove-model",
                    onClick: (b) => se(g)
                  }, null, 8, ["aria-label", "onClick"])
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          o("div", Ve, [
            e[14] || (e[14] = o(
              "span",
              {
                id: "ai-prices-title",
                class: "section-title"
              },
              "Prices (USD per 1M tokens)",
              -1
              /* CACHED */
            )),
            o("small", null, [
              e[12] || (e[12] = $(
                "Leave a price empty to use the built-in one.",
                -1
                /* CACHED */
              )),
              p.value.provider === "openrouter" ? (n(), c(
                M,
                { key: 0 },
                [
                  $(" OpenRouter reports what each call cost; these prices are only used when it doesn't.")
                ],
                64
                /* STABLE_FRAGMENT */
              )) : h("v-if", !0)
            ]),
            o("div", he, [
              e[13] || (e[13] = o(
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
              (n(!0), c(
                M,
                null,
                O(A.value, (t, g) => (n(), c("div", {
                  key: t,
                  class: "price-row"
                }, [
                  o("span", Ie, [
                    $(
                      m(t),
                      1
                      /* TEXT */
                    ),
                    !D.value[t] && !ee(t) ? (n(), c("small", Se, "No price: calls are logged without a cost")) : h("v-if", !0)
                  ]),
                  y.value[t] ? (n(), c(
                    M,
                    { key: 0 },
                    [
                      i(s, {
                        modelValue: y.value[t].input,
                        "onUpdate:modelValue": (b) => y.value[t].input = b,
                        inputId: `ai-price-input-${g}`,
                        "aria-label": `Input price for ${t}`,
                        placeholder: j(t, "input"),
                        min: 0,
                        maxFractionDigits: 4,
                        class: "price-input",
                        fluid: ""
                      }, null, 8, ["modelValue", "onUpdate:modelValue", "inputId", "aria-label", "placeholder"]),
                      i(s, {
                        modelValue: y.value[t].output,
                        "onUpdate:modelValue": (b) => y.value[t].output = b,
                        inputId: `ai-price-output-${g}`,
                        "aria-label": `Output price for ${t}`,
                        placeholder: j(t, "output"),
                        min: 0,
                        maxFractionDigits: 4,
                        class: "price-output",
                        fluid: ""
                      }, null, 8, ["modelValue", "onUpdate:modelValue", "inputId", "aria-label", "placeholder"])
                    ],
                    64
                    /* STABLE_FRAGMENT */
                  )) : h("v-if", !0)
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          o("div", we, [
            i(F, {
              inputId: "enforce-budget",
              modelValue: p.value.enforce_budget,
              "onUpdate:modelValue": e[4] || (e[4] = (t) => p.value.enforce_budget = t)
            }, null, 8, ["modelValue"]),
            e[15] || (e[15] = o(
              "label",
              { for: "enforce-budget" },
              "Enforce monthly budget limit",
              -1
              /* CACHED */
            ))
          ]),
          o("div", null, [
            e[16] || (e[16] = o(
              "label",
              { for: "ai-budget" },
              "Monthly budget limit ($)",
              -1
              /* CACHED */
            )),
            i(s, {
              inputId: "ai-budget",
              modelValue: p.value.monthly_budget,
              "onUpdate:modelValue": e[5] || (e[5] = (t) => p.value.monthly_budget = t),
              min: 0,
              step: 0.5,
              maxFractionDigits: 2,
              fluid: ""
            }, null, 8, ["modelValue"])
          ])
        ]),
        o("div", $e, [
          i(u, {
            label: "Save Settings",
            class: "save-btn",
            icon: "pi pi-check",
            loading: I.value,
            onClick: ae
          }, null, 8, ["loading"])
        ]),
        i(ue),
        o("div", Me, [
          e[17] || (e[17] = o(
            "h4",
            null,
            "Usage & cost",
            -1
            /* CACHED */
          )),
          i(u, {
            label: "Refresh",
            icon: "pi pi-refresh",
            text: "",
            onClick: K
          })
        ]),
        f.value.month_unpriced_calls ? (n(), x(a, {
          key: 1,
          severity: "warn",
          class: "unpriced-warning"
        }, {
          default: X(() => [
            $(
              m(f.value.month_unpriced_calls) + " AI " + m(f.value.month_unpriced_calls === 1 ? "call" : "calls") + " this month used a model without a price and " + m(f.value.month_unpriced_calls === 1 ? "is" : "are") + " not in the month spend. Set its price under Prices.",
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : h("v-if", !0),
        o("div", Ce, [
          o("div", null, [
            e[18] || (e[18] = o(
              "span",
              null,
              "Month spend",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              "$" + m(((z = f.value.month_cost_usd) == null ? void 0 : z.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            e[19] || (e[19] = o(
              "span",
              null,
              "All-time spend",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              "$" + m(((q = f.value.total_cost_usd) == null ? void 0 : q.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            e[20] || (e[20] = o(
              "span",
              null,
              "Input tokens",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              m(((H = f.value.total_input_tokens) == null ? void 0 : H.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            e[21] || (e[21] = o(
              "span",
              null,
              "Output tokens",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              m(((J = f.value.total_output_tokens) == null ? void 0 : J.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ])
        ]),
        (Q = f.value.breakdown_by_plugin) != null && Q.length ? (n(), c("ul", Ue, [
          (n(!0), c(
            M,
            null,
            O(f.value.breakdown_by_plugin, (t) => (n(), c("li", {
              key: t.calling_plugin
            }, [
              o(
                "span",
                null,
                m(t.calling_plugin),
                1
                /* TEXT */
              ),
              i(W, {
                value: `$${t.cost.toFixed(4)} (${t.call_count} calls)`,
                severity: "secondary"
              }, null, 8, ["value"])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : h("v-if", !0),
        e[22] || (e[22] = o(
          "span",
          {
            id: "recent-ai-calls",
            class: "section-title"
          },
          "Recent AI calls",
          -1
          /* CACHED */
        )),
        B.value.length ? (n(), c("ul", Ae, [
          (n(!0), c(
            M,
            null,
            O(B.value, (t) => (n(), c("li", {
              key: t.id
            }, [
              o("span", Fe, [
                $(
                  m(t.calling_plugin) + " · " + m(t.call_type),
                  1
                  /* TEXT */
                ),
                o(
                  "small",
                  null,
                  m(te(t.timestamp)),
                  1
                  /* TEXT */
                )
              ]),
              o("span", Oe, [
                o(
                  "small",
                  null,
                  m(t.model || "—"),
                  1
                  /* TEXT */
                ),
                E(t) ? (n(), c(
                  "small",
                  De,
                  m(E(t)),
                  1
                  /* TEXT */
                )) : h("v-if", !0),
                t.tag ? (n(), x(W, {
                  key: 1,
                  value: t.tag.value,
                  severity: t.tag.severity
                }, null, 8, ["value", "severity"])) : h("v-if", !0)
              ])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : (n(), c("small", Le, "No AI calls yet."))
      ]);
    };
  }
}), Pe = (S, _) => {
  const I = S.__vccOpts || S;
  for (const [v, p] of _)
    I[v] = p;
  return I;
}, Ne = /* @__PURE__ */ Pe(xe, [["__scopeId", "data-v-cc8488b8"]]);
function Be(S) {
  var _;
  (_ = S.settings) != null && _.section && S.settings.section({
    id: "core-ai-provider",
    title: "AI & Budget",
    component: Ne,
    order: 80
  });
}
export {
  Be as default
};
