import { defineComponent as Z, ref as o, computed as H, watch as Y, onBeforeUnmount as ue, resolveComponent as w, openBlock as v, createElementBlock as F, createElementVNode as u, createTextVNode as q, createVNode as p, createBlock as U, createCommentVNode as C, withCtx as G, toDisplayString as O, Fragment as K, renderList as de } from "vue";
import { useSecretSauce as ee } from "@secretsauce/ui";
const ce = { class: "meal-planner-widget" }, re = {
  key: 0,
  class: "planner-form"
}, ve = { class: "actions" }, pe = {
  key: 3,
  class: "suggestions-pool"
}, me = { class: "actions" }, fe = {
  key: 2,
  class: "suggestion-actions"
}, ge = ["for"], ye = { class: "actions" }, _e = {
  key: 0,
  class: "show-more-row"
}, be = /* @__PURE__ */ Z({
  __name: "MealPlannerWidget",
  emits: ["scheduled"],
  setup(b, { emit: k }) {
    const f = k, d = ee(), h = o(5), i = o(""), L = o(""), y = o(!0), c = o(!1), _ = o(null), S = o(""), j = o(""), V = o([]), M = o({}), l = o(5), t = o(5), n = o({}), m = o({});
    function $(a) {
      var e;
      return n.value[a] || ((e = d.store.household.value) == null ? void 0 : e.meal_types) || [];
    }
    function I(a) {
      return $(a).filter((e) => !e.skipped);
    }
    const z = H(() => $(A()));
    let B = 0, N = !1;
    async function P() {
      const a = ++B, e = /* @__PURE__ */ new Date(`${A()}T12:00:00`);
      e.setDate(e.getDate() + 31);
      try {
        const r = await d.api.get("/api/x/core-timeline/slots", { from: A(), to: e.toLocaleDateString("en-CA") });
        a === B && !N && (n.value = { ...n.value, ...r.days });
      } catch {
        a === B && !N && (n.value = {});
      }
    }
    const T = /* @__PURE__ */ new Map();
    async function D(a) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || n.value[a]) return;
      if (T.has(a)) return T.get(a);
      const e = (async () => {
        try {
          const r = await d.api.get("/api/x/core-timeline/slots", { from: a, to: a });
          N || (n.value = { ...n.value, ...r.days });
        } catch {
        } finally {
          T.delete(a);
        }
      })();
      return T.set(a, e), e;
    }
    Y(M, (a) => {
      for (const e of new Set(Object.values(a))) D(e);
    }, { deep: !0 }), Y(() => d.store.household.value.meal_types, P, { immediate: !0 });
    const J = d.on("core-timeline:slots-changed", () => {
      n.value = {}, P();
      for (const a of new Set(Object.values(M.value))) D(a);
    });
    ue(() => {
      N = !0, ++B, typeof J == "function" && J();
    }), Y(z, (a) => {
      var e, r;
      a.some((g) => g.id === i.value) || (i.value = ((e = a.find((g) => g.id === "dinner")) == null ? void 0 : e.id) || ((r = a[0]) == null ? void 0 : r.id) || "");
    }, { immediate: !0 });
    const Q = H(() => V.value.slice(0, l.value)), ae = H(() => l.value < V.value.length);
    function A() {
      const a = /* @__PURE__ */ new Date();
      return `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, "0")}-${String(a.getDate()).padStart(2, "0")}`;
    }
    function te() {
      l.value = Math.min(V.value.length, l.value + t.value);
    }
    async function ne() {
      if (!(c.value || !i.value)) {
        c.value = !0, S.value = "", j.value = "";
        try {
          const a = Math.max(1, Number(h.value) || 5), e = await d.api.post("/api/x/core-meal-planner-ai/generate", { days: a, prompt: L.value.trim() || void 0, meal_types: [i.value] }), r = Array.isArray(e == null ? void 0 : e.suggestions) ? e.suggestions : [];
          if (V.value = r, t.value = a, l.value = Math.min(r.length, a), !r.length)
            j.value = (e == null ? void 0 : e.message) || "No eligible recipes available for suggestions.", y.value = !0;
          else {
            y.value = !1;
            for (const g of r)
              M.value[g.id] = g.suggested_date || A(), m.value[g.id] = i.value;
          }
        } catch (a) {
          S.value = (a == null ? void 0 : a.message) || "Failed to generate meal suggestions";
        } finally {
          c.value = !1;
        }
      }
    }
    async function se(a) {
      if (!_.value) {
        _.value = a.id, S.value = "";
        try {
          const e = M.value[a.id] || A();
          await D(e);
          const r = I(e), g = m.value[a.id] || i.value, E = r.find((R) => R.id === g) || r[0];
          if (!E) throw new Error("No available meal slots on this day");
          const x = await d.api.post(`/api/x/core-meal-planner-ai/suggestions/${a.id}/accept`, { date: e, meal_type: E.id });
          Object.assign(a, x), d.notify({ level: "success", message: `Scheduled ${a.recipe_title} for ${e}` }), f("scheduled", x);
        } catch (e) {
          S.value = (e == null ? void 0 : e.message) || "Failed to schedule meal";
        } finally {
          _.value = null;
        }
      }
    }
    async function oe(a) {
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
      const r = w("InputNumber"), g = w("Select"), E = w("InputText"), x = w("Button"), R = w("Message"), X = w("Tag"), ie = w("Card");
      return v(), F("section", ce, [
        e[8] || (e[8] = u(
          "h3",
          null,
          [
            u("i", {
              class: "pi pi-sparkles",
              "aria-hidden": "true"
            }),
            q(" AI meal suggestions")
          ],
          -1
          /* CACHED */
        )),
        y.value || !V.value.length ? (v(), F("div", re, [
          e[5] || (e[5] = u(
            "label",
            { for: "planner-days" },
            "Days to plan",
            -1
            /* CACHED */
          )),
          p(r, {
            inputId: "planner-days",
            modelValue: h.value,
            "onUpdate:modelValue": e[0] || (e[0] = (s) => h.value = s),
            min: 1,
            max: 14,
            fluid: ""
          }, null, 8, ["modelValue"]),
          e[6] || (e[6] = u(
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
            options: z.value,
            optionLabel: "label",
            optionValue: "id",
            fluid: ""
          }, null, 8, ["modelValue", "options"]),
          e[7] || (e[7] = u(
            "label",
            { for: "planner-prompt" },
            "Dietary focus / notes",
            -1
            /* CACHED */
          )),
          p(E, {
            id: "planner-prompt",
            modelValue: L.value,
            "onUpdate:modelValue": e[2] || (e[2] = (s) => L.value = s),
            placeholder: "Fast weeknight meals…",
            fluid: ""
          }, null, 8, ["modelValue"]),
          u("div", ve, [
            V.value.length ? (v(), U(x, {
              key: 0,
              label: "Cancel",
              severity: "secondary",
              onClick: e[3] || (e[3] = (s) => y.value = !1)
            })) : C("v-if", !0),
            p(x, {
              label: "Generate suggestions",
              icon: "pi pi-sparkles",
              loading: c.value,
              disabled: !i.value,
              onClick: ne
            }, null, 8, ["loading", "disabled"])
          ])
        ])) : C("v-if", !0),
        S.value ? (v(), U(R, {
          key: 1,
          severity: "error"
        }, {
          default: G(() => [
            q(
              O(S.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : C("v-if", !0),
        j.value ? (v(), U(R, {
          key: 2,
          severity: "info"
        }, {
          default: G(() => [
            q(
              O(j.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : C("v-if", !0),
        V.value.length ? (v(), F("div", pe, [
          u("div", me, [
            u(
              "span",
              null,
              "Showing " + O(Q.value.length) + " of " + O(V.value.length),
              1
              /* TEXT */
            ),
            p(x, {
              label: y.value ? "Close form" : "New suggestions",
              text: "",
              onClick: e[4] || (e[4] = (s) => y.value = !y.value)
            }, null, 8, ["label"])
          ]),
          (v(!0), F(
            K,
            null,
            de(Q.value, (s) => (v(), U(
              ie,
              {
                key: s.id,
                class: "sug-card"
              },
              {
                title: G(() => [
                  q(
                    O(s.recipe_title),
                    1
                    /* TEXT */
                  )
                ]),
                content: G(() => [
                  s.status === "accepted" ? (v(), U(X, {
                    key: 0,
                    value: "Scheduled",
                    severity: "success",
                    icon: "pi pi-check"
                  })) : s.status === "dismissed" ? (v(), U(X, {
                    key: 1,
                    value: "Dismissed",
                    severity: "secondary"
                  })) : (v(), F("div", fe, [
                    u("label", {
                      for: `schedule-${s.id}`
                    }, "Schedule date", 8, ge),
                    p(E, {
                      id: `schedule-${s.id}`,
                      modelValue: M.value[s.id],
                      "onUpdate:modelValue": (W) => M.value[s.id] = W,
                      type: "date",
                      fluid: ""
                    }, null, 8, ["id", "modelValue", "onUpdate:modelValue"]),
                    p(g, {
                      inputId: `schedule-slot-${s.id}`,
                      "aria-label": "Schedule meal slot",
                      modelValue: m.value[s.id],
                      "onUpdate:modelValue": (W) => m.value[s.id] = W,
                      options: I(M.value[s.id] || A()),
                      optionLabel: "label",
                      optionValue: "id",
                      fluid: ""
                    }, null, 8, ["inputId", "modelValue", "onUpdate:modelValue", "options"]),
                    u("div", ye, [
                      p(x, {
                        label: "Dismiss",
                        size: "small",
                        severity: "secondary",
                        disabled: !!_.value,
                        onClick: (W) => oe(s)
                      }, null, 8, ["disabled", "onClick"]),
                      p(x, {
                        label: "Add to schedule",
                        size: "small",
                        loading: _.value === s.id,
                        disabled: !!_.value || !i.value,
                        onClick: (W) => se(s)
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
          ae.value ? (v(), F("div", _e, [
            p(x, {
              label: "Show more",
              icon: "pi pi-angle-down",
              size: "small",
              severity: "secondary",
              outlined: "",
              class: "btn-show-more",
              onClick: te
            })
          ])) : C("v-if", !0)
        ])) : C("v-if", !0)
      ]);
    };
  }
}), le = (b, k) => {
  const f = b.__vccOpts || b;
  for (const [d, h] of k)
    f[d] = h;
  return f;
}, ke = /* @__PURE__ */ le(be, [["__scopeId", "data-v-dfb49e42"]]), he = {
  key: 0,
  class: "plugin-inline-settings"
}, Se = { class: "settings-grid" }, Ve = { class: "settings-actions" }, we = /* @__PURE__ */ Z({
  inheritAttrs: !1,
  __name: "MealPlannerPluginSettings",
  props: {
    context: {}
  },
  setup(b) {
    const k = ee(), f = o(!1), d = o(!1), h = o(!1), i = o(""), L = o(["default"]), y = o(["default"]), c = o({
      generate_model_key: "decision",
      condense_model_key: "default"
    });
    function _(l) {
      const t = L.value.length ? L.value : ["default"], n = t.map((m) => ({ value: m, label: m }));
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
        L.value = n.length ? n : ["default"];
        const $ = n.filter((I) => I === "default" || (m[I] || "llm") === "llm");
        y.value = $.length ? $ : ["default"], c.value = {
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
    async function M() {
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
      var I, z, B, N, P, T;
      const n = w("Button"), m = w("Message"), $ = w("Select");
      return ((z = (I = b.context) == null ? void 0 : I.plugin) == null ? void 0 : z.id) === "core-meal-planner-ai" ? (v(), F(
        K,
        { key: 0 },
        [
          p(n, {
            label: f.value ? "Close Settings" : "Settings",
            icon: f.value ? "pi pi-chevron-up" : "pi pi-cog",
            size: "small",
            outlined: !f.value,
            disabled: ((N = (B = b.context) == null ? void 0 : B.plugin) == null ? void 0 : N.state) !== "active",
            class: "btn-planner-settings-toggle",
            onClick: t[0] || (t[0] = (D) => f.value = !f.value)
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          f.value && ((T = (P = b.context) == null ? void 0 : P.plugin) == null ? void 0 : T.state) === "active" ? (v(), F("div", he, [
            i.value ? (v(), U(m, {
              key: 0,
              severity: "error"
            }, {
              default: G(() => [
                q(
                  O(i.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : C("v-if", !0),
            u("div", Se, [
              u("div", null, [
                t[3] || (t[3] = u(
                  "label",
                  { for: "planner-generate-model-key" },
                  "Meal plan generation model key",
                  -1
                  /* CACHED */
                )),
                p($, {
                  inputId: "planner-generate-model-key",
                  "aria-label": "Meal plan generation model key",
                  modelValue: c.value.generate_model_key,
                  "onUpdate:modelValue": t[1] || (t[1] = (D) => c.value.generate_model_key = D),
                  options: _(c.value.generate_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"]),
                t[4] || (t[4] = u(
                  "small",
                  { class: "settings-hint" },
                  "A decision model or an LLM. If its call fails, the default model from AI & Budget is used.",
                  -1
                  /* CACHED */
                ))
              ]),
              u("div", null, [
                t[5] || (t[5] = u(
                  "label",
                  { for: "planner-condense-model-key" },
                  "Instruction condensation model key",
                  -1
                  /* CACHED */
                )),
                p($, {
                  inputId: "planner-condense-model-key",
                  "aria-label": "Instruction condensation model key",
                  modelValue: c.value.condense_model_key,
                  "onUpdate:modelValue": t[2] || (t[2] = (D) => c.value.condense_model_key = D),
                  options: S(c.value.condense_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ])
            ]),
            u("div", Ve, [
              p(n, {
                label: "Backfill condensed instructions",
                icon: "pi pi-refresh",
                size: "small",
                severity: "secondary",
                outlined: "",
                class: "btn-backfill-condensed",
                loading: h.value,
                onClick: M
              }, null, 8, ["loading"]),
              p(n, {
                label: "Save Settings",
                icon: "pi pi-check",
                size: "small",
                loading: d.value,
                onClick: V
              }, null, 8, ["loading"])
            ])
          ])) : C("v-if", !0)
        ],
        64
        /* STABLE_FRAGMENT */
      )) : C("v-if", !0);
    };
  }
}), Me = /* @__PURE__ */ le(we, [["__scopeId", "data-v-03ddeafc"]]);
function $e(b) {
  b.slot("timeline.sidebar", ke, { order: 10 }), b.slot("plugin_manager.plugin.actions", Me, { order: 10 });
}
export {
  Me as MealPlannerPluginSettings,
  ke as MealPlannerWidget,
  $e as default
};
