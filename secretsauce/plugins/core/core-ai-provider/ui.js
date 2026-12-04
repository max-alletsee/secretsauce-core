import { defineComponent as H, ref as f, computed as J, onMounted as Q, resolveComponent as c, openBlock as b, createElementBlock as k, createBlock as W, withCtx as X, createTextVNode as Y, toDisplayString as V, createCommentVNode as O, createElementVNode as l, createVNode as i, Fragment as T, renderList as N } from "vue";
import { useSecretSauce as Z } from "@secretsauce/ui";
const ee = { class: "ai-settings" }, le = { class: "fields" }, oe = { class: "api-key" }, se = { class: "models-section" }, te = { class: "models-header" }, ie = { class: "model-rows" }, ne = { class: "model-row default-row" }, ae = { class: "model-row decision-row" }, de = { class: "budget-toggle" }, ue = { class: "actions" }, me = { class: "usage-header" }, re = { class: "stats" }, ce = {
  key: 1,
  class: "usage-list"
}, pe = /* @__PURE__ */ H({
  __name: "AiSettings",
  setup(y) {
    const m = Z(), p = f(!1), d = f(""), a = f({
      provider: "gemini",
      model: "gemini-3.8-flash",
      models: { default: "gemini-3.8-flash" },
      model_classes: { default: "llm" },
      gemini_api_key: "",
      openai_api_key: "",
      openrouter_api_key: "",
      enforce_budget: !1,
      monthly_budget: 10
    }), M = f("gemini-3.8-flash"), S = f(""), I = f([]);
    let $ = 1;
    const R = [
      { id: "llm", label: "LLM" },
      { id: "decision", label: "Decision Model" }
    ], j = [
      { id: "gemini", label: "Google Gemini" },
      { id: "openai", label: "OpenAI" },
      { id: "openrouter", label: "OpenRouter" }
    ], w = J(() => `${a.value.provider}_api_key`), v = f({
      total_cost_usd: 0,
      month_cost_usd: 0,
      total_input_tokens: 0,
      total_output_tokens: 0,
      breakdown_by_plugin: []
    });
    function U(o) {
      const e = o != null && o.models && typeof o.models == "object" ? o.models : { default: (o == null ? void 0 : o.model) || "gemini-3.8-flash" }, g = o != null && o.model_classes && typeof o.model_classes == "object" ? o.model_classes : {};
      M.value = e.default || (o == null ? void 0 : o.model) || "gemini-3.8-flash", S.value = e.decision ? String(e.decision) : "", I.value = Object.entries(e).filter(([u]) => u !== "default" && u !== "decision").map(([u, t]) => ({
        id: $++,
        key: u,
        value: String(t),
        modelClass: g[u] === "decision" ? "decision" : "llm"
      }));
    }
    function B() {
      I.value.push({ id: $++, key: "", value: "", modelClass: "llm" });
    }
    function P(o) {
      I.value.splice(o, 1);
    }
    async function E() {
      try {
        const o = await m.api.get("/api/x/core-ai-provider/settings");
        Object.assign(a.value, o), U(o);
      } catch (o) {
        d.value = (o == null ? void 0 : o.message) || "Failed to load AI settings";
      }
    }
    async function h() {
      try {
        v.value = await m.api.get("/api/x/core-ai-provider/usage");
      } catch (o) {
        d.value = (o == null ? void 0 : o.message) || "Failed to load AI usage";
      }
    }
    async function G() {
      if (p.value) return;
      d.value = "";
      const o = M.value.trim();
      if (!o) {
        d.value = "The default fallback model name must not be empty";
        return;
      }
      const e = { default: o }, g = { default: "llm" }, u = S.value.trim();
      u && (e.decision = u, g.decision = "decision");
      for (const t of I.value) {
        const n = t.key.trim(), C = t.value.trim();
        if (!n || !C) {
          d.value = "All model keys and model names must be non-empty";
          return;
        }
        if (n === "default" || n === "decision" || n in e) {
          d.value = `Duplicate model key: ${n}`;
          return;
        }
        e[n] = C, g[n] = t.modelClass === "decision" ? "decision" : "llm";
      }
      p.value = !0;
      try {
        const t = { ...a.value, model: e.default, models: e, model_classes: g }, n = await m.api.put("/api/x/core-ai-provider/settings", t);
        Object.assign(a.value, n), U(n), m.notify({ level: "success", message: "AI settings updated successfully." });
      } catch (t) {
        d.value = (t == null ? void 0 : t.message) || "Failed to update AI settings";
      } finally {
        p.value = !1;
      }
    }
    return Q(() => {
      E(), h();
    }), (o, e) => {
      var A, F, x, D, L;
      const g = c("Message"), u = c("Select"), t = c("InputText"), n = c("Button"), C = c("ToggleSwitch"), z = c("InputNumber"), K = c("Divider"), q = c("Tag");
      return b(), k("div", ee, [
        d.value ? (b(), W(g, {
          key: 0,
          severity: "error"
        }, {
          default: X(() => [
            Y(
              V(d.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : O("v-if", !0),
        l("div", le, [
          l("div", null, [
            e[6] || (e[6] = l(
              "label",
              { for: "ai-provider" },
              "Provider engine",
              -1
              /* CACHED */
            )),
            i(u, {
              inputId: "ai-provider",
              "aria-label": "Provider engine",
              modelValue: a.value.provider,
              "onUpdate:modelValue": e[0] || (e[0] = (s) => a.value.provider = s),
              options: j,
              optionLabel: "label",
              optionValue: "id",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          l("div", oe, [
            e[7] || (e[7] = l(
              "label",
              { for: "ai-key" },
              "API key",
              -1
              /* CACHED */
            )),
            i(t, {
              id: "ai-key",
              modelValue: a.value[w.value],
              "onUpdate:modelValue": e[1] || (e[1] = (s) => a.value[w.value] = s),
              type: "password",
              autocomplete: "new-password",
              fluid: ""
            }, null, 8, ["modelValue"]),
            e[8] || (e[8] = l(
              "small",
              null,
              "Stored keys are masked. Leave the mask unchanged to keep the saved key.",
              -1
              /* CACHED */
            ))
          ]),
          l("div", se, [
            l("div", te, [
              e[9] || (e[9] = l(
                "span",
                { class: "models-title" },
                "Model definitions (key / class / provider model)",
                -1
                /* CACHED */
              )),
              i(n, {
                label: "Add model",
                icon: "pi pi-plus",
                size: "small",
                outlined: "",
                class: "btn-add-model",
                onClick: B
              })
            ]),
            l("div", ie, [
              l("div", ne, [
                i(t, {
                  id: "ai-model-key-default",
                  modelValue: "default",
                  "aria-label": "Fallback model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(t, {
                  id: "ai-model-class-default",
                  modelValue: "LLM",
                  "aria-label": "Fallback model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(t, {
                  id: "ai-model",
                  "aria-label": "Model name",
                  modelValue: M.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (s) => M.value = s),
                  class: "model-input",
                  fluid: ""
                }, null, 8, ["modelValue"]),
                e[10] || (e[10] = l(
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
              l("div", ae, [
                i(t, {
                  id: "ai-model-key-decision",
                  modelValue: "decision",
                  "aria-label": "Decision model key",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(t, {
                  id: "ai-model-class-decision",
                  modelValue: "Decision Model",
                  "aria-label": "Decision model class",
                  disabled: "",
                  readonly: "",
                  fluid: ""
                }),
                i(t, {
                  id: "ai-model-decision",
                  "aria-label": "Decision model name",
                  modelValue: S.value,
                  "onUpdate:modelValue": e[3] || (e[3] = (s) => S.value = s),
                  class: "decision-model-input",
                  placeholder: "Optional (e.g. gemini-decision-1, typesafe/jev-1.14)",
                  fluid: ""
                }, null, 8, ["modelValue"]),
                e[11] || (e[11] = l(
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
              (b(!0), k(
                T,
                null,
                N(I.value, (s, r) => (b(), k("div", {
                  key: s.id,
                  class: "model-row"
                }, [
                  i(t, {
                    id: `ai-model-key-${r}`,
                    "aria-label": `Model key ${r + 1}`,
                    modelValue: s.key,
                    "onUpdate:modelValue": (_) => s.key = _,
                    class: "model-key-input",
                    placeholder: "Key (e.g. fast)",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  i(u, {
                    inputId: `ai-model-class-${r}`,
                    "aria-label": `Model class ${r + 1}`,
                    modelValue: s.modelClass,
                    "onUpdate:modelValue": (_) => s.modelClass = _,
                    options: R,
                    optionLabel: "label",
                    optionValue: "id",
                    class: "model-class-select",
                    fluid: ""
                  }, null, 8, ["inputId", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  i(t, {
                    id: `ai-model-value-${r}`,
                    "aria-label": `Model name ${r + 1}`,
                    modelValue: s.value,
                    "onUpdate:modelValue": (_) => s.value = _,
                    class: "model-value-input",
                    placeholder: "Provider model name",
                    fluid: ""
                  }, null, 8, ["id", "aria-label", "modelValue", "onUpdate:modelValue"]),
                  i(n, {
                    icon: "pi pi-trash",
                    severity: "danger",
                    text: "",
                    rounded: "",
                    "aria-label": `Remove model ${s.key || r + 1}`,
                    class: "btn-remove-model",
                    onClick: (_) => P(r)
                  }, null, 8, ["aria-label", "onClick"])
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          l("div", de, [
            i(C, {
              inputId: "enforce-budget",
              modelValue: a.value.enforce_budget,
              "onUpdate:modelValue": e[4] || (e[4] = (s) => a.value.enforce_budget = s)
            }, null, 8, ["modelValue"]),
            e[12] || (e[12] = l(
              "label",
              { for: "enforce-budget" },
              "Enforce monthly budget limit",
              -1
              /* CACHED */
            ))
          ]),
          l("div", null, [
            e[13] || (e[13] = l(
              "label",
              { for: "ai-budget" },
              "Monthly budget limit ($)",
              -1
              /* CACHED */
            )),
            i(z, {
              inputId: "ai-budget",
              modelValue: a.value.monthly_budget,
              "onUpdate:modelValue": e[5] || (e[5] = (s) => a.value.monthly_budget = s),
              min: 0,
              step: 0.5,
              maxFractionDigits: 2,
              fluid: ""
            }, null, 8, ["modelValue"])
          ])
        ]),
        l("div", ue, [
          i(n, {
            label: "Save Settings",
            class: "save-btn",
            icon: "pi pi-check",
            loading: p.value,
            onClick: G
          }, null, 8, ["loading"])
        ]),
        i(K),
        l("div", me, [
          e[14] || (e[14] = l(
            "h4",
            null,
            "Usage & cost",
            -1
            /* CACHED */
          )),
          i(n, {
            label: "Refresh",
            icon: "pi pi-refresh",
            text: "",
            onClick: h
          })
        ]),
        l("div", re, [
          l("div", null, [
            e[15] || (e[15] = l(
              "span",
              null,
              "Month spend",
              -1
              /* CACHED */
            )),
            l(
              "strong",
              null,
              "$" + V(((A = v.value.month_cost_usd) == null ? void 0 : A.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          l("div", null, [
            e[16] || (e[16] = l(
              "span",
              null,
              "All-time spend",
              -1
              /* CACHED */
            )),
            l(
              "strong",
              null,
              "$" + V(((F = v.value.total_cost_usd) == null ? void 0 : F.toFixed(4)) || "0.0000"),
              1
              /* TEXT */
            )
          ]),
          l("div", null, [
            e[17] || (e[17] = l(
              "span",
              null,
              "Input tokens",
              -1
              /* CACHED */
            )),
            l(
              "strong",
              null,
              V(((x = v.value.total_input_tokens) == null ? void 0 : x.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ]),
          l("div", null, [
            e[18] || (e[18] = l(
              "span",
              null,
              "Output tokens",
              -1
              /* CACHED */
            )),
            l(
              "strong",
              null,
              V(((D = v.value.total_output_tokens) == null ? void 0 : D.toLocaleString()) || "0"),
              1
              /* TEXT */
            )
          ])
        ]),
        (L = v.value.breakdown_by_plugin) != null && L.length ? (b(), k("ul", ce, [
          (b(!0), k(
            T,
            null,
            N(v.value.breakdown_by_plugin, (s) => (b(), k("li", {
              key: s.calling_plugin
            }, [
              l(
                "span",
                null,
                V(s.calling_plugin),
                1
                /* TEXT */
              ),
              i(q, {
                value: `$${s.cost.toFixed(4)} (${s.call_count} calls)`,
                severity: "secondary"
              }, null, 8, ["value"])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : O("v-if", !0)
      ]);
    };
  }
}), ve = (y, m) => {
  const p = y.__vccOpts || y;
  for (const [d, a] of m)
    p[d] = a;
  return p;
}, ge = /* @__PURE__ */ ve(pe, [["__scopeId", "data-v-212bc5f7"]]);
function ye(y) {
  var m;
  (m = y.settings) != null && m.section && y.settings.section({
    id: "core-ai-provider",
    title: "AI & Budget",
    component: ge,
    order: 80
  });
}
export {
  ye as default
};
