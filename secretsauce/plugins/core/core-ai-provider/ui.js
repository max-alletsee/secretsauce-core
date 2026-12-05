import { defineComponent as ee, ref as b, computed as E, onMounted as le, resolveComponent as f, openBlock as d, createElementBlock as m, createBlock as P, withCtx as oe, createTextVNode as G, toDisplayString as c, createCommentVNode as M, createElementVNode as o, createVNode as n, Fragment as w, renderList as $ } from "vue";
import { useSecretSauce as te } from "@secretsauce/ui";
const se = { class: "ai-settings" }, ne = { class: "fields" }, ae = { class: "api-key" }, ie = { class: "models-section" }, de = { class: "models-header" }, ue = { class: "model-rows" }, re = { class: "model-row default-row" }, me = { class: "model-row decision-row" }, ce = { class: "budget-toggle" }, pe = { class: "actions" }, ve = { class: "usage-header" }, ge = { class: "stats" }, fe = {
  key: 1,
  class: "usage-list"
}, ye = {
  key: 2,
  class: "usage-list recent-calls",
  "aria-labelledby": "recent-ai-calls"
}, _e = { class: "call-task" }, be = { class: "call-model" }, ke = { key: 3 }, Ve = /* @__PURE__ */ ee({
  __name: "AiSettings",
  setup(k) {
    const p = te(), y = b(!1), u = b(""), i = b({
      provider: "gemini",
      model: "gemini-3.8-flash",
      models: { default: "gemini-3.8-flash" },
      model_classes: { default: "llm" },
      gemini_api_key: "",
      openai_api_key: "",
      openrouter_api_key: "",
      enforce_budget: !1,
      monthly_budget: 10
    }), I = b("gemini-3.8-flash"), h = b(""), S = b([]);
    let A = 1;
    const K = [
      { id: "llm", label: "LLM" },
      { id: "decision", label: "Decision Model" }
    ], z = [
      { id: "gemini", label: "Google Gemini" },
      { id: "openai", label: "OpenAI" },
      { id: "openrouter", label: "OpenRouter" }
    ], L = E(() => `${i.value.provider}_api_key`), v = b({
      total_cost_usd: 0,
      month_cost_usd: 0,
      total_input_tokens: 0,
      total_output_tokens: 0,
      breakdown_by_plugin: [],
      recent_calls: []
    }), U = E(
      () => (v.value.recent_calls || []).map((l) => ({ ...l, tag: W(l) }))
    ), D = {
      blocked_budget: "budget exceeded",
      blocked_no_key: "no API key",
      blocked_no_decision_model: "no decision model"
    };
    function W(l) {
      return l.status === "error" ? { value: "error", severity: "danger" } : l.status.startsWith("fallback_") ? { value: `${l.model_key} → default`, severity: "warn" } : l.status in D ? { value: D[l.status], severity: "warn" } : null;
    }
    function q(l) {
      const e = new Date(l);
      return Number.isNaN(e.getTime()) ? l : e.toLocaleString(void 0, { dateStyle: "short", timeStyle: "short" });
    }
    function x(l) {
      const e = l != null && l.models && typeof l.models == "object" ? l.models : { default: (l == null ? void 0 : l.model) || "gemini-3.8-flash" }, _ = l != null && l.model_classes && typeof l.model_classes == "object" ? l.model_classes : {};
      I.value = e.default || (l == null ? void 0 : l.model) || "gemini-3.8-flash", h.value = e.decision ? String(e.decision) : "", S.value = Object.entries(e).filter(([r]) => r !== "default" && r !== "decision").map(([r, s]) => ({
        id: A++,
        key: r,
        value: String(s),
        modelClass: _[r] === "decision" ? "decision" : "llm"
      }));
    }
    function H() {
      S.value.push({ id: A++, key: "", value: "", modelClass: "llm" });
    }
    function J(l) {
      S.value.splice(l, 1);
    }
    async function Q() {
      try {
        const l = await p.api.get("/api/x/core-ai-provider/settings");
        Object.assign(i.value, l), x(l);
      } catch (l) {
        u.value = (l == null ? void 0 : l.message) || "Failed to load AI settings";
      }
    }
    async function F() {
      try {
        v.value = await p.api.get("/api/x/core-ai-provider/usage");
      } catch (l) {
        u.value = (l == null ? void 0 : l.message) || "Failed to load AI usage";
      }
    }
    async function X() {
      if (y.value) return;
      u.value = "";
      const l = I.value.trim();
      if (!l) {
        u.value = "The default fallback model name must not be empty";
        return;
      }
      const e = { default: l }, _ = { default: "llm" }, r = h.value.trim();
      r && (e.decision = r, _.decision = "decision");
      for (const s of S.value) {
        const a = s.key.trim(), C = s.value.trim();
        if (!a || !C) {
          u.value = "All model keys and model names must be non-empty";
          return;
        }
        if (a === "default" || a === "decision" || a in e) {
          u.value = `Duplicate model key: ${a}`;
          return;
        }
        e[a] = C, _[a] = s.modelClass === "decision" ? "decision" : "llm";
      }
      y.value = !0;
      try {
        const s = { ...i.value, model: e.default, models: e, model_classes: _ }, a = await p.api.put("/api/x/core-ai-provider/settings", s);
        Object.assign(i.value, a), x(a), p.notify({ level: "success", message: "AI settings updated successfully." });
      } catch (s) {
        u.value = (s == null ? void 0 : s.message) || "Failed to update AI settings";
      } finally {
        y.value = !1;
      }
    }
    return le(() => {
      Q(), F();
    }), (l, e) => {
      var T, O, B, R, j;
      const _ = f("Message"), r = f("Select"), s = f("InputText"), a = f("Button"), C = f("ToggleSwitch"), Y = f("InputNumber"), Z = f("Divider"), N = f("Tag");
      return d(), m("div", se, [
        u.value ? (d(), P(_, {
          key: 0,
          severity: "error"
        }, {
          default: oe(() => [
            G(
              c(u.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : M("v-if", !0),
        o("div", ne, [
          o("div", null, [
            e[6] || (e[6] = o(
              "label",
              { for: "ai-provider" },
              "Provider engine",
              -1
              /* CACHED */
            )),
            n(r, {
              inputId: "ai-provider",
              "aria-label": "Provider engine",
              modelValue: i.value.provider,
              "onUpdate:modelValue": e[0] || (e[0] = (t) => i.value.provider = t),
              options: z,
              optionLabel: "label",
              optionValue: "id",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          o("div", ae, [
            e[7] || (e[7] = o(
              "label",
              { for: "ai-key" },
              "API key",
              -1
              /* CACHED */
            )),
            n(s, {
              id: "ai-key",
              modelValue: i.value[L.value],
              "onUpdate:modelValue": e[1] || (e[1] = (t) => i.value[L.value] = t),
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
          o("div", ie, [
            o("div", de, [
              e[9] || (e[9] = o(
                "span",
                { class: "models-title" },
                "Model definitions (key / class / provider model)",
                -1
                /* CACHED */
              )),
              n(a, {
                label: "Add model",
                icon: "pi pi-plus",
                size: "small",
                outlined: "",
                class: "btn-add-model",
                onClick: H
              })
            ]),
            o("div", ue, [
              o("div", re, [
                n(s, {
                  id: "ai-model-key-default",
                  modelValue: "default",
                  "aria-label": "Fallback model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(s, {
                  id: "ai-model-class-default",
                  modelValue: "LLM",
                  "aria-label": "Fallback model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(s, {
                  id: "ai-model",
                  "aria-label": "Model name",
                  modelValue: I.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (t) => I.value = t),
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
              o("div", me, [
                n(s, {
                  id: "ai-model-key-decision",
                  modelValue: "decision",
                  "aria-label": "Decision model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(s, {
                  id: "ai-model-class-decision",
                  modelValue: "Decision Model",
                  "aria-label": "Decision model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                n(s, {
                  id: "ai-model-decision",
                  "aria-label": "Decision model name",
                  modelValue: h.value,
                  "onUpdate:modelValue": e[3] || (e[3] = (t) => h.value = t),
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
              (d(!0), m(
                w,
                null,
                $(S.value, (t, g) => (d(), m("div", {
                  key: t.id,
                  class: "model-row"
                }, [
                  n(s, {
                    id: `ai-model-key-${g}`,
                    "aria-label": `Model key ${g + 1}`,
                    modelValue: t.key,
                    "onUpdate:modelValue": (V) => t.key = V,
                    class: "model-key-input",
                    placeholder: "Key (e.g. fast)",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  n(r, {
                    inputId: `ai-model-class-${g}`,
                    "aria-label": `Model class ${g + 1}`,
                    modelValue: t.modelClass,
                    "onUpdate:modelValue": (V) => t.modelClass = V,
                    options: K,
                    optionLabel: "label",
                    optionValue: "id",
                    class: "model-class-select",
                    fluid: ""
                  }, null, 8, ["inputId", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  n(s, {
                    id: `ai-model-value-${g}`,
                    "aria-label": `Model name ${g + 1}`,
                    modelValue: t.value,
                    "onUpdate:modelValue": (V) => t.value = V,
                    class: "model-value-input",
                    placeholder: "Provider model name",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  n(a, {
                    icon: "pi pi-trash",
                    severity: "danger",
                    text: "",
                    rounded: "",
                    "aria-label": `Remove model ${t.key || g + 1}`,
                    class: "btn-remove-model",
                    onClick: (V) => J(g)
                  }, null, 8, ["aria-label", "onClick"])
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          o("div", ce, [
            n(C, {
              inputId: "enforce-budget",
              modelValue: i.value.enforce_budget,
              "onUpdate:modelValue": e[4] || (e[4] = (t) => i.value.enforce_budget = t)
            }, null, 8, ["modelValue"]),
            e[12] || (e[12] = o(
              "label",
              { for: "enforce-budget" },
              "Enforce monthly budget limit",
              -1
              /* CACHED */
            ))
          ]),
          o("div", null, [
            e[13] || (e[13] = o(
              "label",
              { for: "ai-budget" },
              "Monthly budget limit ($)",
              -1
              /* CACHED */
            )),
            n(Y, {
              inputId: "ai-budget",
              modelValue: i.value.monthly_budget,
              "onUpdate:modelValue": e[5] || (e[5] = (t) => i.value.monthly_budget = t),
              min: 0,
              step: 0.5,
              maxFractionDigits: 2,
              fluid: ""
            }, null, 8, ["modelValue"])
          ])
        ]),
        o("div", pe, [
          n(a, {
            label: "Save Settings",
            class: "save-btn",
            icon: "pi pi-check",
            loading: y.value,
            onClick: X
          }, null, 8, ["loading"])
        ]),
        n(Z),
        o("div", ve, [
          e[14] || (e[14] = o(
            "h4",
            null,
            "Usage & cost",
            -1
            /* CACHED */
          )),
          n(a, {
            label: "Refresh",
            icon: "pi pi-refresh",
            text: "",
            onClick: F
          })
        ]),
        o("div", ge, [
          o("div", null, [
            e[15] || (e[15] = o(
              "span",
              null,
              "Month spend",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              "$" + c(((T = v.value.month_cost_usd) == null ? void 0 : T.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            e[16] || (e[16] = o(
              "span",
              null,
              "All-time spend",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              "$" + c(((O = v.value.total_cost_usd) == null ? void 0 : O.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            e[17] || (e[17] = o(
              "span",
              null,
              "Input tokens",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              c(((B = v.value.total_input_tokens) == null ? void 0 : B.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ]),
          o("div", null, [
            e[18] || (e[18] = o(
              "span",
              null,
              "Output tokens",
              -1
              /* CACHED */
            )),
            o(
              "strong",
              null,
              c(((R = v.value.total_output_tokens) == null ? void 0 : R.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ])
        ]),
        (j = v.value.breakdown_by_plugin) != null && j.length ? (d(), m("ul", fe, [
          (d(!0), m(
            w,
            null,
            $(v.value.breakdown_by_plugin, (t) => (d(), m("li", {
              key: t.calling_plugin
            }, [
              o(
                "span",
                null,
                c(t.calling_plugin),
                1
                /* TEXT */
              ),
              n(N, {
                value: `$${t.cost.toFixed(4)} (${t.call_count} calls)`,
                severity: "secondary"
              }, null, 8, ["value"])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : M("v-if", !0),
        e[19] || (e[19] = o(
          "span",
          {
            id: "recent-ai-calls",
            class: "section-title"
          },
          "Recent AI calls",
          -1
          /* CACHED */
        )),
        U.value.length ? (d(), m("ul", ye, [
          (d(!0), m(
            w,
            null,
            $(U.value, (t) => (d(), m("li", {
              key: t.id
            }, [
              o("span", _e, [
                G(
                  c(t.calling_plugin) + " · " + c(t.call_type),
                  1
                  /* TEXT */
                ),
                o(
                  "small",
                  null,
                  c(q(t.timestamp)),
                  1
                  /* TEXT */
                )
              ]),
              o("span", be, [
                o(
                  "small",
                  null,
                  c(t.model || "—"),
                  1
                  /* TEXT */
                ),
                t.tag ? (d(), P(N, {
                  key: 0,
                  value: t.tag.value,
                  severity: t.tag.severity
                }, null, 8, ["value", "severity"])) : M("v-if", !0)
              ])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : (d(), m("small", ke, "No AI calls yet."))
      ]);
    };
  }
}), Se = (k, p) => {
  const y = k.__vccOpts || k;
  for (const [u, i] of p)
    y[u] = i;
  return y;
}, Ie = /* @__PURE__ */ Se(Ve, [["__scopeId", "data-v-c3daee88"]]);
function Me(k) {
  var p;
  (p = k.settings) != null && p.section && k.settings.section({
    id: "core-ai-provider",
    title: "AI & Budget",
    component: Ie,
    order: 80
  });
}
export {
  Me as default
};
