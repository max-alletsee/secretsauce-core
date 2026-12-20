import { defineComponent as U, ref as g, resolveComponent as f, openBlock as V, createElementBlock as w, createElementVNode as u, toDisplayString as M, createVNode as p, createBlock as A, withCtx as $, createTextVNode as E, createCommentVNode as I, watch as D, Fragment as N } from "vue";
import { useSecretSauce as F, AI_REQUEST_TIMEOUT_MS as O } from "@secretsauce/ui";
const P = { class: "translate-dialog" }, z = { class: "dialog-actions" }, L = /* @__PURE__ */ U({
  inheritAttrs: !1,
  __name: "TranslateDialog",
  props: {
    context: {}
  },
  emits: ["resolve", "cancel"],
  setup(s, { emit: i }) {
    var c, v, h;
    const t = s, d = i, n = F(), _ = (c = n.store.currentMember.value) == null ? void 0 : c.preferred_language, a = g(_ && _ !== t.context.recipe.language ? _ : ((h = (v = n.store.household.value) == null ? void 0 : v.languages.translations) == null ? void 0 : h[0]) || "de"), C = [{ id: "en", label: "English" }, { id: "de", label: "German" }, { id: "es", label: "Spanish" }, { id: "fr", label: "French" }, { id: "it", label: "Italian" }, { id: "pt", label: "Portuguese" }, { id: "nl", label: "Dutch" }, { id: "ja", label: "Japanese" }, { id: "zh", label: "Chinese" }], b = g(!1), y = g(""), e = g(!1);
    async function l() {
      b.value = !0, y.value = "", e.value = !1;
      try {
        const o = await n.api.post("/api/x/core-translator/translate", { recipe_id: t.context.recipe.id, target_language: a.value }, { timeoutMs: O });
        n.notify({ level: "success", message: "Recipe translated" }), d("resolve", o), n.navigate(`/recipes/${o.id}`);
      } catch (o) {
        e.value = (o == null ? void 0 : o.code) === "unavailable", y.value = (o == null ? void 0 : o.message) || "Translation failed";
      } finally {
        b.value = !1;
      }
    }
    function m() {
      d("cancel"), n.navigate("/settings?section=core-ai-provider");
    }
    return (o, r) => {
      const B = f("Select"), k = f("Button"), T = f("Message");
      return V(), w("div", P, [
        u(
          "p",
          null,
          M(s.context.recipe.title),
          1
          /* TEXT */
        ),
        r[3] || (r[3] = u(
          "label",
          { for: "target-language" },
          "Target language",
          -1
          /* CACHED */
        )),
        p(B, {
          "aria-label": "Target language",
          inputId: "target-language",
          modelValue: a.value,
          "onUpdate:modelValue": r[0] || (r[0] = (x) => a.value = x),
          options: C,
          optionLabel: "label",
          optionValue: "id",
          fluid: ""
        }, null, 8, ["modelValue"]),
        e.value ? (V(), A(T, {
          key: 0,
          severity: "warn"
        }, {
          default: $(() => [
            r[2] || (r[2] = E(
              "AI isn’t set up yet. ",
              -1
              /* CACHED */
            )),
            p(k, {
              label: "Open AI settings",
              severity: "secondary",
              onClick: m
            })
          ]),
          _: 1
          /* STABLE */
        })) : y.value ? (V(), A(T, {
          key: 1,
          severity: "error"
        }, {
          default: $(() => [
            E(
              M(y.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : I("v-if", !0),
        u("div", z, [
          p(k, {
            label: "Cancel",
            severity: "secondary",
            disabled: b.value,
            onClick: r[1] || (r[1] = (x) => d("cancel"))
          }, null, 8, ["disabled"]),
          p(k, {
            label: "Translate recipe",
            icon: "pi pi-language",
            loading: b.value,
            disabled: !a.value,
            onClick: l
          }, null, 8, ["loading", "disabled"])
        ])
      ]);
    };
  }
}), j = (s, i) => {
  const t = s.__vccOpts || s;
  for (const [d, n] of i)
    t[d] = n;
  return t;
}, R = /* @__PURE__ */ j(L, [["__scopeId", "data-v-f40a940b"]]), G = {
  key: 0,
  class: "plugin-inline-settings"
}, J = { class: "settings-grid" }, Q = { class: "toggle-row" }, q = { class: "settings-actions" }, H = /* @__PURE__ */ U({
  inheritAttrs: !1,
  __name: "TranslatorPluginSettings",
  props: {
    context: {}
  },
  setup(s) {
    const i = F(), t = g(!1), d = g(!1), n = g(""), _ = g(["default"]), a = g({
      auto_translate_members: !1,
      translate_model_key: "default",
      translate_all_model_key: "default"
    });
    function C(e) {
      const l = _.value.length ? _.value : ["default"], m = l.map((c) => ({ value: c, label: c }));
      return e && !l.includes(e) && m.unshift({ value: e, label: `${e} (missing — uses default)` }), m;
    }
    async function b() {
      n.value = "";
      try {
        const [e, l] = await Promise.all([
          i.api.get("/api/x/core-ai-provider/settings").catch(() => ({ models: { default: "gemini-3.8-flash" } })),
          i.api.get("/api/plugins/core-translator/config")
        ]), m = e != null && e.model_classes && typeof e.model_classes == "object" ? e.model_classes : {}, c = e != null && e.models && typeof e.models == "object" ? Object.keys(e.models).filter((v) => v === "default" || (m[v] || "llm") === "llm") : ["default"];
        _.value = c.length ? c : ["default"], a.value = {
          auto_translate_members: !!(l != null && l.auto_translate_members),
          translate_model_key: (l == null ? void 0 : l.translate_model_key) || "default",
          translate_all_model_key: (l == null ? void 0 : l.translate_all_model_key) || "default"
        };
      } catch (e) {
        n.value = (e == null ? void 0 : e.message) || "Failed to load translator settings";
      }
    }
    D(t, (e) => {
      e && b();
    });
    async function y() {
      if (!d.value) {
        d.value = !0, n.value = "";
        try {
          const e = await i.api.put("/api/plugins/core-translator/config", { ...a.value });
          a.value = {
            auto_translate_members: !!(e != null && e.auto_translate_members),
            translate_model_key: (e == null ? void 0 : e.translate_model_key) || a.value.translate_model_key,
            translate_all_model_key: (e == null ? void 0 : e.translate_all_model_key) || a.value.translate_all_model_key
          }, i.notify({ level: "success", message: "Translator settings updated." });
        } catch (e) {
          n.value = (e == null ? void 0 : e.message) || "Failed to save translator settings";
        } finally {
          d.value = !1;
        }
      }
    }
    return (e, l) => {
      var o, r, B, k, T, x;
      const m = f("Button"), c = f("Message"), v = f("Select"), h = f("ToggleSwitch");
      return ((r = (o = s.context) == null ? void 0 : o.plugin) == null ? void 0 : r.id) === "core-translator" ? (V(), w(
        N,
        { key: 0 },
        [
          p(m, {
            label: t.value ? "Close Settings" : "Settings",
            icon: t.value ? "pi pi-chevron-up" : "pi pi-cog",
            size: "small",
            outlined: !t.value,
            disabled: ((k = (B = s.context) == null ? void 0 : B.plugin) == null ? void 0 : k.state) !== "active",
            class: "btn-translator-settings-toggle",
            onClick: l[0] || (l[0] = (S) => t.value = !t.value)
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          t.value && ((x = (T = s.context) == null ? void 0 : T.plugin) == null ? void 0 : x.state) === "active" ? (V(), w("div", G, [
            n.value ? (V(), A(c, {
              key: 0,
              severity: "error"
            }, {
              default: $(() => [
                E(
                  M(n.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : I("v-if", !0),
            u("div", J, [
              u("div", null, [
                l[4] || (l[4] = u(
                  "label",
                  { for: "translator-single-model-key" },
                  "Single recipe translation model key",
                  -1
                  /* CACHED */
                )),
                p(v, {
                  inputId: "translator-single-model-key",
                  "aria-label": "Single recipe translation model key",
                  modelValue: a.value.translate_model_key,
                  "onUpdate:modelValue": l[1] || (l[1] = (S) => a.value.translate_model_key = S),
                  options: C(a.value.translate_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ]),
              u("div", null, [
                l[5] || (l[5] = u(
                  "label",
                  { for: "translator-bulk-model-key" },
                  "Bulk translation model key",
                  -1
                  /* CACHED */
                )),
                p(v, {
                  inputId: "translator-bulk-model-key",
                  "aria-label": "Bulk translation model key",
                  modelValue: a.value.translate_all_model_key,
                  "onUpdate:modelValue": l[2] || (l[2] = (S) => a.value.translate_all_model_key = S),
                  options: C(a.value.translate_all_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ]),
              u("div", Q, [
                p(h, {
                  inputId: "translator-auto-members",
                  modelValue: a.value.auto_translate_members,
                  "onUpdate:modelValue": l[3] || (l[3] = (S) => a.value.auto_translate_members = S)
                }, null, 8, ["modelValue"]),
                l[6] || (l[6] = u(
                  "label",
                  { for: "translator-auto-members" },
                  "Auto-translate for member languages",
                  -1
                  /* CACHED */
                ))
              ])
            ]),
            u("div", q, [
              p(m, {
                label: "Save Settings",
                icon: "pi pi-check",
                size: "small",
                loading: d.value,
                onClick: y
              }, null, 8, ["loading"])
            ])
          ])) : I("v-if", !0)
        ],
        64
        /* STABLE_FRAGMENT */
      )) : I("v-if", !0);
    };
  }
}), W = /* @__PURE__ */ j(H, [["__scopeId", "data-v-690d9999"]]);
function Z(s) {
  s.intent.provider({
    hub: "recipe:actions",
    id: "ai-translate",
    title: "Translate…",
    kind: "ui",
    icon: "language",
    order: 30,
    component: R,
    isAvailable: (i) => {
      var t;
      return !!((t = i == null ? void 0 : i.recipe) != null && t.id);
    }
  }), s.slot("plugin_manager.plugin.actions", W, { order: 10 });
}
export {
  R as TranslateDialog,
  W as TranslatorPluginSettings,
  Z as default
};
