var L = Object.defineProperty;
var j = (t, o, l) => o in t ? L(t, o, { enumerable: !0, configurable: !0, writable: !0, value: l }) : t[o] = l;
var h = (t, o, l) => j(t, typeof o != "symbol" ? o + "" : o, l);
import { inject as E, computed as b, defineComponent as P, openBlock as d, createElementBlock as y, Fragment as U, renderList as K, createBlock as R, resolveDynamicComponent as B, ref as u, shallowRef as Q, resolveComponent as S, resolveDirective as J, renderSlot as W, withDirectives as N, createVNode as C, withCtx as I, mergeProps as X, normalizeClass as Z, createCommentVNode as x, createElementVNode as ee, toDisplayString as D, createTextVNode as te } from "vue";
const ie = 1, re = 2e5;
class V extends Error {
  constructor(l, s, v, c) {
    super(v);
    h(this, "status");
    h(this, "code");
    h(this, "details");
    this.name = "ApiError", this.status = l, this.code = s, this.details = c;
  }
}
class ce extends V {
  constructor(l, s) {
    super(409, "conflict", l, { current: s });
    h(this, "current");
    this.name = "ConflictError", this.current = s;
  }
}
class ue extends V {
  constructor(o = "Network unavailable") {
    super(0, "offline", o), this.name = "OfflineError";
  }
}
const ne = "__SS_UI__";
function ve() {
  const t = E(ne);
  if (!t) throw new Error("useSecretSauce() requires a registered plugin component");
  return t;
}
function de(t) {
  const o = E("__SS_SORT_REGISTRY__", { getOptions: () => [] });
  return b(() => o.getOptions(t) || []);
}
const _e = /* @__PURE__ */ P({
  __name: "Slot",
  props: {
    name: {},
    context: {}
  },
  setup(t) {
    const o = t, l = E("__SS_SLOT_REGISTRY__", {
      getContributions: () => []
    }), s = b(() => [...l.getContributions(o.name) || []].sort((c, r) => (c.order ?? 50) - (r.order ?? 50)));
    return (v, c) => (d(!0), y(
      U,
      null,
      K(s.value, (r) => (d(), R(B(r.component), {
        key: r.id,
        context: o.context || {}
      }, null, 8, ["context"]))),
      128
      /* KEYED_FRAGMENT */
    ));
  }
}), oe = /* @__PURE__ */ P({
  __name: "IntentTrigger",
  props: {
    hub: {},
    context: {},
    label: {}
  },
  emits: ["resolve", "cancel"],
  setup(t, { emit: o }) {
    const l = t, s = o, v = E("__SS_INTENT_REGISTRY__", { getProviders: () => [] }), c = u(), r = u(null), i = Q(null), m = u(!1), f = u(""), a = b(() => v.getProviders(l.hub).filter((e) => !e.isAvailable || e.isAvailable(l.context)).slice().sort((e, n) => e.order - n.order));
    function g(e) {
      var n;
      return ((n = e.disabledReason) == null ? void 0 : n.call(e, l.context)) || "";
    }
    function k(e) {
      var n;
      return ((n = e.titleFor) == null ? void 0 : n.call(e, l.context)) || e.title;
    }
    function $(e) {
      var n;
      return ((n = e.iconFor) == null ? void 0 : n.call(e, l.context)) || e.icon;
    }
    const w = b(() => a.value.map((e) => {
      const n = $(e);
      return {
        label: k(e),
        icon: n ? `pi pi-${n}` : void 0,
        disabled: !!g(e),
        reason: g(e),
        command: () => A(e)
      };
    })), F = b(() => r.value || w.value);
    async function O(e) {
      var n;
      m.value || (f.value = "", a.value.length === 1 ? await A(a.value[0]) : (r.value = w.value, (n = c.value) == null || n.toggle(e)));
    }
    async function A(e) {
      var n;
      if (!(m.value || g(e))) {
        if (r.value = null, (n = c.value) == null || n.hide(), f.value = "", e.kind === "ui") {
          i.value = e;
          return;
        }
        m.value = !0;
        try {
          s("resolve", await e.execute(l.context));
        } catch (p) {
          f.value = (p == null ? void 0 : p.message) || "Action failed";
        } finally {
          m.value = !1;
        }
      }
    }
    function Y(e) {
      i.value = null, s("resolve", e);
    }
    function T() {
      i.value && (i.value = null, s("cancel"));
    }
    return (e, n) => {
      const p = S("Button"), G = S("Menu"), H = S("Message"), q = S("Dialog"), M = J("tooltip");
      return a.value.length ? (d(), y(
        U,
        { key: 0 },
        [
          W(e.$slots, "default", { open: O }, () => [
            N((d(), y("span", null, [
              C(p, {
                class: "ss-intent-trigger",
                label: t.label || k(a.value[0]),
                loading: m.value,
                disabled: m.value || a.value.length === 1 && !!g(a.value[0]),
                icon: a.value.length > 1 ? "pi pi-chevron-down" : a.value[0].icon ? `pi pi-${a.value[0].icon}` : void 0,
                iconPos: a.value.length > 1 ? "right" : "left",
                "aria-haspopup": a.value.length > 1 ? "menu" : void 0,
                onClick: O
              }, null, 8, ["label", "loading", "disabled", "icon", "iconPos", "aria-haspopup"])
            ])), [
              [M, a.value.length === 1 ? g(a.value[0]) : ""]
            ])
          ], !0),
          C(G, {
            ref_key: "menu",
            ref: c,
            model: F.value,
            popup: "",
            onHide: n[0] || (n[0] = (_) => r.value = null)
          }, {
            item: I(({ item: _, props: z }) => [
              N((d(), y(
                "a",
                X(z.action, { class: "ss-intent-item" }),
                [
                  _.icon ? (d(), y(
                    "span",
                    {
                      key: 0,
                      class: Z(_.icon),
                      "aria-hidden": "true"
                    },
                    null,
                    2
                    /* CLASS */
                  )) : x("v-if", !0),
                  ee(
                    "span",
                    null,
                    D(_.label),
                    1
                    /* TEXT */
                  )
                ],
                16
                /* FULL_PROPS */
              )), [
                [M, _.reason]
              ])
            ]),
            _: 1
            /* STABLE */
          }, 8, ["model"]),
          f.value ? (d(), R(H, {
            key: 0,
            severity: "error"
          }, {
            default: I(() => [
              te(
                D(f.value),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })) : x("v-if", !0),
          C(q, {
            visible: !!i.value,
            header: i.value ? k(i.value) : "",
            modal: "",
            style: { width: "min(52rem, 95vw)" },
            "onUpdate:visible": n[1] || (n[1] = (_) => {
              _ || T();
            }),
            onHide: T
          }, {
            default: I(() => [
              i.value ? (d(), R(B(i.value.component), {
                key: 0,
                context: t.context,
                onResolve: Y,
                onCancel: T
              }, null, 40, ["context"])) : x("v-if", !0)
            ]),
            _: 1
            /* STABLE */
          }, 8, ["visible", "header"])
        ],
        64
        /* STABLE_FRAGMENT */
      )) : x("v-if", !0);
    };
  }
}), le = (t, o) => {
  const l = t.__vccOpts || t;
  for (const [s, v] of o)
    l[s] = v;
  return l;
}, me = /* @__PURE__ */ le(oe, [["__scopeId", "data-v-c6f67741"]]);
function fe(t = "test-plugin") {
  const o = u({
    id: "m1",
    revision: 1,
    name: "Alice",
    avatar_color: null,
    serving_ratio: 1,
    dietary_restrictions: [],
    allergies: [],
    disliked_ingredients: [],
    favorite_cuisines: [],
    preferred_language: "en"
  }), l = u([o.value]), s = u({
    household_name: "Test House",
    meal_types: [{ id: "dinner", label: "Dinner" }],
    languages: { primary: "en" },
    units: "metric",
    event_retention_days: 60
  }), v = u(!0), c = {
    get: async () => ({}),
    post: async () => ({}),
    patch: async () => ({}),
    put: async () => ({}),
    delete: async () => {
    },
    upload: async () => ({})
  }, r = {
    pending: u(0),
    failed: u([]),
    enqueue: async () => "outbox-id-1",
    discard: async () => {
    },
    on: () => {
    }
  };
  return {
    pluginId: t,
    route: () => {
    },
    slot: () => {
    },
    intent: { hub: () => {
    }, provider: () => {
    } },
    settings: { section: () => {
    } },
    sort: { option: () => {
    } },
    on: () => {
    },
    api: c,
    url: (i) => i,
    store: { currentMember: o, members: l, household: s, online: v },
    outbox: r,
    i18n: { add: () => {
    } },
    t: (i) => i,
    theme: { register: () => {
    } },
    notify: () => {
    },
    confirm: async () => !1
  };
}
export {
  re as AI_REQUEST_TIMEOUT_MS,
  ie as API_VERSION,
  V as ApiError,
  ce as ConflictError,
  me as IntentTrigger,
  ue as OfflineError,
  ne as SECRET_SAUCE_UI_KEY,
  _e as Slot,
  fe as createFakeSecretSauceUI,
  ve as useSecretSauce,
  de as useSortOptions
};
