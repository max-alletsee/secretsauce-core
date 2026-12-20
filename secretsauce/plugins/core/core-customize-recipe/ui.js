import { defineComponent as Z, resolveComponent as V, openBlock as i, createBlock as q, withCtx as D, createElementVNode as a, createCommentVNode as x, ref as A, watch as pe, createElementBlock as s, Fragment as w, renderList as j, normalizeClass as W, toDisplayString as h, withDirectives as he, vModelText as ye, createVNode as S, createTextVNode as U, nextTick as ke, computed as E, unref as P, onMounted as _e } from "vue";
import { useSecretSauce as J, AI_REQUEST_TIMEOUT_MS as ze } from "@secretsauce/ui";
const be = /* @__PURE__ */ Z({
  __name: "CustomizeDetailButton",
  props: {
    context: {}
  },
  setup(e) {
    return (d, n) => {
      var r;
      const y = V("Button");
      return (r = e.context) != null && r.recipe ? (i(), q(y, {
        key: 0,
        label: e.context.customizeOpen ? "Close Customize" : "Customize Recipe",
        class: "btn-customize-recipe",
        outlined: !e.context.customizeOpen && !e.context.customizedRecipe,
        size: "small",
        onClick: n[0] || (n[0] = (u) => {
          var k, _;
          return (_ = (k = e.context).setCustomizeOpen) == null ? void 0 : _.call(k, !e.context.customizeOpen);
        })
      }, {
        icon: D(() => [...n[1] || (n[1] = [
          a(
            "svg",
            {
              width: "15",
              height: "15",
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              "stroke-width": "2",
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              class: "customize-icon",
              "aria-hidden": "true"
            },
            [
              a("path", { d: "m19 2 2 2-2 2-2-2Z" }),
              a("path", { d: "m5 17 2 2-2 2-2-2Z" }),
              a("path", { d: "m15 4 5 5L7 22l-5-5Z" })
            ],
            -1
            /* CACHED */
          )
        ])]),
        _: 1
        /* STABLE */
      }, 8, ["label", "outlined"])) : x("v-if", !0);
    };
  }
}), H = (e, d) => {
  const n = e.__vccOpts || e;
  for (const [y, r] of d)
    n[y] = r;
  return n;
}, xe = /* @__PURE__ */ H(be, [["__scopeId", "data-v-f1ad3225"]]), Ce = { class: "customize-chat-panel" }, Re = { class: "shorthand-picker" }, $e = { class: "action-grid" }, Ie = ["data-action-id", "disabled", "onClick"], Se = { key: 0 }, we = {
  key: 0,
  class: "chat-log",
  "aria-live": "polite"
}, Te = { class: "chat-role" }, Ae = { class: "chat-composer" }, Be = ["disabled"], Ve = {
  key: 3,
  class: "loading-state"
}, Oe = /* @__PURE__ */ Z({
  __name: "CustomizeChatPanel",
  props: {
    recipe: {},
    active: { type: Boolean }
  },
  emits: ["customized", "openSettings"],
  setup(e, { expose: d, emit: n }) {
    const y = e, r = n, u = J(), k = A([]), _ = A(""), $ = A(""), T = A(null), I = A([]), v = A(!1), o = A(""), f = A(!1);
    async function b() {
      o.value = "";
      try {
        k.value = await u.api.get("/api/x/core-customize-recipe/actions");
      } catch (m) {
        o.value = (m == null ? void 0 : m.message) || "Failed to load actions";
      }
    }
    pe(
      () => y.active,
      (m) => {
        m !== !1 && !k.value.length && b();
      },
      { immediate: !0 }
    );
    async function c(m) {
      var C;
      _.value = m.id, $.value = m.prompt || m.title || "", await ke(), (C = T.value) == null || C.focus();
    }
    async function t() {
      const m = $.value.trim();
      if (!m || v.value) return;
      v.value = !0, o.value = "", f.value = !1;
      const C = k.value.find((g) => g.id === _.value), O = C && (C.prompt === m || C.title === m) ? C.id : _.value || "custom", N = [...I.value];
      try {
        const g = {
          action_id: O,
          custom_prompt: m,
          messages: N,
          recipe: y.recipe
        }, R = await u.api.post("/api/x/core-customize-recipe/customize", g, { timeoutMs: ze });
        I.value.push({ role: "user", content: m }), R != null && R.adaptation_summary && I.value.push({ role: "assistant", content: R.adaptation_summary }), $.value = "", _.value = "", r("customized", R);
      } catch (g) {
        (g == null ? void 0 : g.code) === "unavailable" || (g == null ? void 0 : g.status) === 503 ? f.value = !0 : o.value = (g == null ? void 0 : g.message) || "Customization failed";
      } finally {
        v.value = !1;
      }
    }
    function l(m) {
      m.key === "Enter" && !m.shiftKey && (m.preventDefault(), t());
    }
    function z() {
      I.value = [], $.value = "", _.value = "", o.value = "", f.value = !1;
    }
    return d({ clearHistory: z, selectShorthand: c, sendPrompt: t }), (m, C) => {
      const O = V("Button"), N = V("Message"), g = V("ProgressSpinner");
      return i(), s("div", Ce, [
        a("div", Re, [
          C[2] || (C[2] = a(
            "label",
            { class: "shorthand-label" },
            "Quick Shorthands",
            -1
            /* CACHED */
          )),
          a("div", $e, [
            (i(!0), s(
              w,
              null,
              j(k.value, (R) => (i(), s("button", {
                key: R.id,
                type: "button",
                class: W(["action-chip", { active: _.value === R.id }]),
                "data-action-id": R.id,
                disabled: v.value,
                onClick: (B) => c(R)
              }, [
                a(
                  "strong",
                  null,
                  h(R.title),
                  1
                  /* TEXT */
                ),
                R.description ? (i(), s(
                  "small",
                  Se,
                  h(R.description),
                  1
                  /* TEXT */
                )) : x("v-if", !0)
              ], 10, Ie))),
              128
              /* KEYED_FRAGMENT */
            ))
          ])
        ]),
        I.value.length ? (i(), s("div", we, [
          (i(!0), s(
            w,
            null,
            j(I.value, (R, B) => (i(), s(
              "div",
              {
                key: B,
                class: W(["chat-bubble", `chat-bubble-${R.role}`])
              },
              [
                a(
                  "span",
                  Te,
                  h(R.role === "user" ? "You" : "Chef AI"),
                  1
                  /* TEXT */
                ),
                a(
                  "p",
                  null,
                  h(R.content),
                  1
                  /* TEXT */
                )
              ],
              2
              /* CLASS */
            ))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : x("v-if", !0),
        a("div", Ae, [
          he(a("textarea", {
            ref_key: "chatInputEl",
            ref: T,
            "onUpdate:modelValue": C[0] || (C[0] = (R) => $.value = R),
            class: "chat-input",
            rows: "2",
            placeholder: "Describe how to customize this recipe, or click a shorthand above…",
            disabled: v.value,
            onKeydown: l
          }, null, 40, Be), [
            [ye, $.value]
          ]),
          S(O, {
            label: "Customize",
            icon: "pi pi-send",
            class: "btn-send-customize",
            loading: v.value,
            disabled: v.value || !$.value.trim(),
            onClick: t
          }, null, 8, ["loading", "disabled"])
        ]),
        f.value ? (i(), q(N, {
          key: 1,
          severity: "warn"
        }, {
          default: D(() => [
            C[3] || (C[3] = U(
              " AI isn’t set up yet. ",
              -1
              /* CACHED */
            )),
            S(O, {
              label: "Open AI settings",
              severity: "secondary",
              size: "small",
              onClick: C[1] || (C[1] = (R) => r("openSettings"))
            })
          ]),
          _: 1
          /* STABLE */
        })) : o.value ? (i(), q(N, {
          key: 2,
          severity: "error"
        }, {
          default: D(() => [
            U(
              h(o.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : x("v-if", !0),
        v.value ? (i(), s("div", Ve, [
          S(g, { style: { width: "2rem", height: "2rem" } }),
          C[4] || (C[4] = a(
            "p",
            null,
            "Customizing recipe…",
            -1
            /* CACHED */
          ))
        ])) : x("v-if", !0)
      ]);
    };
  }
}), ve = /* @__PURE__ */ H(Oe, [["__scopeId", "data-v-a2fc794a"]]);
function K(e) {
  return (e || "").toLowerCase().trim().replace(/[^a-z0-9]/g, "");
}
function G(e, d = 1) {
  if (!e) return "";
  const n = [];
  if (e.quantity != null && e.quantity !== "") {
    const y = Number(e.quantity) * d, r = Number.isInteger(y) ? String(y) : Number(y.toFixed(1)).toString();
    if (e.quantity_max != null && e.quantity_max !== "") {
      const u = Number(e.quantity_max) * d, k = Number.isInteger(u) ? String(u) : Number(u.toFixed(1)).toString();
      n.push(`${r}-${k}`);
    } else
      n.push(r);
  }
  return e.unit && n.push(String(e.unit).trim()), n.join(" ");
}
function Y(e, d = 1) {
  if (!e) return "";
  const n = G(e, d), y = (e.name || "").trim(), r = [n, y].filter(Boolean).join(" "), u = (e.notes || "").trim();
  return u ? `${r} (${u})` : r;
}
function X(e, d) {
  const n = (e ?? "").trim(), y = (d ?? "").trim();
  if (n === y)
    return y ? [{ type: "same", text: y }] : [];
  if (!n)
    return [{ type: "added", text: y }];
  if (!y)
    return [{ type: "removed", text: n }];
  const r = n.split(/\s+/), u = y.split(/\s+/), k = r.length, _ = u.length, $ = Array.from({ length: k + 1 }, () => Array(_ + 1).fill(0));
  for (let f = k - 1; f >= 0; f--)
    for (let b = _ - 1; b >= 0; b--)
      r[f] === u[b] ? $[f][b] = 1 + $[f + 1][b + 1] : $[f][b] = Math.max($[f + 1][b], $[f][b + 1]);
  const T = [];
  let I = 0, v = 0;
  for (; I < k && v < _; )
    r[I] === u[v] ? (T.push({ type: "same", word: r[I] }), I++, v++) : $[I + 1][v] >= $[I][v + 1] ? (T.push({ type: "removed", word: r[I] }), I++) : (T.push({ type: "added", word: u[v] }), v++);
  for (; I < k; )
    T.push({ type: "removed", word: r[I++] });
  for (; v < _; )
    T.push({ type: "added", word: u[v++] });
  const o = [];
  for (const f of T) {
    const b = o[o.length - 1];
    b && b.type === f.type ? b.text += ` ${f.word}` : o.push({ type: f.type, text: f.word });
  }
  return o;
}
function Me(e = [], d = []) {
  var f, b, c;
  const n = /* @__PURE__ */ new Set(), y = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Map();
  let u = -1;
  for (let t = 0; t < d.length; t++) {
    const l = K((f = d[t]) == null ? void 0 : f.name);
    if (!l) continue;
    let z = -1;
    for (let m = u + 1; m < e.length; m++)
      if (!n.has(m) && K((b = e[m]) == null ? void 0 : b.name) === l) {
        z = m;
        break;
      }
    if (z === -1) {
      for (let m = 0; m < e.length; m++)
        if (!n.has(m) && K((c = e[m]) == null ? void 0 : c.name) === l) {
          z = m;
          break;
        }
    }
    z !== -1 && (n.add(z), y.add(t), r.set(t, z), z > u && (u = z));
  }
  const k = [];
  let _ = -1;
  for (let t = 0; t < d.length; t++) {
    const l = r.get(t);
    l !== void 0 && l > _ && (k.push({ oIdx: l, cIdx: t }), _ = l);
  }
  const $ = [];
  function T(t, l) {
    const z = Number((t == null ? void 0 : t.quantity) ?? 0) !== Number((l == null ? void 0 : l.quantity) ?? 0) || Number((t == null ? void 0 : t.quantity_max) ?? 0) !== Number((l == null ? void 0 : l.quantity_max) ?? 0) || ((t == null ? void 0 : t.unit) || "") !== ((l == null ? void 0 : l.unit) || ""), m = ((t == null ? void 0 : t.notes) || "").trim() !== ((l == null ? void 0 : l.notes) || "").trim();
    return z || m ? {
      kind: "modified",
      original: t,
      customized: l,
      qtyUnitChanged: z,
      notesChanged: m
    } : {
      kind: "unchanged",
      original: t,
      customized: l
    };
  }
  e.length - k.length, d.length - k.length;
  function I(t, l, z, m) {
    const C = [];
    for (let g = t; g < l; g++) C.push(g);
    const O = [];
    for (let g = z; g < m; g++) O.push(g);
    const N = Math.min(C.length, O.length);
    for (let g = 0; g < N; g++) {
      const R = e[C[g]], B = d[O[g]];
      K(R == null ? void 0 : R.name) === K(B == null ? void 0 : B.name) ? $.push(T(R, B)) : $.push({
        kind: "substituted",
        original: R,
        customized: B
      });
    }
    for (let g = N; g < C.length; g++)
      $.push({
        kind: "removed",
        original: e[C[g]]
      });
    for (let g = N; g < O.length; g++)
      $.push({
        kind: "added",
        customized: d[O[g]]
      });
  }
  let v = 0, o = 0;
  for (const t of k)
    I(v, t.oIdx, o, t.cIdx), $.push(T(e[t.oIdx], d[t.cIdx])), v = t.oIdx + 1, o = t.cIdx + 1;
  return I(v, e.length, o, d.length), $;
}
const Ne = { class: "customized-recipe-preview" }, Ue = {
  key: 0,
  class: "adaptation-summary"
}, Pe = { class: "preview-header" }, De = { class: "preview-title" }, qe = {
  key: 0,
  class: "diff-removed"
}, Ee = {
  key: 1,
  class: "diff-added"
}, Fe = { key: 2 }, je = {
  key: 0,
  class: "preview-description"
}, Ze = {
  key: 0,
  class: "diff-removed"
}, He = {
  key: 1,
  class: "diff-added"
}, Ge = { key: 2 }, Qe = { class: "meta-badges" }, Ke = { class: "meta-badge" }, We = { class: "diff-removed" }, Ye = { class: "diff-added" }, Je = { key: 1 }, Xe = {
  key: 0,
  class: "meta-badge"
}, Le = {
  key: 0,
  class: "diff-removed"
}, et = {
  key: 1,
  class: "diff-added"
}, tt = { key: 1 }, it = {
  key: 1,
  class: "meta-badge"
}, nt = {
  key: 0,
  class: "diff-removed"
}, st = {
  key: 1,
  class: "diff-added"
}, ot = { key: 1 }, at = { class: "content-grid" }, lt = { class: "ingredients-section" }, ct = { class: "ingredient-checklist" }, ut = ["for"], dt = {
  key: 0,
  class: "notes"
}, rt = {
  key: 0,
  class: "diff-removed"
}, mt = {
  key: 1,
  class: "diff-added"
}, pt = { key: 1 }, vt = {
  key: 0,
  class: "diff-removed"
}, ft = {
  key: 1,
  class: "diff-added"
}, gt = {
  key: 3,
  class: "notes"
}, ht = { class: "diff-removed" }, yt = { class: "diff-added" }, kt = {
  key: 3,
  class: "diff-removed"
}, _t = {
  key: 4,
  class: "diff-added"
}, zt = { class: "steps-section" }, bt = { class: "steps-list" }, xt = {
  key: 0,
  class: "diff-removed"
}, Ct = {
  key: 1,
  class: "diff-added"
}, Rt = { key: 2 }, $t = {
  key: 0,
  class: "step-timers"
}, It = {
  key: 0,
  class: "diff-removed"
}, St = {
  key: 1,
  class: "diff-added"
}, wt = /* @__PURE__ */ Z({
  __name: "CustomizedRecipePreview",
  props: {
    originalRecipe: {},
    customizedRecipe: {},
    currentServings: {},
    interactiveCheckboxes: { type: Boolean },
    checkedIngredients: {}
  },
  emits: ["update:checkedIngredients"],
  setup(e, { emit: d }) {
    const n = e, y = d, r = E(() => {
      var v;
      return n.currentServings ? n.currentServings / (((v = n.originalRecipe) == null ? void 0 : v.servings) || 1) : 1;
    }), u = E(() => {
      var v;
      return n.currentServings ? n.currentServings / (((v = n.customizedRecipe) == null ? void 0 : v.servings) || 1) : 1;
    }), k = E(
      () => {
        var v, o;
        return X(((v = n.originalRecipe) == null ? void 0 : v.title) || "", ((o = n.customizedRecipe) == null ? void 0 : o.title) || "");
      }
    ), _ = E(
      () => {
        var v, o;
        return X(((v = n.originalRecipe) == null ? void 0 : v.description) || "", ((o = n.customizedRecipe) == null ? void 0 : o.description) || "");
      }
    ), $ = E(
      () => {
        var v, o;
        return Me(
          ((v = n.originalRecipe) == null ? void 0 : v.ingredients) || [],
          ((o = n.customizedRecipe) == null ? void 0 : o.ingredients) || []
        );
      }
    ), T = E(() => {
      var c, t;
      const v = ((c = n.originalRecipe) == null ? void 0 : c.steps) || [], o = ((t = n.customizedRecipe) == null ? void 0 : t.steps) || [], f = Math.max(v.length, o.length), b = [];
      for (let l = 0; l < f; l++) {
        const z = v[l], m = o[l];
        z && m ? b.push({
          kind: "normal",
          segments: X(z.instruction || "", m.instruction || ""),
          origTimer: z.timer_minutes ?? null,
          custTimer: m.timer_minutes ?? null
        }) : z && !m ? b.push({
          kind: "removed",
          segments: [{ type: "removed", text: z.instruction || "" }],
          origTimer: z.timer_minutes ?? null,
          custTimer: null
        }) : !z && m && b.push({
          kind: "added",
          segments: [{ type: "added", text: m.instruction || "" }],
          origTimer: null,
          custTimer: m.timer_minutes ?? null
        });
      }
      return b;
    });
    function I(v, o) {
      const f = { ...n.checkedIngredients || {}, [v]: o };
      y("update:checkedIngredients", f);
    }
    return (v, o) => {
      var c, t, l, z, m, C, O, N, g, R, B, L, ee, te, ie, ne, se, oe, ae;
      const f = V("Checkbox"), b = V("Tag");
      return i(), s("div", Ne, [
        (c = e.customizedRecipe) != null && c.adaptation_summary ? (i(), s("div", Ue, [
          o[1] || (o[1] = a(
            "i",
            {
              class: "pi pi-sparkles",
              "aria-hidden": "true"
            },
            null,
            -1
            /* CACHED */
          )),
          a("div", null, [
            o[0] || (o[0] = a(
              "strong",
              null,
              "Customization Summary:",
              -1
              /* CACHED */
            )),
            a(
              "p",
              null,
              h(e.customizedRecipe.adaptation_summary),
              1
              /* TEXT */
            )
          ])
        ])) : x("v-if", !0),
        a("div", Pe, [
          a("h2", De, [
            (i(!0), s(
              w,
              null,
              j(k.value, (p, M) => (i(), s(
                w,
                { key: M },
                [
                  p.type === "removed" ? (i(), s(
                    "s",
                    qe,
                    h(p.text),
                    1
                    /* TEXT */
                  )) : p.type === "added" ? (i(), s(
                    "span",
                    Ee,
                    h(p.text),
                    1
                    /* TEXT */
                  )) : (i(), s(
                    "span",
                    Fe,
                    h(p.text),
                    1
                    /* TEXT */
                  )),
                  M < k.value.length - 1 ? (i(), s(
                    w,
                    { key: 3 },
                    [
                      U(h(" "))
                    ],
                    64
                    /* STABLE_FRAGMENT */
                  )) : x("v-if", !0)
                ],
                64
                /* STABLE_FRAGMENT */
              ))),
              128
              /* KEYED_FRAGMENT */
            ))
          ]),
          _.value.length ? (i(), s("p", je, [
            (i(!0), s(
              w,
              null,
              j(_.value, (p, M) => (i(), s(
                w,
                { key: M },
                [
                  p.type === "removed" ? (i(), s(
                    "s",
                    Ze,
                    h(p.text),
                    1
                    /* TEXT */
                  )) : p.type === "added" ? (i(), s(
                    "span",
                    He,
                    h(p.text),
                    1
                    /* TEXT */
                  )) : (i(), s(
                    "span",
                    Ge,
                    h(p.text),
                    1
                    /* TEXT */
                  )),
                  M < _.value.length - 1 ? (i(), s(
                    w,
                    { key: 3 },
                    [
                      U(h(" "))
                    ],
                    64
                    /* STABLE_FRAGMENT */
                  )) : x("v-if", !0)
                ],
                64
                /* STABLE_FRAGMENT */
              ))),
              128
              /* KEYED_FRAGMENT */
            ))
          ])) : x("v-if", !0),
          a("div", Qe, [
            a("span", Ke, [
              o[2] || (o[2] = a(
                "strong",
                null,
                "Servings:",
                -1
                /* CACHED */
              )),
              ((t = e.originalRecipe) == null ? void 0 : t.servings) != null && ((l = e.customizedRecipe) == null ? void 0 : l.servings) != null && e.originalRecipe.servings !== e.customizedRecipe.servings ? (i(), s(
                w,
                { key: 0 },
                [
                  a(
                    "s",
                    We,
                    h(e.originalRecipe.servings),
                    1
                    /* TEXT */
                  ),
                  a(
                    "span",
                    Ye,
                    h(e.customizedRecipe.servings),
                    1
                    /* TEXT */
                  )
                ],
                64
                /* STABLE_FRAGMENT */
              )) : (i(), s(
                "span",
                Je,
                h(((z = e.customizedRecipe) == null ? void 0 : z.servings) ?? ((m = e.originalRecipe) == null ? void 0 : m.servings) ?? 2),
                1
                /* TEXT */
              ))
            ]),
            ((C = e.originalRecipe) == null ? void 0 : C.prep_time_minutes) != null || ((O = e.customizedRecipe) == null ? void 0 : O.prep_time_minutes) != null ? (i(), s("span", Xe, [
              o[3] || (o[3] = a(
                "strong",
                null,
                "Prep:",
                -1
                /* CACHED */
              )),
              ((N = e.originalRecipe) == null ? void 0 : N.prep_time_minutes) !== ((g = e.customizedRecipe) == null ? void 0 : g.prep_time_minutes) ? (i(), s(
                w,
                { key: 0 },
                [
                  ((R = e.originalRecipe) == null ? void 0 : R.prep_time_minutes) != null ? (i(), s(
                    "s",
                    Le,
                    h(e.originalRecipe.prep_time_minutes) + " min",
                    1
                    /* TEXT */
                  )) : x("v-if", !0),
                  ((B = e.customizedRecipe) == null ? void 0 : B.prep_time_minutes) != null ? (i(), s(
                    "span",
                    et,
                    h(e.customizedRecipe.prep_time_minutes) + " min",
                    1
                    /* TEXT */
                  )) : x("v-if", !0)
                ],
                64
                /* STABLE_FRAGMENT */
              )) : (i(), s(
                "span",
                tt,
                h((L = e.customizedRecipe) == null ? void 0 : L.prep_time_minutes) + " min",
                1
                /* TEXT */
              ))
            ])) : x("v-if", !0),
            ((ee = e.originalRecipe) == null ? void 0 : ee.cook_time_minutes) != null || ((te = e.customizedRecipe) == null ? void 0 : te.cook_time_minutes) != null ? (i(), s("span", it, [
              o[4] || (o[4] = a(
                "strong",
                null,
                "Cook:",
                -1
                /* CACHED */
              )),
              ((ie = e.originalRecipe) == null ? void 0 : ie.cook_time_minutes) !== ((ne = e.customizedRecipe) == null ? void 0 : ne.cook_time_minutes) ? (i(), s(
                w,
                { key: 0 },
                [
                  ((se = e.originalRecipe) == null ? void 0 : se.cook_time_minutes) != null ? (i(), s(
                    "s",
                    nt,
                    h(e.originalRecipe.cook_time_minutes) + " min",
                    1
                    /* TEXT */
                  )) : x("v-if", !0),
                  ((oe = e.customizedRecipe) == null ? void 0 : oe.cook_time_minutes) != null ? (i(), s(
                    "span",
                    st,
                    h(e.customizedRecipe.cook_time_minutes) + " min",
                    1
                    /* TEXT */
                  )) : x("v-if", !0)
                ],
                64
                /* STABLE_FRAGMENT */
              )) : (i(), s(
                "span",
                ot,
                h((ae = e.customizedRecipe) == null ? void 0 : ae.cook_time_minutes) + " min",
                1
                /* TEXT */
              ))
            ])) : x("v-if", !0)
          ])
        ]),
        a("div", at, [
          a("section", lt, [
            o[6] || (o[6] = a(
              "h3",
              null,
              "Ingredients",
              -1
              /* CACHED */
            )),
            a("ul", ct, [
              (i(!0), s(
                w,
                null,
                j($.value, (p, M) => {
                  var F, Q, le, ce, ue, de, re, me;
                  return i(), s(
                    "li",
                    {
                      key: M,
                      class: W(["ingredient-item", `ingredient-row-${p.kind}`])
                    },
                    [
                      e.interactiveCheckboxes ? (i(), q(f, {
                        key: 0,
                        inputId: `cust-ingredient-${M}`,
                        modelValue: !!((F = e.checkedIngredients) != null && F[M]),
                        disabled: p.kind === "removed",
                        binary: "",
                        "onUpdate:modelValue": (ge) => I(M, ge)
                      }, null, 8, ["inputId", "modelValue", "disabled", "onUpdate:modelValue"])) : x("v-if", !0),
                      a("label", {
                        for: e.interactiveCheckboxes ? `cust-ingredient-${M}` : void 0,
                        class: W({ struck: e.interactiveCheckboxes && ((Q = e.checkedIngredients) == null ? void 0 : Q[M]) })
                      }, [
                        p.kind === "unchanged" ? (i(), s(
                          w,
                          { key: 0 },
                          [
                            a(
                              "strong",
                              null,
                              h(P(G)(p.customized, u.value)),
                              1
                              /* TEXT */
                            ),
                            U(
                              " " + h((le = p.customized) == null ? void 0 : le.name) + " ",
                              1
                              /* TEXT */
                            ),
                            (ce = p.customized) != null && ce.notes ? (i(), s(
                              "span",
                              dt,
                              " (" + h(p.customized.notes) + ")",
                              1
                              /* TEXT */
                            )) : x("v-if", !0)
                          ],
                          64
                          /* STABLE_FRAGMENT */
                        )) : p.kind === "modified" ? (i(), s(
                          w,
                          { key: 1 },
                          [
                            p.qtyUnitChanged ? (i(), s(
                              w,
                              { key: 0 },
                              [
                                P(G)(p.original, r.value) ? (i(), s(
                                  "s",
                                  rt,
                                  h(P(G)(p.original, r.value)),
                                  1
                                  /* TEXT */
                                )) : x("v-if", !0),
                                P(G)(p.customized, u.value) ? (i(), s(
                                  "span",
                                  mt,
                                  h(P(G)(p.customized, u.value)),
                                  1
                                  /* TEXT */
                                )) : x("v-if", !0)
                              ],
                              64
                              /* STABLE_FRAGMENT */
                            )) : (i(), s(
                              "strong",
                              pt,
                              h(P(G)(p.customized, u.value)),
                              1
                              /* TEXT */
                            )),
                            U(
                              " " + h(" ") + h((ue = p.customized) == null ? void 0 : ue.name) + " ",
                              1
                              /* TEXT */
                            ),
                            p.notesChanged ? (i(), s(
                              w,
                              { key: 2 },
                              [
                                (de = p.original) != null && de.notes ? (i(), s(
                                  "s",
                                  vt,
                                  " (" + h(p.original.notes) + ")",
                                  1
                                  /* TEXT */
                                )) : x("v-if", !0),
                                (re = p.customized) != null && re.notes ? (i(), s(
                                  "span",
                                  ft,
                                  " (" + h(p.customized.notes) + ")",
                                  1
                                  /* TEXT */
                                )) : x("v-if", !0)
                              ],
                              64
                              /* STABLE_FRAGMENT */
                            )) : (me = p.customized) != null && me.notes ? (i(), s(
                              "span",
                              gt,
                              " (" + h(p.customized.notes) + ")",
                              1
                              /* TEXT */
                            )) : x("v-if", !0)
                          ],
                          64
                          /* STABLE_FRAGMENT */
                        )) : p.kind === "substituted" ? (i(), s(
                          w,
                          { key: 2 },
                          [
                            a(
                              "s",
                              ht,
                              h(P(Y)(p.original, r.value)),
                              1
                              /* TEXT */
                            ),
                            o[5] || (o[5] = U(
                              " " + h(" ") + " ",
                              -1
                              /* CACHED */
                            )),
                            a(
                              "span",
                              yt,
                              h(P(Y)(p.customized, u.value)),
                              1
                              /* TEXT */
                            )
                          ],
                          64
                          /* STABLE_FRAGMENT */
                        )) : p.kind === "removed" ? (i(), s(
                          "s",
                          kt,
                          h(P(Y)(p.original, r.value)),
                          1
                          /* TEXT */
                        )) : p.kind === "added" ? (i(), s(
                          "span",
                          _t,
                          h(P(Y)(p.customized, u.value)),
                          1
                          /* TEXT */
                        )) : x("v-if", !0)
                      ], 10, ut)
                    ],
                    2
                    /* CLASS */
                  );
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          a("section", zt, [
            o[7] || (o[7] = a(
              "h3",
              null,
              "Instructions",
              -1
              /* CACHED */
            )),
            a("ol", bt, [
              (i(!0), s(
                w,
                null,
                j(T.value, (p, M) => (i(), s(
                  "li",
                  {
                    key: M,
                    class: W(`step-row-${p.kind}`)
                  },
                  [
                    a("p", null, [
                      (i(!0), s(
                        w,
                        null,
                        j(p.segments, (F, Q) => (i(), s(
                          w,
                          { key: Q },
                          [
                            F.type === "removed" ? (i(), s(
                              "s",
                              xt,
                              h(F.text),
                              1
                              /* TEXT */
                            )) : F.type === "added" ? (i(), s(
                              "span",
                              Ct,
                              h(F.text),
                              1
                              /* TEXT */
                            )) : (i(), s(
                              "span",
                              Rt,
                              h(F.text),
                              1
                              /* TEXT */
                            )),
                            Q < p.segments.length - 1 ? (i(), s(
                              w,
                              { key: 3 },
                              [
                                U(h(" "))
                              ],
                              64
                              /* STABLE_FRAGMENT */
                            )) : x("v-if", !0)
                          ],
                          64
                          /* STABLE_FRAGMENT */
                        ))),
                        128
                        /* KEYED_FRAGMENT */
                      ))
                    ]),
                    p.origTimer != null || p.custTimer != null ? (i(), s("div", $t, [
                      p.origTimer !== p.custTimer ? (i(), s(
                        w,
                        { key: 0 },
                        [
                          p.origTimer != null ? (i(), s(
                            "s",
                            It,
                            h(p.origTimer) + " min",
                            1
                            /* TEXT */
                          )) : x("v-if", !0),
                          p.custTimer != null ? (i(), s(
                            "span",
                            St,
                            h(p.custTimer) + " min",
                            1
                            /* TEXT */
                          )) : x("v-if", !0)
                        ],
                        64
                        /* STABLE_FRAGMENT */
                      )) : p.custTimer ? (i(), q(b, {
                        key: 1,
                        value: `${p.custTimer} min`,
                        icon: "pi pi-clock",
                        severity: "info"
                      }, null, 8, ["value"])) : x("v-if", !0)
                    ])) : x("v-if", !0)
                  ],
                  2
                  /* CLASS */
                ))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ])
        ])
      ]);
    };
  }
}), fe = /* @__PURE__ */ H(wt, [["__scopeId", "data-v-8720e8a6"]]), Tt = {
  key: 0,
  class: "customize-detail-panel"
}, At = {
  key: 0,
  class: "chat-drawer-card"
}, Bt = { class: "chat-drawer-header" }, Vt = { class: "customized-version-bar" }, Ot = { class: "version-actions" }, Mt = /* @__PURE__ */ Z({
  __name: "CustomizeDetailPanel",
  props: {
    context: {}
  },
  setup(e) {
    const d = e, n = J(), y = A(!1), r = A(""), u = A(null), k = E(() => {
      var o, f;
      return ((o = d.context) == null ? void 0 : o.customizedRecipe) || ((f = d.context) == null ? void 0 : f.recipe);
    });
    function _(o) {
      r.value = "", d.context.applyCustomization(o);
    }
    function $() {
      var o;
      r.value = "", (o = u.value) == null || o.clearHistory(), d.context.resetCustomization();
    }
    function T() {
      var o;
      d.context.setCustomizeOpen(!1), (o = n.navigate) == null || o.call(n, "/settings?section=core-ai-provider");
    }
    async function I() {
      var o, f, b, c;
      if (!(!((o = d.context) != null && o.customizedRecipe) || !((b = (f = d.context) == null ? void 0 : f.recipe) != null && b.id) || y.value)) {
        y.value = !0, r.value = "";
        try {
          const t = await n.api.post("/api/x/core-customize-recipe/save", {
            recipe_id: d.context.recipe.id,
            revision: d.context.recipe.revision,
            recipe: {
              ...d.context.customizedRecipe,
              language: d.context.recipe.language || "en"
            }
          });
          n.notify({ level: "success", message: "Recipe updated with customization" }), (c = u.value) == null || c.clearHistory(), d.context.onRecipeUpdated(t);
        } catch (t) {
          r.value = (t == null ? void 0 : t.message) || "Failed to update recipe";
        } finally {
          y.value = !1;
        }
      }
    }
    async function v() {
      var o, f, b, c;
      if (!(!((o = d.context) != null && o.customizedRecipe) || y.value)) {
        y.value = !0, r.value = "";
        try {
          const t = await n.api.post("/api/x/core-customize-recipe/save", {
            recipe: {
              ...d.context.customizedRecipe,
              language: ((f = d.context.recipe) == null ? void 0 : f.language) || "en"
            }
          });
          n.notify({ level: "success", message: "Saved as new recipe variation" }), (b = u.value) == null || b.clearHistory(), d.context.resetCustomization(), d.context.setCustomizeOpen(!1), (c = n.navigate) == null || c.call(n, `/recipes/${t.id}`);
        } catch (t) {
          r.value = (t == null ? void 0 : t.message) || "Failed to save new recipe";
        } finally {
          y.value = !1;
        }
      }
    }
    return (o, f) => {
      var t, l;
      const b = V("Button"), c = V("Message");
      return (t = e.context) != null && t.customizeOpen || (l = e.context) != null && l.customizedRecipe ? (i(), s("div", Tt, [
        e.context.customizeOpen ? (i(), s("div", At, [
          a("div", Bt, [
            f[2] || (f[2] = a(
              "span",
              null,
              "Customize Recipe",
              -1
              /* CACHED */
            )),
            S(b, {
              icon: "pi pi-times",
              text: "",
              rounded: "",
              size: "small",
              "aria-label": "Close customize panel",
              onClick: f[0] || (f[0] = (z) => e.context.setCustomizeOpen(!1))
            })
          ]),
          S(ve, {
            ref_key: "chatRef",
            ref: u,
            recipe: k.value,
            active: e.context.customizeOpen,
            onCustomized: _,
            onOpenSettings: T
          }, null, 8, ["recipe", "active"])
        ])) : x("v-if", !0),
        r.value ? (i(), q(c, {
          key: 1,
          severity: "error"
        }, {
          default: D(() => [
            U(
              h(r.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : x("v-if", !0),
        e.context.customizedRecipe ? (i(), s(
          w,
          { key: 2 },
          [
            a("div", Vt, [
              f[3] || (f[3] = a(
                "span",
                { class: "version-badge" },
                "Viewing customized version (changes highlighted)",
                -1
                /* CACHED */
              )),
              a("div", Ot, [
                S(b, {
                  label: "Reset to Original",
                  icon: "pi pi-undo",
                  severity: "secondary",
                  size: "small",
                  outlined: "",
                  class: "btn-reset-customization",
                  disabled: y.value,
                  onClick: $
                }, null, 8, ["disabled"]),
                S(b, {
                  label: "Save as New Recipe",
                  icon: "pi pi-copy",
                  size: "small",
                  outlined: "",
                  class: "btn-save-fork",
                  loading: y.value,
                  onClick: v
                }, null, 8, ["loading"]),
                S(b, {
                  label: "Update Recipe",
                  icon: "pi pi-check",
                  size: "small",
                  class: "btn-update-recipe",
                  loading: y.value,
                  onClick: I
                }, null, 8, ["loading"])
              ])
            ]),
            S(fe, {
              originalRecipe: e.context.recipe,
              customizedRecipe: e.context.customizedRecipe,
              currentServings: e.context.currentServings,
              interactiveCheckboxes: !0,
              checkedIngredients: e.context.checkedIngredients,
              "onUpdate:checkedIngredients": f[1] || (f[1] = (z) => {
                var m, C;
                return (C = (m = e.context).setCheckedIngredients) == null ? void 0 : C.call(m, z);
              })
            }, null, 8, ["originalRecipe", "customizedRecipe", "currentServings", "checkedIngredients"])
          ],
          64
          /* STABLE_FRAGMENT */
        )) : x("v-if", !0)
      ])) : x("v-if", !0);
    };
  }
}), Nt = /* @__PURE__ */ H(Mt, [["__scopeId", "data-v-1a933520"]]), Ut = { class: "dialog-content" }, Pt = { class: "dialog-actions" }, Dt = {
  key: 0,
  class: "commit-actions"
}, qt = /* @__PURE__ */ Z({
  inheritAttrs: !1,
  __name: "CustomizeRecipeDialog",
  props: {
    visible: { type: Boolean },
    context: {}
  },
  emits: ["update:visible", "resolved"],
  setup(e, { emit: d }) {
    const n = e, y = d, r = J(), u = A(null), k = A(!1), _ = A(""), $ = A(null), T = E(() => {
      var c;
      return u.value || ((c = n.context) == null ? void 0 : c.recipe);
    });
    pe(
      () => n.visible,
      (c) => {
        var t;
        c && (_.value = "", u.value = null, (t = $.value) == null || t.clearHistory());
      }
    );
    function I(c) {
      u.value = c;
    }
    function v() {
      var c;
      o(), (c = r.navigate) == null || c.call(r, "/settings?section=core-ai-provider");
    }
    function o() {
      y("update:visible", !1);
    }
    function f() {
      u.value && (n.context.applyAdaptation(u.value), r.notify({ level: "success", message: "Recipe customized" }), y("resolved", u.value), o());
    }
    async function b() {
      var c, t;
      if (!(!u.value || k.value)) {
        k.value = !0, _.value = "";
        try {
          const l = await r.api.post("/api/x/core-customize-recipe/save", {
            recipe: {
              ...u.value,
              language: ((c = n.context.recipe) == null ? void 0 : c.language) || "en"
            }
          });
          r.notify({ level: "success", message: "Saved as new recipe variation" }), y("resolved", l), o(), (t = r.navigate) == null || t.call(r, `/recipes/${l.id}`);
        } catch (l) {
          _.value = (l == null ? void 0 : l.message) || "Failed to save new recipe";
        } finally {
          k.value = !1;
        }
      }
    }
    return (c, t) => {
      const l = V("Message"), z = V("Button"), m = V("Dialog");
      return i(), q(m, {
        visible: n.visible,
        modal: "",
        "append-to": "self",
        class: "customize-recipe-dialog",
        style: { width: "min(56rem, 95vw)" },
        "onUpdate:visible": t[0] || (t[0] = (C) => y("update:visible", C))
      }, {
        header: D(() => [...t[1] || (t[1] = [
          a(
            "div",
            { class: "dialog-header" },
            [
              a("svg", {
                width: "18",
                height: "18",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "2",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                class: "wand-icon",
                "aria-hidden": "true"
              }, [
                a("path", { d: "m19 2 2 2-2 2-2-2Z" }),
                a("path", { d: "m5 17 2 2-2 2-2-2Z" }),
                a("path", { d: "m15 4 5 5L7 22l-5-5Z" })
              ]),
              a("span", null, "Customize Recipe")
            ],
            -1
            /* CACHED */
          )
        ])]),
        footer: D(() => [
          a("div", Pt, [
            S(z, {
              label: "Cancel",
              severity: "secondary",
              disabled: k.value,
              onClick: o
            }, null, 8, ["disabled"]),
            u.value ? (i(), s("div", Dt, [
              S(z, {
                label: "Save as New Recipe",
                icon: "pi pi-copy",
                class: "btn-save-fork",
                outlined: "",
                loading: k.value,
                onClick: b
              }, null, 8, ["loading"]),
              S(z, {
                label: "Apply to Editor",
                icon: "pi pi-check",
                class: "btn-apply-editor",
                loading: k.value,
                onClick: f
              }, null, 8, ["loading"])
            ])) : x("v-if", !0)
          ])
        ]),
        default: D(() => [
          a("div", Ut, [
            S(ve, {
              ref_key: "chatRef",
              ref: $,
              recipe: T.value,
              active: n.visible,
              onCustomized: I,
              onOpenSettings: v
            }, null, 8, ["recipe", "active"]),
            _.value ? (i(), q(l, {
              key: 0,
              severity: "error"
            }, {
              default: D(() => [
                U(
                  h(_.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : x("v-if", !0),
            u.value ? (i(), q(fe, {
              key: 1,
              originalRecipe: n.context.recipe,
              customizedRecipe: u.value
            }, null, 8, ["originalRecipe", "customizedRecipe"])) : x("v-if", !0)
          ])
        ]),
        _: 1
        /* STABLE */
      }, 8, ["visible"]);
    };
  }
}), Et = /* @__PURE__ */ H(qt, [["__scopeId", "data-v-dabc3076"]]), Ft = { class: "customize-recipe-trigger-container" }, jt = /* @__PURE__ */ Z({
  __name: "CustomizeRecipeButton",
  props: {
    context: {}
  },
  setup(e) {
    const d = e, n = A(!1), y = E(() => {
      var u, k;
      const r = (u = d.context) == null ? void 0 : u.recipe;
      return !!(r && ((k = r.title) != null && k.trim() || r.ingredients && r.ingredients.length > 0));
    });
    return (r, u) => {
      const k = V("Button");
      return i(), s("div", Ft, [
        S(k, {
          label: "Customize Recipe",
          class: "btn-customize-recipe",
          outlined: "",
          disabled: !y.value,
          onClick: u[0] || (u[0] = (_) => n.value = !0)
        }, {
          icon: D(() => [...u[2] || (u[2] = [
            a(
              "svg",
              {
                width: "15",
                height: "15",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "2",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                class: "wand-icon",
                "aria-hidden": "true"
              },
              [
                a("path", { d: "m19 2 2 2-2 2-2-2Z" }),
                a("path", { d: "m5 17 2 2-2 2-2-2Z" }),
                a("path", { d: "m15 4 5 5L7 22l-5-5Z" })
              ],
              -1
              /* CACHED */
            )
          ])]),
          _: 1
          /* STABLE */
        }, 8, ["disabled"]),
        S(Et, {
          visible: n.value,
          "onUpdate:visible": u[1] || (u[1] = (_) => n.value = _),
          context: d.context
        }, null, 8, ["visible", "context"])
      ]);
    };
  }
}), Zt = /* @__PURE__ */ H(jt, [["__scopeId", "data-v-4c6cb481"]]), Ht = { class: "customize-settings" }, Gt = { class: "settings-header" }, Qt = { class: "header-actions" }, Kt = { class: "model-key-row" }, Wt = {
  key: 1,
  class: "loading-state"
}, Yt = {
  key: 2,
  class: "actions-list"
}, Jt = { class: "card-header" }, Xt = { class: "card-title-group" }, Lt = { class: "index-badge" }, ei = { class: "card-tools" }, ti = { class: "card-body" }, ii = { class: "form-group" }, ni = { class: "form-group" }, si = { class: "footer-actions" }, oi = /* @__PURE__ */ Z({
  __name: "CustomizeSettings",
  setup(e) {
    const d = J(), n = A([]), y = A("default"), r = A(["default"]), u = A(!1), k = A(!1), _ = A("");
    function $(c) {
      const t = r.value.length ? r.value : ["default"], l = t.map((z) => ({ value: z, label: z }));
      return c && !t.includes(c) && l.unshift({ value: c, label: `${c} (missing — uses default)` }), l;
    }
    async function T() {
      u.value = !0, _.value = "";
      try {
        const [c, t, l] = await Promise.all([
          d.api.get("/api/x/core-customize-recipe/actions"),
          d.api.get("/api/x/core-ai-provider/settings").catch(() => ({ models: { default: "gemini-3.8-flash" } })),
          d.api.get("/api/plugins/core-customize-recipe/config").catch(() => ({ adapt_model_key: "default" }))
        ]);
        n.value = Array.isArray(c) ? c : [];
        const z = t != null && t.model_classes && typeof t.model_classes == "object" ? t.model_classes : {}, m = t != null && t.models && typeof t.models == "object" ? Object.keys(t.models).filter((C) => C === "default" || (z[C] || "llm") === "llm") : ["default"];
        r.value = m.length ? m : ["default"], y.value = (l == null ? void 0 : l.adapt_model_key) || "default";
      } catch (c) {
        _.value = (c == null ? void 0 : c.message) || "Failed to load actions";
      } finally {
        u.value = !1;
      }
    }
    function I(c, t) {
      const l = c + t;
      if (l < 0 || l >= n.value.length) return;
      const z = n.value.splice(c, 1)[0];
      n.value.splice(l, 0, z);
    }
    function v(c) {
      n.value.splice(c, 1);
    }
    function o() {
      const c = `custom_${Date.now()}`;
      n.value.push({
        id: c,
        title: "New Custom Action",
        description: "Custom recipe customization rule",
        prompt: "Customize this recipe to..."
      });
    }
    async function f() {
      k.value = !0, _.value = "";
      try {
        const [c] = await Promise.all([
          d.api.put("/api/x/core-customize-recipe/actions", n.value),
          d.api.put("/api/plugins/core-customize-recipe/config", {
            actions: n.value,
            adapt_model_key: y.value
          })
        ]);
        Array.isArray(c) && (n.value = c), d.notify({ level: "success", message: "Customization shorthands saved" });
      } catch (c) {
        _.value = (c == null ? void 0 : c.message) || "Failed to save actions";
      } finally {
        k.value = !1;
      }
    }
    async function b() {
      k.value = !0, _.value = "";
      try {
        n.value = await d.api.post("/api/x/core-customize-recipe/actions/reset"), d.notify({ level: "success", message: "Reset shorthands to defaults" });
      } catch (c) {
        _.value = (c == null ? void 0 : c.message) || "Failed to reset actions";
      } finally {
        k.value = !1;
      }
    }
    return _e(() => {
      T();
    }), (c, t) => {
      const l = V("Button"), z = V("Message"), m = V("Select"), C = V("ProgressSpinner"), O = V("InputText"), N = V("Textarea");
      return i(), s("div", Ht, [
        a("div", Gt, [
          t[1] || (t[1] = a(
            "div",
            null,
            [
              a("h4", { class: "settings-title" }, "Customize Recipe Shorthands & Prompts"),
              a("p", { class: "subtitle" }, "Configure built-in shorthand prompts for unit conversion, ingredient substitution, and culinary transformations.")
            ],
            -1
            /* CACHED */
          )),
          a("div", Qt, [
            S(l, {
              label: "Reset to Defaults",
              icon: "pi pi-refresh",
              severity: "secondary",
              size: "small",
              outlined: "",
              class: "btn-reset-actions",
              disabled: u.value || k.value,
              onClick: b
            }, null, 8, ["disabled"]),
            S(l, {
              label: "Add Action",
              icon: "pi pi-plus",
              size: "small",
              class: "btn-add-action",
              disabled: u.value || k.value,
              onClick: o
            }, null, 8, ["disabled"])
          ])
        ]),
        _.value ? (i(), q(z, {
          key: 0,
          severity: "error"
        }, {
          default: D(() => [
            U(
              h(_.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : x("v-if", !0),
        a("div", Kt, [
          t[2] || (t[2] = a(
            "label",
            { for: "customize-adapt-model-key" },
            "Recipe customization model key",
            -1
            /* CACHED */
          )),
          S(m, {
            id: "customize-adapt-model-key",
            inputId: "customize-adapt-model-key",
            "aria-label": "Recipe customization model key",
            modelValue: y.value,
            "onUpdate:modelValue": t[0] || (t[0] = (g) => y.value = g),
            options: $(y.value),
            optionLabel: "label",
            optionValue: "value",
            fluid: ""
          }, null, 8, ["modelValue", "options"])
        ]),
        u.value ? (i(), s("div", Wt, [
          S(C, { style: { width: "2rem", height: "2rem" } })
        ])) : (i(), s("div", Yt, [
          (i(!0), s(
            w,
            null,
            j(n.value, (g, R) => (i(), s("div", {
              key: g.id,
              class: "action-card"
            }, [
              a("div", Jt, [
                a("div", Xt, [
                  a(
                    "span",
                    Lt,
                    "#" + h(R + 1),
                    1
                    /* TEXT */
                  ),
                  S(O, {
                    modelValue: g.title,
                    "onUpdate:modelValue": (B) => g.title = B,
                    placeholder: "Action Title",
                    class: "title-input",
                    size: "small",
                    fluid: ""
                  }, null, 8, ["modelValue", "onUpdate:modelValue"])
                ]),
                a("div", ei, [
                  S(l, {
                    icon: "pi pi-arrow-up",
                    text: "",
                    rounded: "",
                    size: "small",
                    class: "btn-move-up",
                    "aria-label": "Move up",
                    disabled: R === 0,
                    onClick: (B) => I(R, -1)
                  }, null, 8, ["disabled", "onClick"]),
                  S(l, {
                    icon: "pi pi-arrow-down",
                    text: "",
                    rounded: "",
                    size: "small",
                    class: "btn-move-down",
                    "aria-label": "Move down",
                    disabled: R === n.value.length - 1,
                    onClick: (B) => I(R, 1)
                  }, null, 8, ["disabled", "onClick"]),
                  S(l, {
                    icon: "pi pi-trash",
                    text: "",
                    rounded: "",
                    size: "small",
                    severity: "danger",
                    class: "btn-remove-action",
                    "aria-label": "Remove action",
                    disabled: n.value.length <= 1,
                    onClick: (B) => v(R)
                  }, null, 8, ["disabled", "onClick"])
                ])
              ]),
              a("div", ti, [
                a("div", ii, [
                  t[3] || (t[3] = a(
                    "label",
                    null,
                    "Description",
                    -1
                    /* CACHED */
                  )),
                  S(O, {
                    modelValue: g.description,
                    "onUpdate:modelValue": (B) => g.description = B,
                    placeholder: "Brief explanation shown on card",
                    fluid: "",
                    size: "small"
                  }, null, 8, ["modelValue", "onUpdate:modelValue"])
                ]),
                a("div", ni, [
                  t[4] || (t[4] = a(
                    "label",
                    null,
                    "AI Prompt Instructions",
                    -1
                    /* CACHED */
                  )),
                  S(N, {
                    modelValue: g.prompt,
                    "onUpdate:modelValue": (B) => g.prompt = B,
                    placeholder: "Instruction given to AI...",
                    rows: "3",
                    fluid: "",
                    autoResize: ""
                  }, null, 8, ["modelValue", "onUpdate:modelValue"])
                ])
              ])
            ]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])),
        a("div", si, [
          S(l, {
            label: "Save Actions",
            icon: "pi pi-check",
            size: "small",
            class: "btn-save-settings",
            loading: k.value,
            disabled: u.value || !n.value.length,
            onClick: f
          }, null, 8, ["loading", "disabled"])
        ])
      ]);
    };
  }
}), ai = /* @__PURE__ */ H(oi, [["__scopeId", "data-v-40ee444b"]]), li = {
  key: 0,
  class: "customize-inline-settings"
}, ci = /* @__PURE__ */ Z({
  inheritAttrs: !1,
  __name: "CustomizePluginSettings",
  props: {
    context: {}
  },
  setup(e) {
    const d = A(!1);
    function n() {
      d.value = !d.value;
    }
    return (y, r) => {
      var k, _, $, T, I, v;
      const u = V("Button");
      return ((_ = (k = e.context) == null ? void 0 : k.plugin) == null ? void 0 : _.id) === "core-customize-recipe" ? (i(), s(
        w,
        { key: 0 },
        [
          S(u, {
            label: d.value ? "Close Settings" : "Settings",
            icon: d.value ? "pi pi-chevron-up" : "pi pi-cog",
            size: "small",
            outlined: !d.value,
            disabled: ((T = ($ = e.context) == null ? void 0 : $.plugin) == null ? void 0 : T.state) !== "active",
            class: "btn-customize-settings-toggle",
            onClick: n
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          d.value && ((v = (I = e.context) == null ? void 0 : I.plugin) == null ? void 0 : v.state) === "active" ? (i(), s("div", li, [
            S(ai)
          ])) : x("v-if", !0)
        ],
        64
        /* STABLE_FRAGMENT */
      )) : x("v-if", !0);
    };
  }
}), ui = /* @__PURE__ */ H(ci, [["__scopeId", "data-v-348a3bf5"]]);
function mi(e) {
  e.slot("recipe.detail.actions", xe, { order: 10 }), e.slot("recipe.detail.customize", Nt, { order: 10 }), e.slot("recipe.edit.actions", Zt, { order: 10 }), e.slot("plugin_manager.plugin.actions", ui, { order: 10 });
}
export {
  ve as CustomizeChatPanel,
  xe as CustomizeDetailButton,
  Nt as CustomizeDetailPanel,
  ui as CustomizePluginSettings,
  Zt as CustomizeRecipeButton,
  Et as CustomizeRecipeDialog,
  ai as CustomizeSettings,
  fe as CustomizedRecipePreview,
  mi as default
};
