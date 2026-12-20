import { defineComponent as Z, ref as o, computed as Y, watch as Q, onBeforeUnmount as ue, resolveComponent as w, openBlock as v, createElementBlock as F, createElementVNode as u, createTextVNode as W, createVNode as p, createBlock as N, createCommentVNode as C, withCtx as q, toDisplayString as j, Fragment as K, renderList as de } from "vue";
import { useSecretSauce as ee, AI_REQUEST_TIMEOUT_MS as ce } from "@secretsauce/ui";
const re = { class: "meal-planner-widget" }, ve = {
  key: 0,
  class: "planner-form"
}, pe = { class: "actions" }, me = {
  key: 3,
  class: "suggestions-pool"
}, fe = { class: "actions" }, ge = {
  key: 2,
  class: "suggestion-actions"
}, ye = ["for"], _e = { class: "actions" }, be = {
  key: 0,
  class: "show-more-row"
}, ke = /* @__PURE__ */ Z({
  __name: "MealPlannerWidget",
  emits: ["scheduled"],
  setup(b, { emit: k }) {
    const f = k, d = ee(), h = o(5), i = o(""), T = o(""), y = o(!0), c = o(!1), _ = o(null), S = o(""), A = o(""), V = o([]), M = o({}), l = o(5), t = o(5), n = o({}), m = o({});
    function $(a) {
      var e;
      return n.value[a] || ((e = d.store.household.value) == null ? void 0 : e.meal_types) || [];
    }
    function I(a) {
      return $(a).filter((e) => !e.skipped);
    }
    const z = Y(() => $(O()));
    let U = 0, L = !1;
    async function P() {
      const a = ++U, e = /* @__PURE__ */ new Date(`${O()}T12:00:00`);
      e.setDate(e.getDate() + 31);
      try {
        const r = await d.api.get("/api/x/core-timeline/slots", { from: O(), to: e.toLocaleDateString("en-CA") });
        a === U && !L && (n.value = { ...n.value, ...r.days });
      } catch {
        a === U && !L && (n.value = {});
      }
    }
    const B = /* @__PURE__ */ new Map();
    async function D(a) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || n.value[a]) return;
      if (B.has(a)) return B.get(a);
      const e = (async () => {
        try {
          const r = await d.api.get("/api/x/core-timeline/slots", { from: a, to: a });
          L || (n.value = { ...n.value, ...r.days });
        } catch {
        } finally {
          B.delete(a);
        }
      })();
      return B.set(a, e), e;
    }
    Q(M, (a) => {
      for (const e of new Set(Object.values(a))) D(e);
    }, { deep: !0 }), Q(() => d.store.household.value.meal_types, P, { immediate: !0 });
    const H = d.on("core-timeline:slots-changed", () => {
      n.value = {}, P();
      for (const a of new Set(Object.values(M.value))) D(a);
    });
    ue(() => {
      L = !0, ++U, typeof H == "function" && H();
    }), Q(z, (a) => {
      var e, r;
      a.some((g) => g.id === i.value) || (i.value = ((e = a.find((g) => g.id === "dinner")) == null ? void 0 : e.id) || ((r = a[0]) == null ? void 0 : r.id) || "");
    }, { immediate: !0 });
    const J = Y(() => V.value.slice(0, l.value)), ae = Y(() => l.value < V.value.length);
    function O() {
      const a = /* @__PURE__ */ new Date();
      return `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, "0")}-${String(a.getDate()).padStart(2, "0")}`;
    }
    function te() {
      l.value = Math.min(V.value.length, l.value + t.value);
    }
    async function ne() {
      if (!(c.value || !i.value)) {
        c.value = !0, S.value = "", A.value = "";
        try {
          const a = Math.max(1, Number(h.value) || 5), e = await d.api.post("/api/x/core-meal-planner-ai/generate", { days: a, prompt: T.value.trim() || void 0, meal_types: [i.value] }, { timeoutMs: ce }), r = Array.isArray(e == null ? void 0 : e.suggestions) ? e.suggestions : [];
          if (V.value = r, t.value = a, l.value = Math.min(r.length, a), !r.length)
            A.value = (e == null ? void 0 : e.message) || "No eligible recipes available for suggestions.", y.value = !0;
          else {
            y.value = !1;
            for (const g of r)
              M.value[g.id] = g.suggested_date || O(), m.value[g.id] = i.value;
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
          const e = M.value[a.id] || O();
          await D(e);
          const r = I(e), g = m.value[a.id] || i.value, E = r.find((G) => G.id === g) || r[0];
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
      const r = w("InputNumber"), g = w("Select"), E = w("InputText"), x = w("Button"), G = w("Message"), X = w("Tag"), ie = w("Card");
      return v(), F("section", re, [
        e[8] || (e[8] = u(
          "h3",
          null,
          [
            u("i", {
              class: "pi pi-sparkles",
              "aria-hidden": "true"
            }),
            W(" AI meal suggestions")
          ],
          -1
          /* CACHED */
        )),
        y.value || !V.value.length ? (v(), F("div", ve, [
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
            modelValue: T.value,
            "onUpdate:modelValue": e[2] || (e[2] = (s) => T.value = s),
            placeholder: "Fast weeknight meals…",
            fluid: ""
          }, null, 8, ["modelValue"]),
          u("div", pe, [
            V.value.length ? (v(), N(x, {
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
        S.value ? (v(), N(G, {
          key: 1,
          severity: "error"
        }, {
          default: q(() => [
            W(
              j(S.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : C("v-if", !0),
        A.value ? (v(), N(G, {
          key: 2,
          severity: "info"
        }, {
          default: q(() => [
            W(
              j(A.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : C("v-if", !0),
        V.value.length ? (v(), F("div", me, [
          u("div", fe, [
            u(
              "span",
              null,
              "Showing " + j(J.value.length) + " of " + j(V.value.length),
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
            de(J.value, (s) => (v(), N(
              ie,
              {
                key: s.id,
                class: "sug-card"
              },
              {
                title: q(() => [
                  W(
                    j(s.recipe_title),
                    1
                    /* TEXT */
                  )
                ]),
                content: q(() => [
                  s.status === "accepted" ? (v(), N(X, {
                    key: 0,
                    value: "Scheduled",
                    severity: "success",
                    icon: "pi pi-check"
                  })) : s.status === "dismissed" ? (v(), N(X, {
                    key: 1,
                    value: "Dismissed",
                    severity: "secondary"
                  })) : (v(), F("div", ge, [
                    u("label", {
                      for: `schedule-${s.id}`
                    }, "Schedule date", 8, ye),
                    p(E, {
                      id: `schedule-${s.id}`,
                      modelValue: M.value[s.id],
                      "onUpdate:modelValue": (R) => M.value[s.id] = R,
                      type: "date",
                      fluid: ""
                    }, null, 8, ["id", "modelValue", "onUpdate:modelValue"]),
                    p(g, {
                      inputId: `schedule-slot-${s.id}`,
                      "aria-label": "Schedule meal slot",
                      modelValue: m.value[s.id],
                      "onUpdate:modelValue": (R) => m.value[s.id] = R,
                      options: I(M.value[s.id] || O()),
                      optionLabel: "label",
                      optionValue: "id",
                      fluid: ""
                    }, null, 8, ["inputId", "modelValue", "onUpdate:modelValue", "options"]),
                    u("div", _e, [
                      p(x, {
                        label: "Dismiss",
                        size: "small",
                        severity: "secondary",
                        disabled: !!_.value,
                        onClick: (R) => oe(s)
                      }, null, 8, ["disabled", "onClick"]),
                      p(x, {
                        label: "Add to schedule",
                        size: "small",
                        loading: _.value === s.id,
                        disabled: !!_.value || !i.value,
                        onClick: (R) => se(s)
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
          ae.value ? (v(), F("div", be, [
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
}, he = /* @__PURE__ */ le(ke, [["__scopeId", "data-v-cd2ba57d"]]), Se = {
  key: 0,
  class: "plugin-inline-settings"
}, Ve = { class: "settings-grid" }, we = { class: "settings-actions" }, Me = /* @__PURE__ */ Z({
  inheritAttrs: !1,
  __name: "MealPlannerPluginSettings",
  props: {
    context: {}
  },
  setup(b) {
    const k = ee(), f = o(!1), d = o(!1), h = o(!1), i = o(""), T = o(["default"]), y = o(["default"]), c = o({
      generate_model_key: "decision",
      condense_model_key: "default"
    });
    function _(l) {
      const t = T.value.length ? T.value : ["default"], n = t.map((m) => ({ value: m, label: m }));
      return t.includes("decision") || n.unshift({ value: "decision", label: "decision (not configured — uses default LLM)" }), l && l !== "decision" && !t.includes(l) && n.unshift({ value: l, label: `${l} (missing — uses default)` }), n;
    }
    function S(l) {
      const t = y.value.length ? y.value : ["default"], n = t.map((m) => ({ value: m, label: m }));
      return l && !t.includes(l) && n.unshift({ value: l, label: `${l} (missing — uses default)` }), n;
    }
    async function A() {
      i.value = "";
      try {
        const [l, t] = await Promise.all([
          k.api.get("/api/x/core-ai-provider/settings").catch(() => ({ models: { default: "gemini-3.8-flash" }, model_classes: { default: "llm" } })),
          k.api.get("/api/plugins/core-meal-planner-ai/config")
        ]), n = l != null && l.models && typeof l.models == "object" ? Object.keys(l.models) : ["default"], m = l != null && l.model_classes && typeof l.model_classes == "object" ? l.model_classes : {};
        T.value = n.length ? n : ["default"];
        const $ = n.filter((I) => I === "default" || (m[I] || "llm") === "llm");
        y.value = $.length ? $ : ["default"], c.value = {
          generate_model_key: (t == null ? void 0 : t.generate_model_key) || "decision",
          condense_model_key: (t == null ? void 0 : t.condense_model_key) || "default"
        };
      } catch (l) {
        i.value = (l == null ? void 0 : l.message) || "Failed to load meal planner settings";
      }
    }
    Q(f, (l) => {
      l && A();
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
      var I, z, U, L, P, B;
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
            disabled: ((L = (U = b.context) == null ? void 0 : U.plugin) == null ? void 0 : L.state) !== "active",
            class: "btn-planner-settings-toggle",
            onClick: t[0] || (t[0] = (D) => f.value = !f.value)
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          f.value && ((B = (P = b.context) == null ? void 0 : P.plugin) == null ? void 0 : B.state) === "active" ? (v(), F("div", Se, [
            i.value ? (v(), N(m, {
              key: 0,
              severity: "error"
            }, {
              default: q(() => [
                W(
                  j(i.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : C("v-if", !0),
            u("div", Ve, [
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
            u("div", we, [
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
}), xe = /* @__PURE__ */ le(Me, [["__scopeId", "data-v-03ddeafc"]]);
function Ie(b) {
  b.slot("timeline.sidebar", he, { order: 10 }), b.slot("plugin_manager.plugin.actions", xe, { order: 10 });
}
export {
  xe as MealPlannerPluginSettings,
  he as MealPlannerWidget,
  Ie as default
};
