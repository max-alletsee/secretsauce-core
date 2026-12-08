import { defineComponent as X, ref as o, computed as H, watch as Y, onBeforeUnmount as ie, resolveComponent as w, openBlock as v, createElementBlock as D, createElementVNode as d, createTextVNode as q, createVNode as p, createBlock as U, createCommentVNode as $, withCtx as G, toDisplayString as z, Fragment as Z, renderList as ue } from "vue";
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
    const f = k, c = K(), h = o(5), i = o(""), F = o(""), y = o(!0), r = o(!1), _ = o(null), S = o(""), j = o(""), V = o([]), M = o({}), l = o(5), t = o(5), n = o({}), m = o({});
    function x(a) {
      var e;
      return (n.value[a] || ((e = c.store.household.value) == null ? void 0 : e.meal_types) || []).filter((u) => !u.skipped);
    }
    const I = H(() => x(O()));
    let L = 0, B = !1;
    async function P() {
      const a = ++L, e = /* @__PURE__ */ new Date(`${O()}T12:00:00`);
      e.setDate(e.getDate() + 31);
      try {
        const u = await c.api.get("/api/x/core-timeline/slots", { from: O(), to: e.toLocaleDateString("en-CA") });
        a === L && !B && (n.value = { ...n.value, ...u.days });
      } catch {
        a === L && !B && (n.value = {});
      }
    }
    const N = /* @__PURE__ */ new Map();
    async function A(a) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || n.value[a]) return;
      if (N.has(a)) return N.get(a);
      const e = (async () => {
        try {
          const u = await c.api.get("/api/x/core-timeline/slots", { from: a, to: a });
          B || (n.value = { ...n.value, ...u.days });
        } catch {
        } finally {
          N.delete(a);
        }
      })();
      return N.set(a, e), e;
    }
    Y(M, (a) => {
      for (const e of new Set(Object.values(a))) A(e);
    }, { deep: !0 }), Y(() => c.store.household.value.meal_types, P, { immediate: !0 });
    const T = c.on("core-timeline:slots-changed", () => {
      n.value = {}, P();
      for (const a of new Set(Object.values(M.value))) A(a);
    });
    ie(() => {
      B = !0, ++L, typeof T == "function" && T();
    }), Y(I, (a) => {
      var e, u;
      a.some((g) => g.id === i.value) || (i.value = ((e = a.find((g) => g.id === "dinner")) == null ? void 0 : e.id) || ((u = a[0]) == null ? void 0 : u.id) || "");
    }, { immediate: !0 });
    const J = H(() => V.value.slice(0, l.value)), le = H(() => l.value < V.value.length);
    function O() {
      const a = /* @__PURE__ */ new Date();
      return `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, "0")}-${String(a.getDate()).padStart(2, "0")}`;
    }
    function ae() {
      l.value = Math.min(V.value.length, l.value + t.value);
    }
    async function te() {
      if (!(r.value || !i.value)) {
        r.value = !0, S.value = "", j.value = "";
        try {
          const a = Math.max(1, Number(h.value) || 5), e = await c.api.post("/api/x/core-meal-planner-ai/generate", { days: a, prompt: F.value.trim() || void 0, meal_types: [i.value] }), u = Array.isArray(e == null ? void 0 : e.suggestions) ? e.suggestions : [];
          if (V.value = u, t.value = a, l.value = Math.min(u.length, a), !u.length)
            j.value = (e == null ? void 0 : e.message) || "No eligible recipes available for suggestions.", y.value = !0;
          else {
            y.value = !1;
            for (const g of u)
              M.value[g.id] = g.suggested_date || O(), m.value[g.id] = i.value;
          }
        } catch (a) {
          S.value = (a == null ? void 0 : a.message) || "Failed to generate meal suggestions";
        } finally {
          r.value = !1;
        }
      }
    }
    async function ne(a) {
      if (!_.value) {
        _.value = a.id, S.value = "";
        try {
          const e = M.value[a.id] || O();
          await A(e);
          const u = x(e), g = m.value[a.id] || i.value, E = u.find((R) => R.id === g) || u[0];
          if (!E) throw new Error("No available meal slots on this day");
          const C = await c.api.post(`/api/x/core-meal-planner-ai/suggestions/${a.id}/accept`, { date: e, meal_type: E.id });
          Object.assign(a, C), c.notify({ level: "success", message: `Scheduled ${a.recipe_title} for ${e}` }), f("scheduled", C);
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
          Object.assign(a, await c.api.post(`/api/x/core-meal-planner-ai/suggestions/${a.id}/dismiss`));
        } catch (e) {
          S.value = (e == null ? void 0 : e.message) || "Failed to dismiss suggestion";
        } finally {
          _.value = null;
        }
      }
    }
    return (a, e) => {
      const u = w("InputNumber"), g = w("Select"), E = w("InputText"), C = w("Button"), R = w("Message"), Q = w("Tag"), oe = w("Card");
      return v(), D("section", de, [
        e[8] || (e[8] = d(
          "h3",
          null,
          [
            d("i", {
              class: "pi pi-sparkles",
              "aria-hidden": "true"
            }),
            q(" AI meal suggestions")
          ],
          -1
          /* CACHED */
        )),
        y.value || !V.value.length ? (v(), D("div", ce, [
          e[5] || (e[5] = d(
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
          e[6] || (e[6] = d(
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
          e[7] || (e[7] = d(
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
          d("div", re, [
            V.value.length ? (v(), U(C, {
              key: 0,
              label: "Cancel",
              severity: "secondary",
              onClick: e[3] || (e[3] = (s) => y.value = !1)
            })) : $("v-if", !0),
            p(C, {
              label: "Generate suggestions",
              icon: "pi pi-sparkles",
              loading: r.value,
              disabled: !i.value,
              onClick: te
            }, null, 8, ["loading", "disabled"])
          ])
        ])) : $("v-if", !0),
        S.value ? (v(), U(R, {
          key: 1,
          severity: "error"
        }, {
          default: G(() => [
            q(
              z(S.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : $("v-if", !0),
        j.value ? (v(), U(R, {
          key: 2,
          severity: "info"
        }, {
          default: G(() => [
            q(
              z(j.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : $("v-if", !0),
        V.value.length ? (v(), D("div", ve, [
          d("div", pe, [
            d(
              "span",
              null,
              "Showing " + z(J.value.length) + " of " + z(V.value.length),
              1
              /* TEXT */
            ),
            p(C, {
              label: y.value ? "Close form" : "New suggestions",
              text: "",
              onClick: e[4] || (e[4] = (s) => y.value = !y.value)
            }, null, 8, ["label"])
          ]),
          (v(!0), D(
            Z,
            null,
            ue(J.value, (s) => (v(), U(
              oe,
              {
                key: s.id,
                class: "sug-card"
              },
              {
                title: G(() => [
                  q(
                    z(s.recipe_title),
                    1
                    /* TEXT */
                  )
                ]),
                content: G(() => [
                  s.status === "accepted" ? (v(), U(Q, {
                    key: 0,
                    value: "Scheduled",
                    severity: "success",
                    icon: "pi pi-check"
                  })) : s.status === "dismissed" ? (v(), U(Q, {
                    key: 1,
                    value: "Dismissed",
                    severity: "secondary"
                  })) : (v(), D("div", me, [
                    d("label", {
                      for: `schedule-${s.id}`
                    }, "Schedule date", 8, fe),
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
                      options: x(M.value[s.id] || O()),
                      optionLabel: "label",
                      optionValue: "id",
                      fluid: ""
                    }, null, 8, ["inputId", "modelValue", "onUpdate:modelValue", "options"]),
                    d("div", ge, [
                      p(C, {
                        label: "Dismiss",
                        size: "small",
                        severity: "secondary",
                        disabled: !!_.value,
                        onClick: (W) => se(s)
                      }, null, 8, ["disabled", "onClick"]),
                      p(C, {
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
            p(C, {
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
  for (const [c, h] of k)
    f[c] = h;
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
    const k = K(), f = o(!1), c = o(!1), h = o(!1), i = o(""), F = o(["default"]), y = o(["default"]), r = o({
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
        const x = n.filter((I) => I === "default" || (m[I] || "llm") === "llm");
        y.value = x.length ? x : ["default"], r.value = {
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
      if (!c.value) {
        c.value = !0, i.value = "";
        try {
          const l = await k.api.put("/api/plugins/core-meal-planner-ai/config", { ...r.value });
          r.value = {
            generate_model_key: (l == null ? void 0 : l.generate_model_key) || r.value.generate_model_key,
            condense_model_key: (l == null ? void 0 : l.condense_model_key) || r.value.condense_model_key
          }, k.notify({ level: "success", message: "Meal planner settings updated." });
        } catch (l) {
          i.value = (l == null ? void 0 : l.message) || "Failed to save meal planner settings";
        } finally {
          c.value = !1;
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
      var I, L, B, P, N, A;
      const n = w("Button"), m = w("Message"), x = w("Select");
      return ((L = (I = b.context) == null ? void 0 : I.plugin) == null ? void 0 : L.id) === "core-meal-planner-ai" ? (v(), D(
        Z,
        { key: 0 },
        [
          p(n, {
            label: f.value ? "Close Settings" : "Settings",
            icon: f.value ? "pi pi-chevron-up" : "pi pi-cog",
            size: "small",
            outlined: !f.value,
            disabled: ((P = (B = b.context) == null ? void 0 : B.plugin) == null ? void 0 : P.state) !== "active",
            class: "btn-planner-settings-toggle",
            onClick: t[0] || (t[0] = (T) => f.value = !f.value)
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          f.value && ((A = (N = b.context) == null ? void 0 : N.plugin) == null ? void 0 : A.state) === "active" ? (v(), D("div", ke, [
            i.value ? (v(), U(m, {
              key: 0,
              severity: "error"
            }, {
              default: G(() => [
                q(
                  z(i.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : $("v-if", !0),
            d("div", he, [
              d("div", null, [
                t[3] || (t[3] = d(
                  "label",
                  { for: "planner-generate-model-key" },
                  "Meal plan generation model key",
                  -1
                  /* CACHED */
                )),
                p(x, {
                  inputId: "planner-generate-model-key",
                  "aria-label": "Meal plan generation model key",
                  modelValue: r.value.generate_model_key,
                  "onUpdate:modelValue": t[1] || (t[1] = (T) => r.value.generate_model_key = T),
                  options: _(r.value.generate_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"]),
                t[4] || (t[4] = d(
                  "small",
                  { class: "settings-hint" },
                  "A decision model or an LLM. If its call fails, the default model from AI & Budget is used.",
                  -1
                  /* CACHED */
                ))
              ]),
              d("div", null, [
                t[5] || (t[5] = d(
                  "label",
                  { for: "planner-condense-model-key" },
                  "Instruction condensation model key",
                  -1
                  /* CACHED */
                )),
                p(x, {
                  inputId: "planner-condense-model-key",
                  "aria-label": "Instruction condensation model key",
                  modelValue: r.value.condense_model_key,
                  "onUpdate:modelValue": t[2] || (t[2] = (T) => r.value.condense_model_key = T),
                  options: S(r.value.condense_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ])
            ]),
            d("div", Se, [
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
                loading: c.value,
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
}), we = /* @__PURE__ */ ee(Ve, [["__scopeId", "data-v-03ddeafc"]]);
function Ce(b) {
  b.slot("timeline.sidebar", be, { order: 10 }), b.slot("plugin_manager.plugin.actions", we, { order: 10 });
}
export {
  we as MealPlannerPluginSettings,
  be as MealPlannerWidget,
  Ce as default
};
