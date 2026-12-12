import { defineComponent as $, computed as D, ref as b, watch as N, resolveComponent as k, resolveDirective as I, openBlock as f, createElementBlock as x, withDirectives as w, createVNode as M, unref as y, createElementVNode as R, toDisplayString as V, createBlock as q, withCtx as z, createTextVNode as E, createCommentVNode as B } from "vue";
import { useSecretSauce as T } from "@secretsauce/ui";
const H = {
  key: 0,
  class: "vote-rating"
}, O = {
  class: "net-score",
  "aria-live": "polite"
}, U = /* @__PURE__ */ $({
  __name: "VoteRating",
  props: {
    context: {}
  },
  setup(i) {
    const t = i, e = T(), m = D(() => {
      var o, r;
      return ((r = (o = t.context) == null ? void 0 : o.entry) == null ? void 0 : r.status) === "cooked";
    }), c = b(0), l = b(null), p = b(!1), _ = b("");
    let g = 0;
    async function h() {
      var s, a, u, d;
      const o = (a = (s = t.context) == null ? void 0 : s.entry) == null ? void 0 : a.id, r = (u = e.store.currentMember.value) == null ? void 0 : u.id, n = ++g;
      if (l.value = null, !(!o || !m.value))
        try {
          const v = await e.api.get("/api/x/core-ratings", { timeline_entry_id: o });
          if (n !== g) return;
          c.value = v.net_score, l.value = ((d = v.scores.find((S) => S.member_id === r)) == null ? void 0 : d.score) ?? null;
        } catch (v) {
          n === g && (_.value = (v == null ? void 0 : v.message) || "Could not load ratings");
        }
    }
    N(() => {
      var o, r, n, s, a;
      return [(r = (o = t.context) == null ? void 0 : o.entry) == null ? void 0 : r.id, (s = (n = t.context) == null ? void 0 : n.entry) == null ? void 0 : s.status, (a = e.store.currentMember.value) == null ? void 0 : a.id];
    }, h, { immediate: !0 });
    async function C(o) {
      var s, a, u;
      const r = (a = (s = t.context) == null ? void 0 : s.entry) == null ? void 0 : a.id, n = (u = e.store.currentMember.value) == null ? void 0 : u.id;
      if (!(!r || !m.value || !n || p.value)) {
        p.value = !0, _.value = "";
        try {
          l.value === o ? await e.api.delete("/api/x/core-ratings", { timeline_entry_id: r, member_id: n }) : await e.api.put("/api/x/core-ratings", { timeline_entry_id: r, member_id: n, score: o }), await h();
        } catch (d) {
          _.value = (d == null ? void 0 : d.message) || "Could not save rating";
        } finally {
          p.value = !1;
        }
      }
    }
    return (o, r) => {
      const n = k("Button"), s = k("Message"), a = I("tooltip");
      return m.value ? (f(), x("div", H, [
        w((f(), x("span", null, [
          M(n, {
            class: "upvote-btn",
            icon: "pi pi-thumbs-up",
            "aria-label": "Upvote",
            "aria-pressed": l.value === 1,
            outlined: l.value !== 1,
            size: "small",
            disabled: p.value || !y(e).store.currentMember.value,
            onClick: r[0] || (r[0] = (u) => C(1))
          }, null, 8, ["aria-pressed", "outlined", "disabled"])
        ])), [
          [a, y(e).store.currentMember.value ? "" : "Choose a member to rate this meal"]
        ]),
        R(
          "span",
          O,
          V(c.value > 0 ? `+${c.value}` : c.value),
          1
          /* TEXT */
        ),
        w((f(), x("span", null, [
          M(n, {
            class: "downvote-btn",
            icon: "pi pi-thumbs-down",
            "aria-label": "Downvote",
            "aria-pressed": l.value === -1,
            outlined: l.value !== -1,
            severity: "secondary",
            size: "small",
            disabled: p.value || !y(e).store.currentMember.value,
            onClick: r[1] || (r[1] = (u) => C(-1))
          }, null, 8, ["aria-pressed", "outlined", "disabled"])
        ])), [
          [a, y(e).store.currentMember.value ? "" : "Choose a member to rate this meal"]
        ]),
        _.value ? (f(), q(s, {
          key: 0,
          severity: "error"
        }, {
          default: z(() => [
            E(
              V(_.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : B("v-if", !0)
      ])) : B("v-if", !0);
    };
  }
}), j = (i, t) => {
  const e = i.__vccOpts || i;
  for (const [m, c] of t)
    e[m] = c;
  return e;
}, A = /* @__PURE__ */ j(U, [["__scopeId", "data-v-5069883d"]]);
function F(i) {
  var e;
  const t = (e = i.attributes) == null ? void 0 : e["core-ratings.score"];
  return typeof t != "number" ? null : t > 0 ? `+${t}` : `${t}`;
}
function K(i) {
  var t, e;
  i.slot("timeline.entry.footer", A, { order: 10 }), (e = (t = i.sort) == null ? void 0 : t.option) == null || e.call(t, "recipe.list", {
    id: "top-rated",
    label: "Top rated",
    sort: "-core-ratings.score",
    order: 60,
    hint: F
  });
}
export {
  K as default,
  F as recipeScoreHint
};
