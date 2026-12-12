import { ref as m, defineComponent as se, resolveComponent as U, openBlock as d, createElementBlock as _, createCommentVNode as D, createElementVNode as n, createVNode as f, withModifiers as we, unref as G, toDisplayString as N, createTextVNode as le, normalizeClass as Te, Fragment as oe, renderList as ie, createBlock as ee, computed as F, onBeforeUnmount as Ve, onMounted as be, watch as pe, withCtx as ae, withKeys as lt } from "vue";
import { Slot as de, useSecretSauce as ye, useSortOptions as Le, IntentTrigger as Re } from "@secretsauce/ui";
const $e = m(null);
function Be(t) {
  switch (t) {
    case "cookbook":
      return "pi pi-book";
    case "website":
      return "pi pi-globe";
    case "person":
      return "pi pi-user";
    default:
      return "pi pi-bookmark";
  }
}
function nt(t) {
  switch (t) {
    case "cookbook":
      return "Cookbook";
    case "website":
      return "Website";
    case "person":
      return "Person";
    default:
      return "Other";
  }
}
const ot = {
  key: 0,
  class: "cover-image"
}, it = ["src", "alt"], at = {
  key: 1,
  class: "pi pi-book placeholder-cover",
  "aria-hidden": "true"
}, st = { class: "card-body" }, ut = { class: "card-header" }, rt = {
  key: 0,
  class: "sort-hint"
}, ct = { class: "meta" }, dt = { key: 0 }, pt = { key: 1 }, vt = {
  key: 1,
  class: "source-meta"
}, mt = { class: "tags" }, ft = /* @__PURE__ */ se({
  __name: "RecipeCard",
  props: {
    recipe: {},
    showCover: { type: Boolean, default: !0 },
    hint: { default: null }
  },
  emits: ["select"],
  setup(t, { emit: l }) {
    const e = t, r = l;
    return (o, i) => {
      var v;
      const a = U("Button"), p = U("Tag");
      return d(), _("article", {
        class: "recipe-card",
        onClick: i[2] || (i[2] = (b) => r("select", e.recipe.id))
      }, [
        e.showCover ? (d(), _("div", ot, [
          e.recipe.cover_asset_id ? (d(), _("img", {
            key: 0,
            src: e.recipe.cover_url || `/api/assets/${e.recipe.cover_asset_id}/file`,
            alt: e.recipe.title
          }, null, 8, it)) : (d(), _("i", at))
        ])) : D("v-if", !0),
        n("div", st, [
          n("div", ut, [
            n("h3", null, [
              f(a, {
                label: e.recipe.title,
                text: "",
                class: "recipe-title",
                onClick: i[0] || (i[0] = we((b) => r("select", e.recipe.id), ["stop"]))
              }, null, 8, ["label"])
            ]),
            n("div", {
              class: "actions",
              onClick: i[1] || (i[1] = we(() => {
              }, ["stop"]))
            }, [
              f(G(de), {
                name: "recipe.card.actions",
                context: { recipe: e.recipe }
              }, null, 8, ["context"])
            ])
          ]),
          e.hint ? (d(), _(
            "div",
            rt,
            N(e.hint),
            1
            /* TEXT */
          )) : D("v-if", !0),
          n("div", ct, [
            e.recipe.prep_time_minutes ? (d(), _("span", dt, [
              i[3] || (i[3] = n(
                "i",
                { class: "pi pi-clock" },
                null,
                -1
                /* CACHED */
              )),
              le(
                " " + N(e.recipe.prep_time_minutes) + "m prep",
                1
                /* TEXT */
              )
            ])) : D("v-if", !0),
            e.recipe.cook_time_minutes ? (d(), _(
              "span",
              pt,
              N(e.recipe.cook_time_minutes) + "m cook",
              1
              /* TEXT */
            )) : D("v-if", !0)
          ]),
          (v = e.recipe.source) != null && v.name ? (d(), _("div", vt, [
            n(
              "i",
              {
                class: Te(G(Be)(e.recipe.source.type)),
                "aria-hidden": "true"
              },
              null,
              2
              /* CLASS */
            ),
            n(
              "span",
              null,
              N(e.recipe.source.name),
              1
              /* TEXT */
            )
          ])) : D("v-if", !0),
          n("div", mt, [
            (d(!0), _(
              oe,
              null,
              ie(e.recipe.tags, (b) => (d(), ee(p, {
                key: b,
                value: b,
                class: "tag",
                severity: "secondary"
              }, null, 8, ["value"]))),
              128
              /* KEYED_FRAGMENT */
            ))
          ])
        ])
      ]);
    };
  }
}), ue = (t, l) => {
  const e = t.__vccOpts || t;
  for (const [r, o] of l)
    e[r] = o;
  return e;
}, gt = /* @__PURE__ */ ue(ft, [["__scopeId", "data-v-e56d1feb"]]), ze = "secretsauce:recipe_tag_prefs", _t = 8;
function Ae() {
  return {
    showAll: !1,
    visibleCount: _t,
    pinnedTags: []
  };
}
function Fe(t) {
  const l = Ae();
  if (!t || typeof t != "object") return l;
  const e = t, r = typeof e.showAll == "boolean" ? e.showAll : l.showAll;
  let o = l.visibleCount;
  typeof e.visibleCount == "number" && Number.isInteger(e.visibleCount) && e.visibleCount >= 0 && (o = e.visibleCount);
  const i = /* @__PURE__ */ new Set(), a = [];
  if (Array.isArray(e.pinnedTags))
    for (const p of e.pinnedTags)
      typeof p == "string" && p.trim() && !i.has(p) && (i.add(p), a.push(p));
  return { showAll: r, visibleCount: o, pinnedTags: a };
}
function ge() {
  try {
    const t = localStorage.getItem(ze);
    return t ? Fe(JSON.parse(t)) : Ae();
  } catch {
    return Ae();
  }
}
function xe(t) {
  const l = Fe(t);
  try {
    localStorage.setItem(ze, JSON.stringify(l));
  } catch {
  }
  return l;
}
function ht(t, l) {
  const e = ge();
  if (!e.pinnedTags.includes(t)) return e;
  const r = /* @__PURE__ */ new Set(), o = [];
  for (const i of e.pinnedTags) {
    const a = i === t ? l : i;
    a.trim() && !r.has(a) && (r.add(a), o.push(a));
  }
  return xe({ ...e, pinnedTags: o });
}
function bt(t) {
  const l = ge();
  return l.pinnedTags.includes(t) ? xe({
    ...l,
    pinnedTags: l.pinnedTags.filter((e) => e !== t)
  }) : l;
}
function yt(t, l) {
  const e = t.filter((p) => p.count > 0 && p.name.trim() !== ""), r = new Map(e.map((p) => [p.name, p])), o = /* @__PURE__ */ new Set(), i = [];
  for (const p of l) {
    const v = r.get(p);
    v && !o.has(p) && (o.add(p), i.push(v));
  }
  const a = e.filter((p) => !o.has(p.name)).sort((p, v) => v.count !== p.count ? v.count - p.count : p.name.localeCompare(v.name, void 0, { sensitivity: "base" }));
  return [...i, ...a];
}
function kt(t, l, e, r) {
  const o = yt(t, l.pinnedTags);
  if (l.showAll)
    return { visible: o, hiddenCount: 0, showToggle: !1 };
  const i = new Set(l.pinnedTags), a = o.filter((w) => i.has(w.name)), p = o.filter((w) => !i.has(w.name)), v = p.slice(0, l.visibleCount), b = [...a, ...v], S = new Set(b.map((w) => w.name)), T = r && !S.has(r) ? o.find((w) => w.name === r) ?? null : null, k = T ? [...b, T] : b, R = Math.max(0, o.length - k.length);
  return e ? {
    visible: o,
    hiddenCount: 0,
    showToggle: p.length > l.visibleCount
  } : {
    visible: k,
    hiddenCount: R,
    showToggle: R > 0
  };
}
const De = "recipe.list", qe = "secretsauce:recipe_sort", Je = "secretsauce:recipe_sort_seed", je = 4294967295, Oe = { id: "best-match", label: "Best match", sort: "relevance" };
function St(t) {
  const l = Number(t.times_cooked) || 0;
  return l > 0 ? `Cooked ${l}×` : "Never cooked";
}
function $t(t, l = /* @__PURE__ */ new Date()) {
  const e = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!e) return t;
  const r = new Date(Number(e[1]), Number(e[2]) - 1, Number(e[3])), o = new Date(l.getFullYear(), l.getMonth(), l.getDate()), i = Math.max(0, Math.round((o.getTime() - r.getTime()) / 864e5)), a = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return i < 7 ? a.format(-i, "day") : i < 30 ? a.format(-Math.round(i / 7), "week") : i < 365 ? a.format(-Math.max(1, Math.round(i / 30.44)), "month") : a.format(-Math.round(i / 365.25), "year");
}
function wt(t) {
  return t.last_cooked ? `Last cooked ${$t(t.last_cooked)}` : "Never cooked";
}
const Ct = [
  { id: "title", label: "Title (A–Z)", sort: "title", order: 10 },
  { id: "newest", label: "Newest first", sort: "-added_at", order: 20 },
  { id: "oldest", label: "Oldest first", sort: "added_at", order: 30 },
  { id: "most-cooked", label: "Most cooked", sort: "-times_cooked,-last_cooked", order: 40, hint: St },
  { id: "not-cooked-lately", label: "Not cooked lately", sort: "last_cooked", order: 50, hint: wt },
  // 60 is left for the Ratings plugin's "Top rated".
  { id: "prep-time", label: "Prep time", sort: "prep_time_minutes", order: 70 },
  { id: "random", label: "Random", sort: "random:{seed}", order: 80 }
];
function Vt(t) {
  var l, e;
  for (const r of Ct) (e = (l = t.sort) == null ? void 0 : l.option) == null || e.call(l, De, r);
}
function It() {
  try {
    return localStorage.getItem(qe);
  } catch {
    return null;
  }
}
function Tt(t) {
  try {
    localStorage.setItem(qe, t);
  } catch {
  }
}
let Ke = null;
function Ue() {
  let t;
  try {
    t = crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    t = Math.floor(Math.random() * je);
  }
  Ke = t;
  try {
    sessionStorage.setItem(Je, String(t));
  } catch {
  }
  return t;
}
function Rt() {
  try {
    const t = sessionStorage.getItem(Je);
    if (t && /^\d+$/.test(t) && Number(t) <= je) return Number(t);
  } catch {
  }
  return Ke ?? Ue();
}
function At(t, l) {
  return t ? t.sort.replace("{seed}", String(l)) : "title";
}
const Ge = "secretsauce:recipe_sort_prefs";
function Pe(t) {
  return Array.isArray(t) ? [...new Set(t.filter((l) => typeof l == "string" && l !== ""))] : [];
}
function Ye(t) {
  if (!t || typeof t != "object") return { order: [], hidden: [] };
  const l = t;
  return { order: Pe(l.order), hidden: Pe(l.hidden) };
}
function Ce() {
  try {
    const t = localStorage.getItem(Ge);
    return t ? Ye(JSON.parse(t)) : { order: [], hidden: [] };
  } catch {
    return { order: [], hidden: [] };
  }
}
function Ut(t) {
  const l = Ye(t);
  try {
    localStorage.setItem(Ge, JSON.stringify(l));
  } catch {
  }
  return l;
}
function He(t, l) {
  return [...t.order, ...l.map((e) => e.id).filter((e) => !t.order.includes(e))];
}
function We(t, l) {
  const e = new Map(t.map((r) => [r.id, r]));
  return He(l, t).filter((r) => e.has(r)).map((r) => ({ option: e.get(r), enabled: !l.hidden.includes(r) }));
}
function xt(t, l) {
  const e = We(t, l).filter((r) => r.enabled).map((r) => r.option);
  return e.length || !t.length ? e : [t[0]];
}
function Dt(t, l) {
  var e;
  return l && t.some((r) => r.id === l) ? l : ((e = t[0]) == null ? void 0 : e.id) ?? null;
}
function Nt(t, l, e, r) {
  return r ? { ...t, hidden: t.hidden.filter((i) => i !== e) } : l.filter((i) => i.id !== e && !t.hidden.includes(i.id)).length ? { ...t, hidden: t.hidden.includes(e) ? t.hidden : [...t.hidden, e] } : t;
}
function Ot(t, l, e, r) {
  const o = He(t, l), i = o.filter((S) => l.some((T) => T.id === S)), a = i.indexOf(e), p = i[a + r];
  if (a < 0 || p === void 0) return t;
  const v = o.indexOf(e), b = o.indexOf(p);
  return [o[v], o[b]] = [o[b], o[v]], { ...t, order: o };
}
const Pt = { class: "recipe-list-page" }, Mt = { class: "intent-header-bar" }, Et = { class: "filter-sort-bar" }, Lt = {
  key: 1,
  class: "recipes-grid"
}, Bt = {
  key: 2,
  class: "empty-state"
}, Me = 200, zt = 50, Ft = /* @__PURE__ */ se({
  __name: "RecipeListPage",
  emits: ["openRecipe"],
  setup(t, { emit: l }) {
    const e = l, r = ye(), o = m([]), i = m(""), a = m(null), p = m(""), v = m([]), b = m([]), S = m([]), T = m(ge()), k = m(!1), R = m(!1), w = m(/* @__PURE__ */ new Set());
    function B() {
      try {
        return localStorage.getItem("secretsauce:show_recipe_images") !== "false";
      } catch {
        return !0;
      }
    }
    const O = m(B()), q = Le(De), A = m(Ce()), te = m(It()), j = m(null), ne = m(Rt()), V = F(() => i.value.trim()), s = F(() => xt(q.value, A.value)), c = F(() => V.value ? [Oe, ...s.value] : s.value), x = F(() => V.value ? j.value && c.value.some((C) => C.id === j.value) ? j.value : Oe.id : Dt(s.value, te.value)), E = F(() => c.value.find((C) => C.id === x.value) ?? null), Y = F(() => At(E.value, ne.value)), W = F(() => {
      var C;
      return !!((C = E.value) != null && C.sort.includes("{seed}"));
    });
    function z(C) {
      const I = c.value.find((L) => L.id === C);
      I && (I.sort.includes("{seed}") && (ne.value = Ue()), V.value ? j.value = C : (te.value = C, Tt(C)));
    }
    function M() {
      ne.value = Ue();
    }
    function X(C) {
      var I, L;
      return ((L = (I = E.value) == null ? void 0 : I.hint) == null ? void 0 : L.call(I, C)) ?? null;
    }
    let y = 0;
    async function $() {
      try {
        const C = await r.api.get("/api/x/core-shortlist");
        w.value = new Set(C.map((I) => I.recipe_id));
      } catch {
      }
    }
    async function H() {
      try {
        const C = await r.api.get("/api/recipes/sources");
        Array.isArray(C) ? b.value = C : C && Array.isArray(C.items) && (b.value = C.items);
      } catch {
      }
    }
    async function K() {
      try {
        const C = await r.api.get("/api/recipes/tags"), I = Array.isArray(C) ? C : C && Array.isArray(C.items) ? C.items : [];
        S.value = I, a.value && !I.some((L) => L.name === a.value) && (a.value = null);
      } catch {
      }
    }
    async function g() {
      R.value = !R.value, R.value && await $();
    }
    async function u() {
      const C = ++y;
      p.value = "";
      try {
        const I = { q: V.value, sort: Y.value, limit: Me };
        v.value.length > 0 && (I.source = v.value), a.value && (I.tag = a.value);
        const L = /* @__PURE__ */ new Set(), Se = [];
        let _e = 0;
        for (let re = 0; re < zt; re++) {
          const ce = await r.api.get("/api/recipes", { ...I, offset: _e });
          if (C !== y) return;
          for (const he of ce.items)
            L.has(he.group_id) || (L.add(he.group_id), Se.push(he));
          if (_e += ce.items.length, ce.items.length < Me || _e >= ce.total) break;
        }
        o.value = Se.map((re) => ({
          ...re,
          cover_url: re.cover_asset_id ? r.url(`/api/assets/${re.cover_asset_id}/file`) : null
        }));
      } catch (I) {
        C === y && (p.value = (I == null ? void 0 : I.message) || "Could not load recipes");
      }
    }
    function P(C) {
      var I;
      e("openRecipe", C), (I = r.navigate) == null || I.call(r, `/recipes/${C}`);
    }
    function h() {
      u(), H(), K();
    }
    const Z = r.on("recipe:created", h), ve = r.on("recipe:updated", h), me = r.on("recipe:deleted", h);
    function Ie() {
      /times_cooked|last_cooked/.test(Y.value) && u();
    }
    const J = ["timeline:created", "timeline:updated", "timeline:deleted"].map((C) => r.on(C, Ie));
    Ve(() => {
      typeof Z == "function" && Z(), typeof ve == "function" && ve(), typeof me == "function" && me();
      for (const C of J) typeof C == "function" && C();
    }), be(() => {
      O.value = B(), T.value = ge(), A.value = Ce(), $e.value && (v.value = [...$e.value], $e.value = null), u(), $(), H(), K();
    }), pe(() => V.value !== "", () => {
      j.value = null;
    }), pe([V, v, a, Y], u);
    const ke = F(() => {
      const C = [
        { value: "none", label: "No source" }
      ], I = /* @__PURE__ */ new Set(["none"]);
      for (const L of b.value)
        !L.name || I.has(L.name) || (I.add(L.name), C.push({
          value: L.name,
          label: L.author ? `${L.name} (${L.author})` : L.name
        }));
      for (const L of v.value)
        I.has(L) || (I.add(L), C.push({ value: L, label: L }));
      return C;
    }), fe = F(
      () => kt(S.value, T.value, k.value, a.value)
    ), Ne = F(() => {
      let C = o.value.map((I) => ({ ...I, is_shortlisted: w.value.has(I.id) }));
      return R.value && (C = C.filter((I) => w.value.has(I.id))), C;
    });
    return (C, I) => {
      const L = U("InputIcon"), Se = U("InputText"), _e = U("IconField"), re = U("MultiSelect"), ce = U("Button"), he = U("Select"), tt = U("Message");
      return d(), _("div", Pt, [
        I[4] || (I[4] = n(
          "h1",
          null,
          "Recipes",
          -1
          /* CACHED */
        )),
        n("div", Mt, [
          f(_e, { class: "search-box" }, {
            default: ae(() => [
              f(L, { class: "pi pi-search" }),
              f(Se, {
                modelValue: i.value,
                "onUpdate:modelValue": I[0] || (I[0] = (Q) => i.value = Q),
                "aria-label": "Search recipes",
                type: "search",
                placeholder: "Search recipes…",
                class: "input-search",
                fluid: ""
              }, null, 8, ["modelValue"])
            ]),
            _: 1
            /* STABLE */
          }),
          f(G(Re), {
            hub: "recipe:create",
            label: "New recipe"
          })
        ]),
        n("div", Et, [
          f(G(de), {
            name: "recipe.list.filters",
            context: { active: R.value, toggle: g }
          }, null, 8, ["context"]),
          f(re, {
            modelValue: v.value,
            "onUpdate:modelValue": I[1] || (I[1] = (Q) => v.value = Q),
            class: "source-filter-select",
            "aria-label": "Filter by source",
            options: ke.value,
            optionLabel: "label",
            optionValue: "value",
            filter: "",
            placeholder: "All sources",
            selectedItemsLabel: "{0} sources",
            maxSelectedLabels: 1,
            showToggleAll: !1
          }, null, 8, ["modelValue", "options"]),
          (d(!0), _(
            oe,
            null,
            ie(fe.value.visible, (Q) => (d(), ee(ce, {
              key: Q.name,
              class: "tag-filter-btn",
              label: `${Q.name} (${Q.count})`,
              size: "small",
              outlined: a.value !== Q.name,
              "aria-pressed": a.value === Q.name,
              onClick: (Tn) => a.value = a.value === Q.name ? null : Q.name
            }, null, 8, ["label", "outlined", "aria-pressed", "onClick"]))),
            128
            /* KEYED_FRAGMENT */
          )),
          fe.value.showToggle ? (d(), ee(ce, {
            key: 0,
            class: "tag-more-btn",
            label: k.value ? "Less" : `More (${fe.value.hiddenCount})`,
            size: "small",
            text: "",
            "aria-expanded": k.value,
            onClick: I[2] || (I[2] = (Q) => k.value = !k.value)
          }, null, 8, ["label", "aria-expanded"])) : D("v-if", !0),
          f(he, {
            inputId: "recipe-sort",
            modelValue: x.value,
            "aria-label": "Sort recipes",
            options: c.value,
            optionLabel: "label",
            optionValue: "id",
            "onUpdate:modelValue": z
          }, null, 8, ["modelValue", "options"]),
          W.value ? (d(), ee(ce, {
            key: 1,
            icon: "pi pi-refresh",
            size: "small",
            text: "",
            "aria-label": "Shuffle",
            title: "Shuffle",
            onClick: M
          })) : D("v-if", !0)
        ]),
        p.value ? (d(), ee(tt, {
          key: 0,
          severity: "error"
        }, {
          default: ae(() => [
            le(
              N(p.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : D("v-if", !0),
        Ne.value.length ? (d(), _("div", Lt, [
          (d(!0), _(
            oe,
            null,
            ie(Ne.value, (Q) => (d(), ee(gt, {
              key: Q.id,
              recipe: Q,
              "show-cover": O.value,
              hint: X(Q),
              onSelect: P
            }, null, 8, ["recipe", "show-cover", "hint"]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : (d(), _("div", Bt, [
          I[3] || (I[3] = n(
            "p",
            null,
            "No recipes found.",
            -1
            /* CACHED */
          )),
          f(G(Re), {
            hub: "recipe:create",
            label: "Add your first recipe"
          })
        ]))
      ]);
    };
  }
}), qt = /* @__PURE__ */ ue(Ft, [["__scopeId", "data-v-7e25cef9"]]);
async function Xe(t, l) {
  var e;
  if (!l) return null;
  try {
    return ((e = (await t.get("/api/assets", { entity_type: "recipe", entity_id: l })).filter((o) => o.slot === "cover").at(-1)) == null ? void 0 : e.id) || null;
  } catch {
    return null;
  }
}
function Jt(t) {
  const l = (t.title || "").trim() || "this recipe", e = Array.isArray(t.languages) ? t.languages.filter(Boolean) : [];
  return `${e.length > 1 ? `Delete '${l}' and all ${e.length} language versions (${e.map((o) => o.toUpperCase()).join(", ")})?` : `Delete '${l}'?`} This will unlink it from Timeline history and remove it from Shortlist and Recurring meals.`;
}
function Ze(t) {
  if (t.group_id) return t.group_id;
  if (t.id) {
    const l = t.id.indexOf("_");
    return l === -1 ? t.id : t.id.slice(0, l);
  }
  return "";
}
function Qe(t, l) {
  const e = t == null ? void 0 : t.entity_id;
  return !e || !l ? !1 : l.id && e === l.id ? !0 : l.group_id ? e === l.group_id || e.startsWith(`${l.group_id}_`) : !1;
}
async function et(t, l) {
  var o;
  const e = Ze(l);
  return !e || !await t.confirm({
    header: "Delete recipe",
    message: Jt(l),
    acceptLabel: "Delete",
    rejectLabel: "Cancel",
    severity: "danger"
  }) ? !1 : (await t.api.delete(`/api/recipes/${e}`), t.notify({ level: "success", message: "Recipe deleted" }), (o = t.navigate) == null || o.call(t, "/recipes"), !0);
}
const jt = { class: "recipe-detail-page" }, Kt = {
  key: 0,
  class: "lang-bar"
}, Gt = { class: "detail-header" }, Yt = {
  key: 0,
  class: "recipe-source-attribution"
}, Ht = {
  key: 0,
  class: "source-locator"
}, Wt = {
  key: 1,
  class: "source-author"
}, Xt = ["href"], Zt = {
  key: 3,
  class: "source-notes"
}, Qt = { key: 1 }, el = { class: "detail-actions" }, tl = ["src", "alt"], ll = { class: "scaler-card" }, nl = { class: "servings-value" }, ol = {
  key: 2,
  class: "content-grid"
}, il = { class: "ingredient-checklist" }, al = ["for"], sl = {
  key: 0,
  class: "notes"
}, ul = { class: "steps-list" }, rl = /* @__PURE__ */ se({
  __name: "RecipeDetailPage",
  props: {
    recipeId: {},
    id: {}
  },
  emits: ["switchLanguage"],
  setup(t, { emit: l }) {
    const e = t, r = l, o = ye(), i = m(null), a = m(2), p = m({}), v = m(""), b = m(!1), S = m(null), T = m(!1), k = F(() => e.id || e.recipeId || ""), R = m(null), w = m(!1);
    let B = 0;
    const O = o.on("recipe:deleted", (V) => {
      var s;
      w.value || !i.value || Qe(V, i.value) && (o.notify({ level: "info", message: "This recipe was deleted" }), (s = o.navigate) == null || s.call(o, "/recipes"));
    });
    Ve(() => {
      typeof O == "function" && O();
    }), pe(k, async (V) => {
      if (!V) return;
      const s = ++B;
      v.value = "", R.value = null, S.value = null, T.value = !1;
      try {
        const c = await o.api.get(`/api/recipes/${V}`);
        if (s !== B) return;
        i.value = c, a.value = c.servings || 2, p.value = {}, b.value = !1;
        const x = await Xe(o.api, c.group_id);
        if (s !== B) return;
        R.value = x;
        try {
          const E = await o.api.get("/api/x/core-shortlist");
          s === B && (b.value = E.some((Y) => Y.recipe_id === V));
        } catch {
        }
      } catch (c) {
        s === B && (i.value = null, v.value = (c == null ? void 0 : c.message) || "Could not load recipe");
      }
    }, { immediate: !0 });
    function q(V) {
      var s;
      r("switchLanguage", V), (s = o.navigate) == null || s.call(o, `/recipes/${V}`);
    }
    const A = F(() => {
      var s, c;
      const V = ((s = S.value) == null ? void 0 : s.source) ?? ((c = i.value) == null ? void 0 : c.source);
      return V && V.name ? V : null;
    });
    function te(V) {
      var s;
      $e.value = [V], (s = o.navigate) == null || s.call(o, "/recipes");
    }
    function j(V) {
      var c;
      if (V == null) return "";
      const s = V * a.value / (((c = i.value) == null ? void 0 : c.servings) || 1);
      return Number.isInteger(s) ? String(s) : s.toFixed(1);
    }
    const ne = F(() => ({
      recipe: i.value,
      customizedRecipe: S.value,
      customizeOpen: T.value,
      currentServings: a.value,
      checkedIngredients: p.value,
      setCustomizeOpen: (V) => {
        T.value = V;
      },
      applyCustomization: (V) => {
        S.value = V, p.value = {}, V != null && V.servings && (a.value = V.servings);
      },
      resetCustomization: () => {
        S.value = null, p.value = {}, i.value && (a.value = i.value.servings || 2);
      },
      onRecipeUpdated: (V) => {
        i.value = V, S.value = null, T.value = !1, p.value = {}, a.value = V.servings || 2;
      },
      setCheckedIngredients: (V) => {
        p.value = V;
      }
    }));
    return (V, s) => {
      var W, z;
      const c = U("Button"), x = U("Message"), E = U("Checkbox"), Y = U("Tag");
      return d(), _("div", jt, [
        f(c, {
          label: "All recipes",
          class: "btn-back",
          icon: "pi pi-arrow-left",
          text: "",
          onClick: s[0] || (s[0] = (M) => {
            var X, y;
            return (y = (X = G(o)).navigate) == null ? void 0 : y.call(X, "/recipes");
          })
        }),
        v.value ? (d(), ee(x, {
          key: 0,
          severity: "error"
        }, {
          default: ae(() => [
            le(
              N(v.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : D("v-if", !0),
        i.value ? (d(), _(
          oe,
          { key: 1 },
          [
            ((W = i.value.languages) == null ? void 0 : W.length) > 1 ? (d(), _("div", Kt, [
              s[4] || (s[4] = n(
                "span",
                null,
                "Languages:",
                -1
                /* CACHED */
              )),
              (d(!0), _(
                oe,
                null,
                ie(i.value.languages, (M) => (d(), ee(c, {
                  key: M,
                  label: M.toUpperCase(),
                  size: "small",
                  outlined: M !== i.value.language,
                  onClick: (X) => q(`${i.value.group_id}_${M}`)
                }, null, 8, ["label", "outlined", "onClick"]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])) : D("v-if", !0),
            n("div", Gt, [
              n("div", null, [
                n(
                  "h1",
                  null,
                  N(((z = S.value) == null ? void 0 : z.title) || i.value.title),
                  1
                  /* TEXT */
                ),
                A.value ? (d(), _("div", Yt, [
                  n(
                    "i",
                    {
                      class: Te(G(Be)(A.value.type)),
                      "aria-hidden": "true"
                    },
                    null,
                    2
                    /* CLASS */
                  ),
                  s[6] || (s[6] = n(
                    "span",
                    { class: "source-prefix" },
                    "From: ",
                    -1
                    /* CACHED */
                  )),
                  n(
                    "button",
                    {
                      type: "button",
                      class: "source-filter-link",
                      onClick: s[1] || (s[1] = (M) => te(A.value.name))
                    },
                    N(A.value.name),
                    1
                    /* TEXT */
                  ),
                  A.value.type === "cookbook" && A.value.page ? (d(), _(
                    "span",
                    Ht,
                    ", p. " + N(A.value.page),
                    1
                    /* TEXT */
                  )) : D("v-if", !0),
                  A.value.author ? (d(), _(
                    "span",
                    Wt,
                    " by " + N(A.value.author),
                    1
                    /* TEXT */
                  )) : D("v-if", !0),
                  A.value.url ? (d(), _("a", {
                    key: 2,
                    href: A.value.url,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    class: "source-external-link",
                    "aria-label": "Open source URL"
                  }, [...s[5] || (s[5] = [
                    n(
                      "i",
                      {
                        class: "pi pi-external-link",
                        "aria-hidden": "true"
                      },
                      null,
                      -1
                      /* CACHED */
                    )
                  ])], 8, Xt)) : D("v-if", !0),
                  A.value.notes ? (d(), _(
                    "span",
                    Zt,
                    " — " + N(A.value.notes),
                    1
                    /* TEXT */
                  )) : D("v-if", !0)
                ])) : D("v-if", !0),
                !S.value && i.value.description ? (d(), _(
                  "p",
                  Qt,
                  N(i.value.description),
                  1
                  /* TEXT */
                )) : D("v-if", !0)
              ]),
              n("div", el, [
                f(G(de), {
                  name: "recipe.detail.actions",
                  context: ne.value
                }, null, 8, ["context"]),
                f(G(de), {
                  name: "recipe.card.actions",
                  context: { recipe: i.value, isShortlisted: b.value }
                }, null, 8, ["context"]),
                f(G(Re), {
                  hub: "recipe:actions",
                  context: { recipe: i.value, onBeforeDelete: () => {
                    w.value = !0;
                  }, onDeleteAborted: () => {
                    w.value = !1;
                  } },
                  label: "Actions"
                }, null, 8, ["context"])
              ])
            ]),
            R.value ? (d(), _("img", {
              key: 1,
              src: G(o).url(`/api/assets/${R.value}/file`),
              alt: i.value.title,
              class: "recipe-cover"
            }, null, 8, tl)) : D("v-if", !0),
            n("div", ll, [
              s[7] || (s[7] = n(
                "span",
                null,
                "Servings:",
                -1
                /* CACHED */
              )),
              f(c, {
                class: "btn-scaler-minus",
                icon: "pi pi-minus",
                "aria-label": "Decrease servings",
                rounded: "",
                outlined: "",
                disabled: a.value <= 1,
                onClick: s[2] || (s[2] = (M) => a.value--)
              }, null, 8, ["disabled"]),
              n(
                "span",
                nl,
                N(a.value),
                1
                /* TEXT */
              ),
              f(c, {
                class: "btn-scaler-plus",
                icon: "pi pi-plus",
                "aria-label": "Increase servings",
                rounded: "",
                outlined: "",
                onClick: s[3] || (s[3] = (M) => a.value++)
              })
            ]),
            f(G(de), {
              name: "recipe.detail.customize",
              context: ne.value
            }, null, 8, ["context"]),
            S.value ? D("v-if", !0) : (d(), _("div", ol, [
              n("section", null, [
                s[8] || (s[8] = n(
                  "h3",
                  null,
                  "Ingredients",
                  -1
                  /* CACHED */
                )),
                n("ul", il, [
                  (d(!0), _(
                    oe,
                    null,
                    ie(i.value.ingredients, (M, X) => (d(), _("li", {
                      key: X,
                      class: "ingredient-item"
                    }, [
                      f(E, {
                        inputId: `ingredient-${X}`,
                        modelValue: p.value[X],
                        "onUpdate:modelValue": (y) => p.value[X] = y,
                        binary: ""
                      }, null, 8, ["inputId", "modelValue", "onUpdate:modelValue"]),
                      n("label", {
                        for: `ingredient-${X}`,
                        class: Te({ struck: p.value[X] })
                      }, [
                        n(
                          "strong",
                          null,
                          N(j(M.quantity)),
                          1
                          /* TEXT */
                        ),
                        le(
                          " " + N(M.unit) + " " + N(M.name),
                          1
                          /* TEXT */
                        ),
                        M.notes ? (d(), _(
                          "span",
                          sl,
                          " (" + N(M.notes) + ")",
                          1
                          /* TEXT */
                        )) : D("v-if", !0)
                      ], 10, al)
                    ]))),
                    128
                    /* KEYED_FRAGMENT */
                  ))
                ])
              ]),
              n("section", null, [
                s[9] || (s[9] = n(
                  "h3",
                  null,
                  "Instructions",
                  -1
                  /* CACHED */
                )),
                n("ol", ul, [
                  (d(!0), _(
                    oe,
                    null,
                    ie(i.value.steps, (M) => (d(), _("li", {
                      key: M.id
                    }, [
                      n(
                        "p",
                        null,
                        N(M.instruction),
                        1
                        /* TEXT */
                      ),
                      M.timer_minutes ? (d(), ee(Y, {
                        key: 0,
                        value: `${M.timer_minutes} min`,
                        icon: "pi pi-clock",
                        severity: "info"
                      }, null, 8, ["value"])) : D("v-if", !0)
                    ]))),
                    128
                    /* KEYED_FRAGMENT */
                  ))
                ])
              ])
            ])),
            f(G(de), {
              name: "recipe.detail.sidebar",
              context: { recipe: i.value }
            }, null, 8, ["context"]),
            f(G(de), {
              name: "recipe.detail.footer",
              context: { recipe: i.value }
            }, null, 8, ["context"])
          ],
          64
          /* STABLE_FRAGMENT */
        )) : D("v-if", !0)
      ]);
    };
  }
}), cl = /* @__PURE__ */ ue(rl, [["__scopeId", "data-v-281fd8b2"]]), dl = { class: "ingredient-row-list" }, pl = { class: "reorder-btns" }, vl = /* @__PURE__ */ se({
  __name: "IngredientRowList",
  props: {
    modelValue: {}
  },
  emits: ["update:modelValue"],
  setup(t, { emit: l }) {
    const e = t, r = l, o = m(JSON.parse(JSON.stringify(e.modelValue || [])));
    pe(() => e.modelValue, (S) => {
      o.value = JSON.parse(JSON.stringify(S || []));
    }, { deep: !0 });
    const i = [null, "g", "kg", "ml", "l", "tsp", "tbsp", "cup", "oz", "lb", "piece", "clove", "pinch", "can"].map((S) => ({ id: S, label: S || "(none)" }));
    function a() {
      r("update:modelValue", o.value);
    }
    function p() {
      o.value.push({ id: crypto.randomUUID(), quantity: 1, unit: "g", name: "", notes: "" }), a();
    }
    function v(S) {
      o.value.splice(S, 1), a();
    }
    function b(S, T) {
      const k = S + T;
      k < 0 || k >= o.value.length || (o.value.splice(k, 0, o.value.splice(S, 1)[0]), a());
    }
    return (S, T) => {
      const k = U("Button"), R = U("InputNumber"), w = U("Select"), B = U("InputText");
      return d(), _("div", dl, [
        (d(!0), _(
          oe,
          null,
          ie(o.value, (O, q) => (d(), _("div", {
            key: O.id,
            class: "ingredient-row"
          }, [
            n("div", pl, [
              f(k, {
                icon: "pi pi-angle-up",
                "aria-label": "Move ingredient up",
                text: "",
                size: "small",
                disabled: q === 0,
                onClick: (A) => b(q, -1)
              }, null, 8, ["disabled", "onClick"]),
              f(k, {
                icon: "pi pi-angle-down",
                "aria-label": "Move ingredient down",
                text: "",
                size: "small",
                disabled: q === o.value.length - 1,
                onClick: (A) => b(q, 1)
              }, null, 8, ["disabled", "onClick"])
            ]),
            f(R, {
              modelValue: O.quantity,
              "onUpdate:modelValue": [(A) => O.quantity = A, a],
              inputClass: "input-qty",
              "aria-label": `Ingredient ${q + 1} quantity`,
              min: 0,
              maxFractionDigits: 3
            }, null, 8, ["modelValue", "onUpdate:modelValue", "aria-label"]),
            f(w, {
              modelValue: O.unit,
              "onUpdate:modelValue": [(A) => O.unit = A, a],
              options: G(i),
              optionLabel: "label",
              optionValue: "id",
              class: "select-unit",
              "aria-label": `Ingredient ${q + 1} unit`
            }, null, 8, ["modelValue", "onUpdate:modelValue", "options", "aria-label"]),
            f(B, {
              modelValue: O.name,
              "onUpdate:modelValue": (A) => O.name = A,
              class: "input-name",
              "aria-label": `Ingredient ${q + 1} name`,
              placeholder: "Ingredient name",
              onInput: a
            }, null, 8, ["modelValue", "onUpdate:modelValue", "aria-label"]),
            f(B, {
              modelValue: O.notes,
              "onUpdate:modelValue": (A) => O.notes = A,
              class: "input-notes",
              "aria-label": `Ingredient ${q + 1} notes`,
              placeholder: "Notes",
              onInput: a
            }, null, 8, ["modelValue", "onUpdate:modelValue", "aria-label"]),
            f(k, {
              icon: "pi pi-times",
              class: "btn-remove",
              "aria-label": "Remove ingredient",
              text: "",
              severity: "danger",
              onClick: (A) => v(q)
            }, null, 8, ["onClick"])
          ]))),
          128
          /* KEYED_FRAGMENT */
        )),
        f(k, {
          label: "Add Ingredient",
          class: "btn-add-ingredient",
          icon: "pi pi-plus",
          outlined: "",
          onClick: p
        })
      ]);
    };
  }
}), ml = /* @__PURE__ */ ue(vl, [["__scopeId", "data-v-6a40d29c"]]), fl = { class: "step-list" }, gl = { class: "step-inputs" }, _l = { class: "timer-row" }, hl = ["for"], bl = /* @__PURE__ */ se({
  __name: "StepList",
  props: {
    modelValue: {}
  },
  emits: ["update:modelValue"],
  setup(t, { emit: l }) {
    const e = t, r = l, o = m(JSON.parse(JSON.stringify(e.modelValue || [])));
    pe(() => e.modelValue, (v) => {
      o.value = JSON.parse(JSON.stringify(v || []));
    }, { deep: !0 });
    function i() {
      r("update:modelValue", o.value);
    }
    function a() {
      o.value.push({ id: crypto.randomUUID(), instruction: "", timer_minutes: null }), i();
    }
    function p(v) {
      o.value.splice(v, 1), i();
    }
    return (v, b) => {
      const S = U("Tag"), T = U("Textarea"), k = U("InputNumber"), R = U("Button");
      return d(), _("div", fl, [
        (d(!0), _(
          oe,
          null,
          ie(o.value, (w, B) => (d(), _("div", {
            key: w.id,
            class: "step-row"
          }, [
            f(S, {
              value: String(B + 1),
              severity: "secondary"
            }, null, 8, ["value"]),
            n("div", gl, [
              f(T, {
                modelValue: w.instruction,
                "onUpdate:modelValue": (O) => w.instruction = O,
                class: "textarea-instruction",
                "aria-label": `Step ${B + 1} instruction`,
                rows: "3",
                fluid: "",
                onInput: i
              }, null, 8, ["modelValue", "onUpdate:modelValue", "aria-label"]),
              n("div", _l, [
                n("label", {
                  for: `timer-${w.id}`
                }, "Timer (min)", 8, hl),
                f(k, {
                  inputId: `timer-${w.id}`,
                  modelValue: w.timer_minutes,
                  "onUpdate:modelValue": [(O) => w.timer_minutes = O, i],
                  min: 0,
                  inputClass: "input-timer"
                }, null, 8, ["inputId", "modelValue", "onUpdate:modelValue"])
              ])
            ]),
            f(R, {
              icon: "pi pi-times",
              class: "btn-remove",
              "aria-label": "Remove step",
              severity: "danger",
              text: "",
              onClick: (O) => p(B)
            }, null, 8, ["onClick"])
          ]))),
          128
          /* KEYED_FRAGMENT */
        )),
        f(R, {
          label: "Add Step",
          class: "btn-add-step",
          icon: "pi pi-plus",
          outlined: "",
          onClick: a
        })
      ]);
    };
  }
}), yl = /* @__PURE__ */ ue(bl, [["__scopeId", "data-v-4c4135f0"]]), kl = { class: "source-editor" }, Sl = { class: "source-header" }, $l = { class: "source-grid" }, wl = { class: "form-group" }, Cl = { class: "form-group source-name-field" }, Vl = { class: "source-suggestion" }, Il = { class: "suggestion-name" }, Tl = { class: "suggestion-meta" }, Rl = {
  key: 0,
  class: "form-group"
}, Al = {
  key: 1,
  class: "form-group"
}, Ul = {
  key: 2,
  class: "form-group source-url-field"
}, xl = {
  key: 3,
  class: "form-group source-notes-field"
}, Dl = /* @__PURE__ */ se({
  __name: "SourceEditor",
  props: {
    modelValue: {}
  },
  emits: ["update:modelValue"],
  setup(t, { emit: l }) {
    const e = t, r = l, o = ye(), i = [
      { value: "cookbook", label: "Cookbook" },
      { value: "website", label: "Website" },
      { value: "person", label: "Person" },
      { value: "other", label: "Other" }
    ], a = m("cookbook"), p = m(""), v = m(""), b = m(""), S = m(""), T = m(""), k = m([]), R = m([]);
    let w = !1;
    function B(s) {
      w = !0, s && s.name ? (a.value = s.type || "other", p.value = s.name || "", v.value = s.author || "", b.value = s.page || "", S.value = s.url || "", T.value = s.notes || "") : (p.value = "", v.value = "", b.value = "", S.value = "", T.value = ""), w = !1;
    }
    pe(() => e.modelValue, B, { immediate: !0, deep: !0 });
    function O() {
      if (w) return;
      const s = p.value.trim();
      if (!s) {
        r("update:modelValue", null);
        return;
      }
      const c = {
        type: a.value,
        name: s
      }, x = v.value.trim(), E = b.value.trim(), Y = S.value.trim(), W = T.value.trim();
      x && (c.author = x), a.value === "cookbook" && E && (c.page = E), (a.value === "website" || a.value === "other") && Y && (c.url = Y), W && (c.notes = W), r("update:modelValue", c);
    }
    pe([a, p, v, b, S, T], O), be(async () => {
      var s, c;
      try {
        const x = await ((c = (s = o.api) == null ? void 0 : s.get) == null ? void 0 : c.call(s, "/api/recipes/sources"));
        Array.isArray(x) ? k.value = x : x && Array.isArray(x.items) && (k.value = x.items);
      } catch {
      }
    });
    function q(s) {
      const c = (s.query || "").trim().toLowerCase();
      if (!c) {
        R.value = [...k.value];
        return;
      }
      R.value = k.value.filter(
        (x) => x.name.toLowerCase().includes(c) || x.author && x.author.toLowerCase().includes(c)
      );
    }
    function A(s) {
      s && typeof s == "object" ? (p.value = s.name || "", s.type && (a.value = s.type), (s.author && !v.value.trim() || s.author) && (v.value = s.author)) : p.value = typeof s == "string" ? s : "";
    }
    function te(s) {
      const c = s == null ? void 0 : s.value;
      c && (p.value = c.name, c.type && (a.value = c.type), c.author && (v.value = c.author));
    }
    function j() {
      p.value = "", v.value = "", b.value = "", S.value = "", T.value = "", r("update:modelValue", null);
    }
    const ne = F(
      () => !!(p.value.trim() || v.value.trim() || b.value.trim() || S.value.trim() || T.value.trim())
    ), V = F(() => {
      switch (a.value) {
        case "cookbook":
          return "e.g. Simple";
        case "website":
          return "e.g. Smitten Kitchen";
        case "person":
          return "e.g. Grandma Rose";
        default:
          return "Source name";
      }
    });
    return (s, c) => {
      const x = U("Button"), E = U("Select"), Y = U("AutoComplete"), W = U("InputText");
      return d(), _("fieldset", kl, [
        n("div", Sl, [
          c[5] || (c[5] = n(
            "legend",
            null,
            "Source",
            -1
            /* CACHED */
          )),
          ne.value ? (d(), ee(x, {
            key: 0,
            type: "button",
            label: "Clear",
            size: "small",
            text: "",
            severity: "secondary",
            onClick: j
          })) : D("v-if", !0)
        ]),
        n("div", $l, [
          n("div", wl, [
            c[6] || (c[6] = n(
              "label",
              { for: "recipe-source-type" },
              "Source type",
              -1
              /* CACHED */
            )),
            f(E, {
              inputId: "recipe-source-type",
              modelValue: a.value,
              "onUpdate:modelValue": c[0] || (c[0] = (z) => a.value = z),
              options: i,
              optionLabel: "label",
              optionValue: "value",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          n("div", Cl, [
            c[7] || (c[7] = n(
              "label",
              { for: "recipe-source-name" },
              "Source name",
              -1
              /* CACHED */
            )),
            f(Y, {
              inputId: "recipe-source-name",
              modelValue: p.value,
              suggestions: R.value,
              optionLabel: "name",
              completeOnFocus: !0,
              placeholder: V.value,
              fluid: "",
              "onUpdate:modelValue": A,
              onComplete: q,
              onItemSelect: te
            }, {
              option: ae(({ option: z }) => [
                n("div", Vl, [
                  n(
                    "span",
                    Il,
                    N(z.name),
                    1
                    /* TEXT */
                  ),
                  n("small", Tl, [
                    le(
                      N(G(nt)(z.type)),
                      1
                      /* TEXT */
                    ),
                    z.author ? (d(), _(
                      oe,
                      { key: 0 },
                      [
                        le(
                          " · " + N(z.author),
                          1
                          /* TEXT */
                        )
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    )) : D("v-if", !0)
                  ])
                ])
              ]),
              _: 1
              /* STABLE */
            }, 8, ["modelValue", "suggestions", "placeholder"])
          ]),
          a.value !== "person" ? (d(), _("div", Rl, [
            c[8] || (c[8] = n(
              "label",
              { for: "recipe-source-author" },
              "Author",
              -1
              /* CACHED */
            )),
            f(W, {
              id: "recipe-source-author",
              modelValue: v.value,
              "onUpdate:modelValue": c[1] || (c[1] = (z) => v.value = z),
              placeholder: "e.g. Yotam Ottolenghi",
              fluid: ""
            }, null, 8, ["modelValue"])
          ])) : D("v-if", !0),
          a.value === "cookbook" ? (d(), _("div", Al, [
            c[9] || (c[9] = n(
              "label",
              { for: "recipe-source-page" },
              "Page #",
              -1
              /* CACHED */
            )),
            f(W, {
              id: "recipe-source-page",
              modelValue: b.value,
              "onUpdate:modelValue": c[2] || (c[2] = (z) => b.value = z),
              placeholder: "e.g. 142",
              fluid: ""
            }, null, 8, ["modelValue"])
          ])) : D("v-if", !0),
          a.value === "website" || a.value === "other" ? (d(), _("div", Ul, [
            c[10] || (c[10] = n(
              "label",
              { for: "recipe-source-url" },
              "URL",
              -1
              /* CACHED */
            )),
            f(W, {
              id: "recipe-source-url",
              modelValue: S.value,
              "onUpdate:modelValue": c[3] || (c[3] = (z) => S.value = z),
              type: "url",
              placeholder: "https://…",
              fluid: ""
            }, null, 8, ["modelValue"])
          ])) : D("v-if", !0),
          a.value === "person" || a.value === "other" ? (d(), _("div", xl, [
            c[11] || (c[11] = n(
              "label",
              { for: "recipe-source-notes" },
              "Source notes",
              -1
              /* CACHED */
            )),
            f(W, {
              id: "recipe-source-notes",
              modelValue: T.value,
              "onUpdate:modelValue": c[4] || (c[4] = (z) => T.value = z),
              placeholder: "Optional context or adaptation notes",
              fluid: ""
            }, null, 8, ["modelValue"])
          ])) : D("v-if", !0)
        ])
      ]);
    };
  }
}), Nl = /* @__PURE__ */ ue(Dl, [["__scopeId", "data-v-7bc35980"]]), Ol = { class: "edit-top-bar" }, Pl = { class: "edit-top-actions" }, Ml = { class: "form-group" }, El = { class: "form-group" }, Ll = { class: "form-row" }, Bl = { class: "form-group" }, zl = { class: "form-group" }, Fl = { class: "form-group" }, ql = { class: "form-group" }, Jl = { class: "form-group" }, jl = { class: "form-group" }, Kl = ["disabled"], Gl = { key: 0 }, Yl = { key: 1 }, Hl = ["src"], Wl = /* @__PURE__ */ se({
  __name: "RecipeEditPage",
  props: {
    recipeId: {},
    id: {}
  },
  emits: ["saved"],
  setup(t, { emit: l }) {
    var K;
    const e = t, r = l, o = ye(), i = F(() => e.id || e.recipeId || ""), a = m(""), p = m(""), v = m(((K = o.store.household.value) == null ? void 0 : K.languages.primary) || "en"), b = m(2), S = m(""), T = m(null), k = m(null), R = m([]), w = m(null), B = m([]), O = m([]), q = m(null), A = m(null), te = m([]), j = m([]), ne = m(1), V = m([]), s = m(!1), c = m(!1), x = m(!1), E = m(""), Y = o.on("recipe:deleted", (g) => {
      c.value || !i.value || Qe(g, { id: i.value, group_id: S.value }) && (x.value = !0);
    });
    Ve(() => {
      typeof Y == "function" && Y();
    }), be(async () => {
      var g, u;
      try {
        const P = await ((u = (g = o.api) == null ? void 0 : g.get) == null ? void 0 : u.call(g, "/api/recipes/tags"));
        Array.isArray(P) ? B.value = P : P && Array.isArray(P.items) && (B.value = P.items);
      } catch {
      }
    });
    function W(g) {
      const u = (g.query || "").trim().toLowerCase(), P = new Set(R.value);
      O.value = B.value.map((h) => h.name).filter((h) => !P.has(h) && (!u || h.toLowerCase().includes(u)));
    }
    function z(g) {
      var h, Z;
      const u = g.target;
      if (!u || u.tagName !== "INPUT" || u.getAttribute("aria-activedescendant")) return;
      const P = u.value.trim();
      P && (g.preventDefault(), g.stopPropagation(), R.value.includes(P) || (R.value = [...R.value, P]), u.value = "", O.value = [], (Z = (h = q.value) == null ? void 0 : h.hide) == null || Z.call(h));
    }
    pe(i, async (g) => {
      if (x.value = !1, !!g)
        try {
          const u = await o.api.get(`/api/recipes/${g}`);
          a.value = u.title, p.value = u.description || "", v.value = u.language, b.value = u.servings, T.value = u.prep_time_minutes, k.value = u.cook_time_minutes, R.value = [...u.tags], A.value = u.source || null, te.value = u.ingredients, j.value = u.steps, ne.value = u.revision, V.value = u.languages || [], w.value = await Xe(o.api, u.group_id), S.value = u.group_id;
        } catch (u) {
          E.value = (u == null ? void 0 : u.message) || "Could not load recipe";
        }
    }, { immediate: !0 });
    async function M(g) {
      var P;
      const u = (P = g.target.files) == null ? void 0 : P[0];
      if (!(!u || s.value || !S.value)) {
        s.value = !0, E.value = "";
        try {
          const h = new FormData();
          h.append("file", u), h.append("entity_type", "recipe"), h.append("entity_id", S.value), h.append("slot", "cover"), w.value = (await o.api.upload("/api/assets", h)).id, o.notify({ level: "success", message: "Cover image saved" });
        } catch (h) {
          E.value = (h == null ? void 0 : h.message) || "Could not upload image";
        } finally {
          s.value = !1;
        }
      }
    }
    async function X() {
      var u;
      if (!a.value.trim() || s.value || x.value) return;
      s.value = !0, E.value = "";
      const g = {
        title: a.value.trim(),
        description: p.value.trim(),
        language: v.value,
        servings: b.value,
        prep_time_minutes: T.value,
        cook_time_minutes: k.value,
        tags: R.value,
        ingredients: te.value,
        steps: j.value
      };
      (A.value !== null || i.value) && (g.source = A.value);
      try {
        const P = i.value ? await o.api.patch(`/api/recipes/${i.value}`, { ...g, revision: ne.value }) : await o.api.post("/api/recipes", g);
        r("saved", P), o.notify({ level: "success", message: "Recipe saved" }), (u = o.navigate) == null || u.call(o, `/recipes/${P.id}`);
      } catch (P) {
        E.value = (P == null ? void 0 : P.message) || "Could not save recipe";
      } finally {
        s.value = !1;
      }
    }
    async function y() {
      if (!(!i.value || s.value || x.value)) {
        s.value = !0, c.value = !0, E.value = "";
        try {
          await et(o, {
            id: i.value,
            group_id: S.value || void 0,
            title: a.value.trim() || "this recipe",
            languages: V.value
          }) || (c.value = !1);
        } catch (g) {
          c.value = !1, E.value = (g == null ? void 0 : g.message) || "Could not delete recipe";
        } finally {
          s.value = !1;
        }
      }
    }
    function $(g) {
      g.title && (a.value = g.title), g.description !== void 0 && (p.value = g.description || ""), g.servings && (b.value = g.servings), g.prep_time_minutes !== void 0 && (T.value = g.prep_time_minutes), g.cook_time_minutes !== void 0 && (k.value = g.cook_time_minutes), g.tags && (R.value = [...g.tags]), g.source !== void 0 && (A.value = g.source || null), g.ingredients && (te.value = [...g.ingredients]), g.steps && (j.value = [...g.steps]);
    }
    const H = F(() => ({
      targetId: i.value,
      recipe: {
        id: i.value,
        title: a.value,
        description: p.value,
        language: v.value,
        servings: b.value,
        prep_time_minutes: T.value,
        cook_time_minutes: k.value,
        tags: R.value,
        source: A.value,
        ingredients: te.value,
        steps: j.value
      },
      applyAdaptation: $
    }));
    return (g, u) => {
      const P = U("Button"), h = U("Message"), Z = U("InputText"), ve = U("Textarea"), me = U("InputNumber"), Ie = U("AutoComplete");
      return d(), _(
        "form",
        {
          class: "recipe-edit-page",
          onSubmit: we(X, ["prevent"])
        },
        [
          n("div", Ol, [
            n(
              "h2",
              null,
              N(i.value ? "Edit Recipe" : "New Recipe"),
              1
              /* TEXT */
            ),
            n("div", Pl, [
              i.value ? (d(), ee(P, {
                key: 0,
                type: "button",
                label: "Delete Recipe",
                class: "btn-delete-recipe",
                icon: "pi pi-trash",
                severity: "danger",
                outlined: "",
                loading: c.value && s.value,
                disabled: s.value || x.value,
                onClick: y
              }, null, 8, ["loading", "disabled"])) : D("v-if", !0),
              f(G(de), {
                name: "recipe.edit.actions",
                context: H.value
              }, null, 8, ["context"]),
              f(P, {
                type: "button",
                label: "Cancel",
                class: "btn-cancel",
                severity: "secondary",
                disabled: s.value,
                onClick: u[0] || (u[0] = (J) => {
                  var ke, fe;
                  return (fe = (ke = G(o)).navigate) == null ? void 0 : fe.call(ke, i.value ? `/recipes/${i.value}` : "/recipes");
                })
              }, null, 8, ["disabled"]),
              f(P, {
                type: "submit",
                label: "Save Recipe",
                class: "btn-primary",
                icon: "pi pi-check",
                loading: s.value && !c.value,
                disabled: !a.value.trim() || s.value || x.value
              }, null, 8, ["loading", "disabled"])
            ])
          ]),
          x.value ? (d(), ee(h, {
            key: 0,
            severity: "warn"
          }, {
            default: ae(() => [...u[11] || (u[11] = [
              le(
                "This recipe was deleted in another session. Saving is disabled, or you can copy your changes before leaving.",
                -1
                /* CACHED */
              )
            ])]),
            _: 1
            /* STABLE */
          })) : D("v-if", !0),
          E.value ? (d(), ee(h, {
            key: 1,
            severity: "error"
          }, {
            default: ae(() => [
              le(
                N(E.value),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })) : D("v-if", !0),
          n("div", Ml, [
            u[12] || (u[12] = n(
              "label",
              { for: "recipe-title" },
              "Title",
              -1
              /* CACHED */
            )),
            f(Z, {
              id: "recipe-title",
              modelValue: a.value,
              "onUpdate:modelValue": u[1] || (u[1] = (J) => a.value = J),
              class: "input-title",
              required: "",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          n("div", El, [
            u[13] || (u[13] = n(
              "label",
              { for: "recipe-description" },
              "Description",
              -1
              /* CACHED */
            )),
            f(ve, {
              id: "recipe-description",
              modelValue: p.value,
              "onUpdate:modelValue": u[2] || (u[2] = (J) => p.value = J),
              class: "textarea",
              rows: "3",
              fluid: ""
            }, null, 8, ["modelValue"])
          ]),
          n("div", Ll, [
            n("div", Bl, [
              u[14] || (u[14] = n(
                "label",
                { for: "recipe-language" },
                "Language",
                -1
                /* CACHED */
              )),
              f(Z, {
                id: "recipe-language",
                modelValue: v.value,
                "onUpdate:modelValue": u[3] || (u[3] = (J) => v.value = J),
                fluid: ""
              }, null, 8, ["modelValue"])
            ]),
            n("div", zl, [
              u[15] || (u[15] = n(
                "label",
                { for: "recipe-servings" },
                "Servings",
                -1
                /* CACHED */
              )),
              f(me, {
                inputId: "recipe-servings",
                modelValue: b.value,
                "onUpdate:modelValue": u[4] || (u[4] = (J) => b.value = J),
                min: 1,
                fluid: ""
              }, null, 8, ["modelValue"])
            ]),
            n("div", Fl, [
              u[16] || (u[16] = n(
                "label",
                { for: "recipe-prep" },
                "Prep time (min)",
                -1
                /* CACHED */
              )),
              f(me, {
                inputId: "recipe-prep",
                modelValue: T.value,
                "onUpdate:modelValue": u[5] || (u[5] = (J) => T.value = J),
                min: 0,
                fluid: ""
              }, null, 8, ["modelValue"])
            ]),
            n("div", ql, [
              u[17] || (u[17] = n(
                "label",
                { for: "recipe-cook" },
                "Cook time (min)",
                -1
                /* CACHED */
              )),
              f(me, {
                inputId: "recipe-cook",
                modelValue: k.value,
                "onUpdate:modelValue": u[6] || (u[6] = (J) => k.value = J),
                min: 0,
                fluid: ""
              }, null, 8, ["modelValue"])
            ])
          ]),
          n("div", Jl, [
            u[18] || (u[18] = n(
              "label",
              { for: "recipe-tags" },
              "Tags",
              -1
              /* CACHED */
            )),
            f(Ie, {
              ref_key: "tagAutoComplete",
              ref: q,
              inputId: "recipe-tags",
              modelValue: R.value,
              "onUpdate:modelValue": u[7] || (u[7] = (J) => R.value = J),
              multiple: "",
              suggestions: O.value,
              delay: 0,
              onComplete: W,
              onKeydown: lt(z, ["enter"]),
              fluid: ""
            }, null, 8, ["modelValue", "suggestions"])
          ]),
          f(Nl, {
            modelValue: A.value,
            "onUpdate:modelValue": u[8] || (u[8] = (J) => A.value = J)
          }, null, 8, ["modelValue"]),
          n("div", jl, [
            u[19] || (u[19] = n(
              "label",
              { for: "recipe-cover" },
              "Cover image",
              -1
              /* CACHED */
            )),
            n("input", {
              id: "recipe-cover",
              type: "file",
              accept: "image/*",
              disabled: s.value || !S.value,
              onChange: M
            }, null, 40, Kl),
            i.value ? (d(), _("small", Yl, "Cover uploads are saved immediately, separately from recipe edits.")) : (d(), _("small", Gl, "Save your recipe first to add a cover image.")),
            w.value ? (d(), _("img", {
              key: 2,
              src: G(o).url(`/api/assets/${w.value}/file`),
              alt: "Recipe cover",
              class: "cover-preview"
            }, null, 8, Hl)) : D("v-if", !0)
          ]),
          n("section", null, [
            u[20] || (u[20] = n(
              "h3",
              null,
              "Ingredients",
              -1
              /* CACHED */
            )),
            f(ml, {
              modelValue: te.value,
              "onUpdate:modelValue": u[9] || (u[9] = (J) => te.value = J)
            }, null, 8, ["modelValue"])
          ]),
          n("section", null, [
            u[21] || (u[21] = n(
              "h3",
              null,
              "Instructions",
              -1
              /* CACHED */
            )),
            f(yl, {
              modelValue: j.value,
              "onUpdate:modelValue": u[10] || (u[10] = (J) => j.value = J)
            }, null, 8, ["modelValue"])
          ])
        ],
        32
        /* NEED_HYDRATION */
      );
    };
  }
}), Ee = /* @__PURE__ */ ue(Wl, [["__scopeId", "data-v-0d7a866e"]]), Xl = { class: "ss-recipe-tag-settings" }, Zl = { class: "tag-settings-group" }, Ql = { class: "device-toggle" }, en = { class: "limit-field" }, tn = {
  key: 0,
  class: "pinned-list"
}, ln = { class: "tag-list" }, nn = ["data-pinned-tag"], on = { class: "tag-row-label" }, an = {
  key: 1,
  class: "muted"
}, sn = { class: "tag-row-actions" }, un = { class: "tag-settings-group" }, rn = {
  key: 1,
  class: "muted"
}, cn = {
  key: 2,
  class: "tag-list"
}, dn = ["data-tag-name"], pn = { class: "tag-row-label" }, vn = { class: "tag-row-actions" }, mn = { class: "section-help" }, fn = { class: "limit-field rename-field" }, gn = { class: "rename-actions" }, _n = /* @__PURE__ */ se({
  __name: "RecipeTagSettings",
  setup(t) {
    var z, M, X;
    const l = ye(), e = m(ge()), r = m(String(e.value.visibleCount)), o = m([]), i = m(!1), a = m(!1), p = m(""), v = m(!1), b = m(""), S = m(""), T = m(""), k = F(() => new Set(e.value.pinnedTags)), R = F(() => new Map(o.value.map((y) => [y.name, y.count]))), w = F(() => S.value.trim()), B = F(
      () => w.value !== "" && w.value !== b.value && R.value.has(w.value)
    ), O = F(
      () => !a.value && w.value !== "" && w.value !== b.value
    );
    function q(y) {
      e.value = xe(y), r.value = String(e.value.visibleCount);
    }
    function A(y) {
      q({ ...e.value, showAll: y });
    }
    function te() {
      const y = String(r.value ?? "").trim(), $ = y === "" ? Number.NaN : Number(y);
      if (!Number.isInteger($) || $ < 0) {
        r.value = String(e.value.visibleCount);
        return;
      }
      q({ ...e.value, visibleCount: $ });
    }
    function j(y) {
      const $ = k.value.has(y) ? e.value.pinnedTags.filter((H) => H !== y) : [...e.value.pinnedTags, y];
      q({ ...e.value, pinnedTags: $ });
    }
    function ne(y, $) {
      const H = [...e.value.pinnedTags], K = y + $;
      K < 0 || K >= H.length || ([H[y], H[K]] = [H[K], H[y]], q({ ...e.value, pinnedTags: H }));
    }
    function V(y) {
      b.value = y.name, S.value = y.name, T.value = "", v.value = !0;
    }
    async function s() {
      var K;
      if (!O.value) return;
      const y = b.value, $ = w.value, H = B.value;
      a.value = !0, T.value = "";
      try {
        await l.api.post("/api/recipes/tags/rename", {
          from_name: y,
          to_name: $
        }), e.value = ht(y, $), v.value = !1, await x(), (K = l.notify) == null || K.call(l, {
          level: "success",
          message: H ? `Merged '${y}' into '${$}'` : `Renamed '${y}' to '${$}'`
        });
      } catch (g) {
        T.value = (g == null ? void 0 : g.message) || "Could not rename tag";
      } finally {
        a.value = !1;
      }
    }
    async function c(y) {
      var K;
      if (a.value) return;
      const $ = y.count === 1 ? "recipe" : "recipes";
      if (await l.confirm({
        header: "Delete tag",
        message: `Remove tag '${y.name}' from ${y.count} ${$} across your household?`,
        acceptLabel: "Delete",
        rejectLabel: "Cancel",
        severity: "danger"
      })) {
        a.value = !0, p.value = "";
        try {
          await l.api.post("/api/recipes/tags/delete", { name: y.name }), e.value = bt(y.name), await x(), (K = l.notify) == null || K.call(l, { level: "success", message: `Deleted tag '${y.name}'` });
        } catch (g) {
          p.value = (g == null ? void 0 : g.message) || "Could not delete tag";
        } finally {
          a.value = !1;
        }
      }
    }
    async function x() {
      i.value = !0, p.value = "";
      try {
        const y = await l.api.get("/api/recipes/tags");
        o.value = Array.isArray(y) ? y : y && Array.isArray(y.items) ? y.items : [];
      } catch (y) {
        p.value = (y == null ? void 0 : y.message) || "Could not load recipe tags";
      } finally {
        i.value = !1;
      }
    }
    const E = (z = l.on) == null ? void 0 : z.call(l, "recipe:created", x), Y = (M = l.on) == null ? void 0 : M.call(l, "recipe:updated", x), W = (X = l.on) == null ? void 0 : X.call(l, "recipe:deleted", x);
    return Ve(() => {
      typeof E == "function" && E(), typeof Y == "function" && Y(), typeof W == "function" && W();
    }), be(() => {
      e.value = ge(), r.value = String(e.value.visibleCount), x();
    }), (y, $) => {
      const H = U("ToggleSwitch"), K = U("InputText"), g = U("Button"), u = U("Message"), P = U("Dialog");
      return d(), _("div", Xl, [
        n("section", Zl, [
          $[8] || ($[8] = n(
            "h3",
            null,
            "Display on this device",
            -1
            /* CACHED */
          )),
          $[9] || ($[9] = n(
            "p",
            { class: "section-help" },
            " These display preferences apply only to this device. Pinned tags always appear first on the Recipes overview, followed by your top unpinned tags. ",
            -1
            /* CACHED */
          )),
          n("div", Ql, [
            f(H, {
              inputId: "tag-show-all",
              "aria-label": "Show all tags",
              modelValue: e.value.showAll,
              "onUpdate:modelValue": A
            }, null, 8, ["modelValue"]),
            $[4] || ($[4] = n(
              "label",
              { for: "tag-show-all" },
              "Show all tags",
              -1
              /* CACHED */
            ))
          ]),
          n("div", en, [
            $[5] || ($[5] = n(
              "label",
              { for: "tag-visible-count" },
              "Top tags to show",
              -1
              /* CACHED */
            )),
            f(K, {
              id: "tag-visible-count",
              modelValue: r.value,
              "onUpdate:modelValue": $[0] || ($[0] = (h) => r.value = h),
              type: "number",
              min: "0",
              step: "1",
              disabled: e.value.showAll,
              onChange: te
            }, null, 8, ["modelValue", "disabled"]),
            $[6] || ($[6] = n(
              "small",
              { class: "field-help" },
              "Set to 0 to show only pinned tags until you click More.",
              -1
              /* CACHED */
            ))
          ]),
          e.value.pinnedTags.length ? (d(), _("div", tn, [
            $[7] || ($[7] = n(
              "h4",
              null,
              "Pinned order (this device)",
              -1
              /* CACHED */
            )),
            n("ul", ln, [
              (d(!0), _(
                oe,
                null,
                ie(e.value.pinnedTags, (h, Z) => (d(), _("li", {
                  key: h,
                  class: "tag-row",
                  "data-pinned-tag": h
                }, [
                  n("span", on, [
                    le(
                      N(h) + " ",
                      1
                      /* TEXT */
                    ),
                    R.value.has(h) ? (d(), _(
                      oe,
                      { key: 0 },
                      [
                        le(
                          " (" + N(R.value.get(h)) + ")",
                          1
                          /* TEXT */
                        )
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    )) : (d(), _("small", an, " (0 recipes — hidden on overview)"))
                  ]),
                  n("div", sn, [
                    f(g, {
                      icon: "pi pi-arrow-up",
                      size: "small",
                      text: "",
                      "aria-label": `Move ${h} up`,
                      disabled: Z === 0,
                      onClick: (ve) => ne(Z, -1)
                    }, null, 8, ["aria-label", "disabled", "onClick"]),
                    f(g, {
                      icon: "pi pi-arrow-down",
                      size: "small",
                      text: "",
                      "aria-label": `Move ${h} down`,
                      disabled: Z === e.value.pinnedTags.length - 1,
                      onClick: (ve) => ne(Z, 1)
                    }, null, 8, ["aria-label", "disabled", "onClick"]),
                    f(g, {
                      label: "Unpin",
                      size: "small",
                      text: "",
                      "aria-label": `Unpin ${h}`,
                      onClick: (ve) => j(h)
                    }, null, 8, ["aria-label", "onClick"])
                  ])
                ], 8, nn))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ])) : D("v-if", !0)
        ]),
        n("section", un, [
          $[10] || ($[10] = n(
            "h3",
            null,
            "Household tags",
            -1
            /* CACHED */
          )),
          $[11] || ($[11] = n(
            "p",
            { class: "section-help" },
            " Tags aggregated across all Recipes in your household. Pinning applies only to this device; renaming, merging, or deleting updates Recipes for everyone in your household. ",
            -1
            /* CACHED */
          )),
          p.value ? (d(), ee(u, {
            key: 0,
            severity: "error"
          }, {
            default: ae(() => [
              le(
                N(p.value),
                1
                /* TEXT */
              )
            ]),
            _: 1
            /* STABLE */
          })) : !i.value && !o.value.length ? (d(), _("p", rn, "No tags in your household recipes yet.")) : (d(), _("ul", cn, [
            (d(!0), _(
              oe,
              null,
              ie(o.value, (h) => (d(), _("li", {
                key: h.name,
                class: "tag-row",
                "data-tag-name": h.name
              }, [
                n(
                  "span",
                  pn,
                  N(h.name) + " (" + N(h.count) + ")",
                  1
                  /* TEXT */
                ),
                n("div", vn, [
                  f(g, {
                    label: k.value.has(h.name) ? "Unpin" : "Pin",
                    size: "small",
                    outlined: !k.value.has(h.name),
                    "aria-label": `${k.value.has(h.name) ? "Unpin" : "Pin"} ${h.name}`,
                    onClick: (Z) => j(h.name)
                  }, null, 8, ["label", "outlined", "aria-label", "onClick"]),
                  f(g, {
                    label: "Rename",
                    size: "small",
                    text: "",
                    disabled: a.value,
                    "aria-label": `Rename ${h.name}`,
                    onClick: (Z) => V(h)
                  }, null, 8, ["disabled", "aria-label", "onClick"]),
                  f(g, {
                    label: "Delete",
                    size: "small",
                    text: "",
                    severity: "danger",
                    disabled: a.value,
                    "aria-label": `Delete ${h.name}`,
                    onClick: (Z) => c(h)
                  }, null, 8, ["disabled", "aria-label", "onClick"])
                ])
              ], 8, dn))),
              128
              /* KEYED_FRAGMENT */
            ))
          ]))
        ]),
        f(P, {
          visible: v.value,
          "onUpdate:visible": $[3] || ($[3] = (h) => v.value = h),
          modal: "",
          header: "Rename or merge tag",
          style: { width: "min(26rem, 92vw)" }
        }, {
          default: ae(() => [
            n(
              "form",
              {
                class: "rename-form",
                onSubmit: we(s, ["prevent"])
              },
              [
                T.value ? (d(), ee(u, {
                  key: 0,
                  severity: "error"
                }, {
                  default: ae(() => [
                    le(
                      N(T.value),
                      1
                      /* TEXT */
                    )
                  ]),
                  _: 1
                  /* STABLE */
                })) : D("v-if", !0),
                n("p", mn, [
                  $[12] || ($[12] = le(
                    " Renaming ",
                    -1
                    /* CACHED */
                  )),
                  n(
                    "strong",
                    null,
                    N(b.value),
                    1
                    /* TEXT */
                  ),
                  $[13] || ($[13] = le(
                    " updates every matching Recipe across the household. ",
                    -1
                    /* CACHED */
                  ))
                ]),
                n("div", fn, [
                  $[14] || ($[14] = n(
                    "label",
                    { for: "tag-rename-input" },
                    "New tag name",
                    -1
                    /* CACHED */
                  )),
                  f(K, {
                    id: "tag-rename-input",
                    modelValue: S.value,
                    "onUpdate:modelValue": $[1] || ($[1] = (h) => S.value = h),
                    required: "",
                    fluid: ""
                  }, null, 8, ["modelValue"])
                ]),
                B.value ? (d(), ee(u, {
                  key: 1,
                  severity: "info"
                }, {
                  default: ae(() => [
                    le(
                      " Tag '" + N(w.value) + "' already exists — saving will merge '" + N(b.value) + "' into '" + N(w.value) + "' without duplicates. ",
                      1
                      /* TEXT */
                    )
                  ]),
                  _: 1
                  /* STABLE */
                })) : D("v-if", !0),
                n("div", gn, [
                  f(g, {
                    type: "button",
                    label: "Cancel",
                    severity: "secondary",
                    text: "",
                    disabled: a.value,
                    onClick: $[2] || ($[2] = (h) => v.value = !1)
                  }, null, 8, ["disabled"]),
                  f(g, {
                    type: "submit",
                    label: "Save rename",
                    loading: a.value,
                    disabled: !O.value
                  }, null, 8, ["loading", "disabled"])
                ])
              ],
              32
              /* NEED_HYDRATION */
            )
          ]),
          _: 1
          /* STABLE */
        }, 8, ["visible"])
      ]);
    };
  }
}), hn = /* @__PURE__ */ ue(_n, [["__scopeId", "data-v-1fc3989a"]]), bn = { class: "ss-recipe-sort-settings" }, yn = { class: "sort-option-list" }, kn = ["data-sort-option"], Sn = { class: "sort-option-toggle" }, $n = ["for"], wn = {
  key: 0,
  class: "muted"
}, Cn = { class: "sort-option-actions" }, Vn = /* @__PURE__ */ se({
  __name: "RecipeSortSettings",
  setup(t) {
    const l = Le(De), e = m(Ce()), r = F(() => We(l.value, e.value)), o = F(() => r.value.filter((v) => v.enabled).length);
    function i(v) {
      v !== e.value && (e.value = Ut(v));
    }
    function a(v, b) {
      i(Nt(e.value, l.value, v, b));
    }
    function p(v, b) {
      i(Ot(e.value, l.value, v, b));
    }
    return be(() => {
      e.value = Ce();
    }), (v, b) => {
      const S = U("ToggleSwitch"), T = U("Button");
      return d(), _("div", bn, [
        b[0] || (b[0] = n(
          "h3",
          null,
          "Display on this device",
          -1
          /* CACHED */
        )),
        b[1] || (b[1] = n(
          "p",
          { class: "section-help" },
          " Choose which sort options the Recipes overview offers on this device, and in which order. The first option that is on is used until you pick another one. ",
          -1
          /* CACHED */
        )),
        n("ul", yn, [
          (d(!0), _(
            oe,
            null,
            ie(r.value, (k, R) => (d(), _("li", {
              key: k.option.id,
              class: "sort-option-row",
              "data-sort-option": k.option.id
            }, [
              n("div", Sn, [
                f(S, {
                  inputId: `sort-option-${k.option.id}`,
                  "aria-label": `Show ${k.option.label}`,
                  modelValue: k.enabled,
                  disabled: k.enabled && o.value === 1,
                  "onUpdate:modelValue": (w) => a(k.option.id, w)
                }, null, 8, ["inputId", "aria-label", "modelValue", "disabled", "onUpdate:modelValue"]),
                n("label", {
                  for: `sort-option-${k.option.id}`,
                  class: "sort-option-label"
                }, N(k.option.label), 9, $n),
                k.enabled && o.value === 1 ? (d(), _("small", wn, "At least one sort option stays on.")) : D("v-if", !0)
              ]),
              n("div", Cn, [
                f(T, {
                  icon: "pi pi-arrow-up",
                  size: "small",
                  text: "",
                  "aria-label": `Move ${k.option.label} up`,
                  disabled: R === 0,
                  onClick: (w) => p(k.option.id, -1)
                }, null, 8, ["aria-label", "disabled", "onClick"]),
                f(T, {
                  icon: "pi pi-arrow-down",
                  size: "small",
                  text: "",
                  "aria-label": `Move ${k.option.label} down`,
                  disabled: R === r.value.length - 1,
                  onClick: (w) => p(k.option.id, 1)
                }, null, 8, ["aria-label", "disabled", "onClick"])
              ])
            ], 8, kn))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])
      ]);
    };
  }
}), In = /* @__PURE__ */ ue(Vn, [["__scopeId", "data-v-a81cd7e9"]]);
function Un(t) {
  var l;
  t.route({ path: "/recipes", component: qt, nav: { label: "Recipes", icon: "book", order: 10 } }), t.route({ path: "/recipes/new", component: Ee }), t.route({ path: "/recipes/:id", component: cl }), t.route({ path: "/recipes/:id/edit", component: Ee }), (l = t.settings) != null && l.section && (t.settings.section({
    id: "recipe-tags",
    title: "Recipe Tags",
    order: 30,
    component: hn
  }), t.settings.section({
    id: "recipe-sorting",
    title: "Recipe Sorting",
    order: 31,
    component: In
  })), Vt(t), t.intent.hub({ id: "recipe:create", title: "Add or Import Recipe" }), t.intent.provider({
    hub: "recipe:create",
    id: "manual",
    title: "Blank recipe",
    icon: "plus",
    order: 100,
    kind: "headless",
    execute: () => {
      t.navigate ? t.navigate("/recipes/new") : window.location.href = t.url ? t.url("/recipes/new") : "/recipes/new";
    }
  }), t.intent.hub({ id: "recipe:actions", title: "Recipe Actions" }), t.intent.provider({
    hub: "recipe:actions",
    id: "edit",
    title: "Edit",
    order: 10,
    kind: "headless",
    execute: (e) => {
      var r;
      (r = e == null ? void 0 : e.recipe) != null && r.id && (t.navigate ? t.navigate(`/recipes/${e.recipe.id}/edit`) : window.location.href = t.url ? t.url(`/recipes/${e.recipe.id}/edit`) : `/recipes/${e.recipe.id}/edit`);
    }
  }), t.intent.provider({
    hub: "recipe:actions",
    id: "delete",
    title: "Delete",
    icon: "trash",
    order: 999,
    kind: "headless",
    isAvailable: (e) => !!Ze((e == null ? void 0 : e.recipe) || {}),
    execute: async (e) => {
      var r, o, i;
      if (!(e != null && e.recipe)) return !1;
      (r = e.onBeforeDelete) == null || r.call(e);
      try {
        const a = await et(t, e.recipe);
        return a || (o = e.onDeleteAborted) == null || o.call(e), a;
      } catch (a) {
        throw (i = e.onDeleteAborted) == null || i.call(e), a;
      }
    }
  });
}
export {
  Un as default
};
