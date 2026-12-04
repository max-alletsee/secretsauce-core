import { defineComponent as X, ref as o, computed as H, watch as Y, onBeforeUnmount as ie, resolveComponent as w, openBlock as v, createElementBlock as D, createElementVNode as r, createTextVNode as q, createVNode as p, createBlock as L, createCommentVNode as $, withCtx as G, toDisplayString as P, Fragment as Z, renderList as ue } from "vue";
import { useSecretSauce as K } from "@secretsauce/ui";
const de = { class: "meal-planner-widget" }, ce = {
  key: 0,
  class: "planner-form"
}, re = { class: "actions" }, ve = {
  key: 3,
  class: "suggestions-pool"
}, pe = { class: "actions" }, me = {
  key: 2,
  class: "suggestion-actions"
}, fe = ["for"], ge = { class: "actions" }, ye = {
  key: 0,
  class: "show-more-row"
}, _e = /* @__PURE__ */ X({
  __name: "MealPlannerWidget",
  emits: ["scheduled"],
  setup(b, { emit: k }) {
    const f = k, d = K(), h = o(5), i = o(""), F = o(""), y = o(!0), c = o(!1), _ = o(null), S = o(""), j = o(""), V = o([]), x = o({}), l = o(5), t = o(5), n = o({}), m = o({});
    function C(a) {
      var e;
      return (n.value[a] || ((e = d.store.household.value) == null ? void 0 : e.meal_types) || []).filter((u) => !u.skipped);
    }
    const I = H(() => C(z()));
    let N = 0, T = !1;
    async function A() {
      const a = ++N, e = /* @__PURE__ */ new Date(`${z()}T12:00:00`);
      e.setDate(e.getDate() + 31);
      try {
        const u = await d.api.get("/api/x/core-timeline/slots", { from: z(), to: e.toLocaleDateString("en-CA") });
        a === N && !T && (n.value = { ...n.value, ...u.days });
      } catch {
        a === N && !T && (n.value = {});
      }
    }
    const U = /* @__PURE__ */ new Map();
    async function O(a) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || n.value[a]) return;
      if (U.has(a)) return U.get(a);
      const e = (async () => {
        try {
          const u = await d.api.get("/api/x/core-timeline/slots", { from: a, to: a });
          T || (n.value = { ...n.value, ...u.days });
        } catch {
        } finally {
          U.delete(a);
        }
      })();
      return U.set(a, e), e;
    }
    Y(x, (a) => {
      for (const e of new Set(Object.values(a))) O(e);
    }, { deep: !0 }), Y(() => d.store.household.value.meal_types, A, { immediate: !0 });
    const B = d.on("core-timeline:slots-changed", () => {
      n.value = {}, A();
      for (const a of new Set(Object.values(x.value))) O(a);
    });
    ie(() => {
      T = !0, ++N, typeof B == "function" && B();
    }), Y(I, (a) => {
      var e, u;
      a.some((g) => g.id === i.value) || (i.value = ((e = a.find((g) => g.id === "dinner")) == null ? void 0 : e.id) || ((u = a[0]) == null ? void 0 : u.id) || "");
    }, { immediate: !0 });
    const J = H(() => V.value.slice(0, l.value)), le = H(() => l.value < V.value.length);
    function z() {
      const a = /* @__PURE__ */ new Date();
      return `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, "0")}-${String(a.getDate()).padStart(2, "0")}`;
    }
    function ae() {
      l.value = Math.min(V.value.length, l.value + t.value);
    }
    async function te() {
      if (!(c.value || !i.value)) {
        c.value = !0, S.value = "", j.value = "";
        try {
          const a = Math.max(1, Number(h.value) || 5), e = await d.api.post("/api/x/core-meal-planner-ai/generate", { days: a, prompt: F.value.trim() || void 0, meal_types: [i.value] }), u = Array.isArray(e == null ? void 0 : e.suggestions) ? e.suggestions : [];
          if (V.value = u, t.value = a, l.value = Math.min(u.length, a), !u.length)
            j.value = (e == null ? void 0 : e.message) || "No eligible recipes available for suggestions.", y.value = !0;
          else {
            y.value = !1;
            for (const g of u)
              x.value[g.id] = g.suggested_date || z(), m.value[g.id] = i.value;
          }
        } catch (a) {
          S.value = (a == null ? void 0 : a.message) || "Failed to generate meal suggestions";
        } finally {
          c.value = !1;
        }
      }
    }
    async function ne(a) {
      if (!_.value) {
        _.value = a.id, S.value = "";
        try {
          const e = x.value[a.id] || z();
          await O(e);
          const u = C(e), g = m.value[a.id] || i.value, E = u.find((R) => R.id === g) || u[0];
          if (!E) throw new Error("No available meal slots on this day");
          const M = await d.api.post(`/api/x/core-meal-planner-ai/suggestions/${a.id}/accept`, { date: e, meal_type: E.id });
          Object.assign(a, M), d.notify({ level: "success", message: `Scheduled ${a.recipe_title} for ${e}` }), f("scheduled", M);
        } catch (e) {
          S.value = (e == null ? void 0 : e.message) || "Failed to schedule meal";
        } finally {
          _.value = null;
        }
      }
    }
    async function se(a) {
      if (!_.value) {
        _.value = a.id, S.value = "";
        try {
          Object.assign(a, await d.api.post(`/api/x/core-meal-planner-ai/suggestions/${a.id}/dismiss`));
        } catch (e) {
          S.value = (e == null ? void 0 : e.message) || "Failed to dismiss suggestion";
        } finally {
          _.value = null;
        }
      }
    }
    return (a, e) => {
      const u = w("InputNumber"), g = w("Select"), E = w("InputText"), M = w("Button"), R = w("Message"), Q = w("Tag"), oe = w("Card");
      return v(), D("section", de, [
        e[8] || (e[8] = r(
          "h3",
          null,
          [
            r("i", {
              class: "pi pi-sparkles",
              "aria-hidden": "true"
            }),
            q(" AI meal suggestions")
          ],
          -1
          /* CACHED */
        )),
        y.value || !V.value.length ? (v(), D("div", ce, [
          e[5] || (e[5] = r(
            "label",
            { for: "planner-days" },
            "Days to plan",
            -1
            /* CACHED */
          )),
          p(u, {
            inputId: "planner-days",
            modelValue: h.value,
            "onUpdate:modelValue": e[0] || (e[0] = (s) => h.value = s),
            min: 1,
            max: 14,
            fluid: ""
          }, null, 8, ["modelValue"]),
          e[6] || (e[6] = r(
            "label",
            { for: "planner-slot" },
            "Meal slot",
            -1
            /* CACHED */
          )),
          p(g, {
            inputId: "planner-slot",
            "aria-label": "Meal slot",
            modelValue: i.value,
            "onUpdate:modelValue": e[1] || (e[1] = (s) => i.value = s),
            options: I.value,
            optionLabel: "label",
            optionValue: "id",
            fluid: ""
          }, null, 8, ["modelValue", "options"]),
          e[7] || (e[7] = r(
            "label",
            { for: "planner-prompt" },
            "Dietary focus / notes",
            -1
            /* CACHED */
          )),
          p(E, {
            id: "planner-prompt",
            modelValue: F.value,
            "onUpdate:modelValue": e[2] || (e[2] = (s) => F.value = s),
            placeholder: "Fast weeknight meals…",
            fluid: ""
          }, null, 8, ["modelValue"]),
          r("div", re, [
            V.value.length ? (v(), L(M, {
              key: 0,
              label: "Cancel",
              severity: "secondary",
              onClick: e[3] || (e[3] = (s) => y.value = !1)
            })) : $("v-if", !0),
            p(M, {
              label: "Generate suggestions",
              icon: "pi pi-sparkles",
              loading: c.value,
              disabled: !i.value,
              onClick: te
            }, null, 8, ["loading", "disabled"])
          ])
        ])) : $("v-if", !0),
        S.value ? (v(), L(R, {
          key: 1,
          severity: "error"
        }, {
          default: G(() => [
            q(
              P(S.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : $("v-if", !0),
        j.value ? (v(), L(R, {
          key: 2,
          severity: "info"
        }, {
          default: G(() => [
            q(
              P(j.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : $("v-if", !0),
        V.value.length ? (v(), D("div", ve, [
          r("div", pe, [
            r(
              "span",
              null,
              "Showing " + P(J.value.length) + " of " + P(V.value.length),
              1
              /* TEXT */
            ),
            p(M, {
              label: y.value ? "Close form" : "New suggestions",
              text: "",
              onClick: e[4] || (e[4] = (s) => y.value = !y.value)
            }, null, 8, ["label"])
          ]),
          (v(!0), D(
            Z,
            null,
            ue(J.value, (s) => (v(), L(
              oe,
              {
                key: s.id,
                class: "sug-card"
              },
              {
                title: G(() => [
                  q(
                    P(s.recipe_title),
                    1
                    /* TEXT */
                  )
                ]),
                content: G(() => [
                  s.status === "accepted" ? (v(), L(Q, {
                    key: 0,
                    value: "Scheduled",
                    severity: "success",
                    icon: "pi pi-check"
                  })) : s.status === "dismissed" ? (v(), L(Q, {
                    key: 1,
                    value: "Dismissed",
                    severity: "secondary"
                  })) : (v(), D("div", me, [
                    r("label", {
                      for: `schedule-${s.id}`
                    }, "Schedule date", 8, fe),
                    p(E, {
                      id: `schedule-${s.id}`,
                      modelValue: x.value[s.id],
                      "onUpdate:modelValue": (W) => x.value[s.id] = W,
                      type: "date",
                      fluid: ""
                    }, null, 8, ["id", "modelValue", "onUpdate:modelValue"]),
                    p(g, {
                      inputId: `schedule-slot-${s.id}`,
                      "aria-label": "Schedule meal slot",
                      modelValue: m.value[s.id],
                      "onUpdate:modelValue": (W) => m.value[s.id] = W,
                      options: C(x.value[s.id] || z()),
                      optionLabel: "label",
                      optionValue: "id",
                      fluid: ""
                    }, null, 8, ["inputId", "modelValue", "onUpdate:modelValue", "options"]),
                    r("div", ge, [
                      p(M, {
                        label: "Dismiss",
                        size: "small",
                        severity: "secondary",
                        disabled: !!_.value,
                        onClick: (W) => se(s)
                      }, null, 8, ["disabled", "onClick"]),
                      p(M, {
                        label: "Add to schedule",
                        size: "small",
                        loading: _.value === s.id,
                        disabled: !!_.value || !i.value,
                        onClick: (W) => ne(s)
                      }, null, 8, ["loading", "disabled", "onClick"])
                    ])
                  ]))
                ]),
                _: 2
                /* DYNAMIC */
              },
              1024
              /* DYNAMIC_SLOTS */
            ))),
            128
            /* KEYED_FRAGMENT */
          )),
          le.value ? (v(), D("div", ye, [
            p(M, {
              label: "Show more",
              icon: "pi pi-angle-down",
              size: "small",
              severity: "secondary",
              outlined: "",
              class: "btn-show-more",
              onClick: ae
            })
          ])) : $("v-if", !0)
        ])) : $("v-if", !0)
      ]);
    };
  }
}), ee = (b, k) => {
  const f = b.__vccOpts || b;
  for (const [d, h] of k)
    f[d] = h;
  return f;
}, be = /* @__PURE__ */ ee(_e, [["__scopeId", "data-v-dde3fec3"]]), ke = {
  key: 0,
  class: "plugin-inline-settings"
}, he = { class: "settings-grid" }, Se = { class: "settings-actions" }, Ve = /* @__PURE__ */ X({
  inheritAttrs: !1,
  __name: "MealPlannerPluginSettings",
  props: {
    context: {}
  },
  setup(b) {
    const k = K(), f = o(!1), d = o(!1), h = o(!1), i = o(""), F = o(["default"]), y = o(["default"]), c = o({
      generate_model_key: "decision",
      condense_model_key: "default"
    });
    function _(l) {
      const t = F.value.length ? F.value : ["default"], n = t.map((m) => ({ value: m, label: m }));
      return t.includes("decision") || n.unshift({ value: "decision", label: "decision (not configured — uses default LLM)" }), l && l !== "decision" && !t.includes(l) && n.unshift({ value: l, label: `${l} (missing — uses default)` }), n;
    }
    function S(l) {
      const t = y.value.length ? y.value : ["default"], n = t.map((m) => ({ value: m, label: m }));
      return l && !t.includes(l) && n.unshift({ value: l, label: `${l} (missing — uses default)` }), n;
    }
    async function j() {
      i.value = "";
      try {
        const [l, t] = await Promise.all([
          k.api.get("/api/x/core-ai-provider/settings").catch(() => ({ models: { default: "gemini-3.8-flash" }, model_classes: { default: "llm" } })),
          k.api.get("/api/plugins/core-meal-planner-ai/config")
        ]), n = l != null && l.models && typeof l.models == "object" ? Object.keys(l.models) : ["default"], m = l != null && l.model_classes && typeof l.model_classes == "object" ? l.model_classes : {};
        F.value = n.length ? n : ["default"];
        const C = n.filter((I) => I === "default" || (m[I] || "llm") === "llm");
        y.value = C.length ? C : ["default"], c.value = {
          generate_model_key: (t == null ? void 0 : t.generate_model_key) || "decision",
          condense_model_key: (t == null ? void 0 : t.condense_model_key) || "default"
        };
      } catch (l) {
        i.value = (l == null ? void 0 : l.message) || "Failed to load meal planner settings";
      }
    }
    Y(f, (l) => {
      l && j();
    });
    async function V() {
      if (!d.value) {
        d.value = !0, i.value = "";
        try {
          const l = await k.api.put("/api/plugins/core-meal-planner-ai/config", { ...c.value });
          c.value = {
            generate_model_key: (l == null ? void 0 : l.generate_model_key) || c.value.generate_model_key,
            condense_model_key: (l == null ? void 0 : l.condense_model_key) || c.value.condense_model_key
          }, k.notify({ level: "success", message: "Meal planner settings updated." });
        } catch (l) {
          i.value = (l == null ? void 0 : l.message) || "Failed to save meal planner settings";
        } finally {
          d.value = !1;
        }
      }
    }
    async function x() {
      if (!h.value) {
        h.value = !0, i.value = "";
        try {
          await k.api.post("/api/x/core-meal-planner-ai/backfill-condensed", {}), k.notify({ level: "success", message: "Started backfilling condensed instructions in the background." });
        } catch (l) {
          i.value = (l == null ? void 0 : l.message) || "Failed to start backfill job";
        } finally {
          h.value = !1;
        }
      }
    }
    return (l, t) => {
      var I, N, T, A, U, O;
      const n = w("Button"), m = w("Message"), C = w("Select");
      return ((N = (I = b.context) == null ? void 0 : I.plugin) == null ? void 0 : N.id) === "core-meal-planner-ai" ? (v(), D(
        Z,
        { key: 0 },
        [
          p(n, {
            label: f.value ? "Close Settings" : "Settings",
            icon: f.value ? "pi pi-chevron-up" : "pi pi-cog",
            size: "small",
            outlined: !f.value,
            disabled: ((A = (T = b.context) == null ? void 0 : T.plugin) == null ? void 0 : A.state) !== "active",
            class: "btn-planner-settings-toggle",
            onClick: t[0] || (t[0] = (B) => f.value = !f.value)
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          f.value && ((O = (U = b.context) == null ? void 0 : U.plugin) == null ? void 0 : O.state) === "active" ? (v(), D("div", ke, [
            i.value ? (v(), L(m, {
              key: 0,
              severity: "error"
            }, {
              default: G(() => [
                q(
                  P(i.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : $("v-if", !0),
            r("div", he, [
              r("div", null, [
                t[3] || (t[3] = r(
                  "label",
                  { for: "planner-generate-model-key" },
                  "Meal plan generation model key",
                  -1
                  /* CACHED */
                )),
                p(C, {
                  inputId: "planner-generate-model-key",
                  "aria-label": "Meal plan generation model key",
                  modelValue: c.value.generate_model_key,
                  "onUpdate:modelValue": t[1] || (t[1] = (B) => c.value.generate_model_key = B),
                  options: _(c.value.generate_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ]),
              r("div", null, [
                t[4] || (t[4] = r(
                  "label",
                  { for: "planner-condense-model-key" },
                  "Instruction condensation model key",
                  -1
                  /* CACHED */
                )),
                p(C, {
                  inputId: "planner-condense-model-key",
                  "aria-label": "Instruction condensation model key",
                  modelValue: c.value.condense_model_key,
                  "onUpdate:modelValue": t[2] || (t[2] = (B) => c.value.condense_model_key = B),
                  options: S(c.value.condense_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ])
            ]),
            r("div", Se, [
              p(n, {
                label: "Backfill condensed instructions",
                icon: "pi pi-refresh",
                size: "small",
                severity: "secondary",
                outlined: "",
                class: "btn-backfill-condensed",
                loading: h.value,
                onClick: x
              }, null, 8, ["loading"]),
              p(n, {
                label: "Save Settings",
                icon: "pi pi-check",
                size: "small",
                loading: d.value,
                onClick: V
              }, null, 8, ["loading"])
            ])
          ])) : $("v-if", !0)
        ],
        64
        /* STABLE_FRAGMENT */
      )) : $("v-if", !0);
    };
  }
}), we = /* @__PURE__ */ ee(Ve, [["__scopeId", "data-v-50c96961"]]);
function Me(b) {
  b.slot("timeline.sidebar", be, { order: 10 }), b.slot("plugin_manager.plugin.actions", we, { order: 10 });
}
export {
  we as MealPlannerPluginSettings,
  be as MealPlannerWidget,
  Me as default
};
