import { defineComponent as H, ref as n, computed as se, watch as J, resolveComponent as g, openBlock as p, createElementBlock as b, createVNode as u, withCtx as f, createTextVNode as $, createElementVNode as a, createCommentVNode as x, createBlock as E, toDisplayString as C, Fragment as j, renderList as G } from "vue";
import { useSecretSauce as X, AI_REQUEST_TIMEOUT_MS as re } from "@secretsauce/ui";
const de = { class: "import-recipe-dialog" }, pe = ["src"], me = { key: 0 }, ve = { class: "import-source-editor" }, ce = { class: "import-source-grid" }, fe = { key: 0 }, ge = { key: 1 }, ye = {
  key: 2,
  class: "import-source-full"
}, _e = { class: "dialog-actions" }, ke = /* @__PURE__ */ H({
  inheritAttrs: !1,
  __name: "ImportRecipeDialog",
  props: {
    context: {}
  },
  emits: ["resolve", "cancel"],
  setup(V, { emit: w }) {
    const v = w, y = X(), r = n("url"), U = n(""), s = n(""), R = n(""), M = n("image/jpeg"), h = n(""), l = n(null), t = n(!1), c = n(!1), d = n(""), k = n(!1), m = n("website"), L = n(""), S = n(""), T = n(""), I = n(""), A = n(""), P = [
      { value: "cookbook", label: "Cookbook" },
      { value: "website", label: "Website" },
      { value: "person", label: "Person" },
      { value: "other", label: "Other" }
    ], z = se(() => r.value === "url" ? !!U.value.trim() : r.value === "text" ? !!s.value.trim() : !!R.value);
    function W(o) {
      o && o.name ? (m.value = ["website", "cookbook", "person", "other"].includes(o.type) ? o.type : "other", L.value = o.name || "", S.value = o.author || "", T.value = o.page || "", I.value = o.url || "", A.value = o.notes || "") : (m.value = r.value === "url" ? "website" : "cookbook", L.value = "", S.value = "", T.value = "", I.value = "", A.value = "");
    }
    J(r, () => {
      l.value = null, d.value = "", k.value = !1, W(null);
    });
    function Z(o) {
      var O;
      R.value = "", h.value = "", l.value = null, d.value = "", k.value = !1;
      const e = (O = o.target.files) == null ? void 0 : O[0];
      if (!e) return;
      if (!e.type.startsWith("image/")) {
        d.value = "Choose an image file";
        return;
      }
      M.value = e.type;
      const _ = new FileReader();
      _.onload = () => {
        h.value = String(_.result), R.value = h.value.split(",")[1];
      }, _.onerror = () => {
        d.value = "Could not read the photo";
      }, _.readAsDataURL(e);
    }
    function q(o) {
      k.value = (o == null ? void 0 : o.code) === "unavailable" || (o == null ? void 0 : o.status) === 503, d.value = (o == null ? void 0 : o.message) || "Could not import the recipe";
    }
    async function K() {
      var o;
      if (!(!z.value || t.value)) {
        t.value = !0, l.value = null, d.value = "", k.value = !1;
        try {
          const e = r.value === "photo" ? "image" : r.value, _ = e === "url" ? { url: U.value.trim() } : e === "text" ? { text: s.value.trim() } : { image_base64: R.value, mime_type: M.value };
          l.value = await y.api.post(`/api/x/core-recipe-importer/parse-${e}`, { ..._, auto_save: !1 }, { timeoutMs: re }), W((o = l.value) == null ? void 0 : o.source);
        } catch (e) {
          q(e);
        } finally {
          t.value = !1;
        }
      }
    }
    function ee() {
      const o = L.value.trim();
      if (!o) return null;
      const e = { type: m.value, name: o };
      return S.value.trim() && (e.author = S.value.trim()), m.value === "cookbook" && T.value.trim() && (e.page = T.value.trim()), (m.value === "website" || m.value === "other") && I.value.trim() && (e.url = I.value.trim()), A.value.trim() && (e.notes = A.value.trim()), e;
    }
    async function le() {
      var o;
      if (!(!l.value || c.value)) {
        c.value = !0, d.value = "";
        try {
          const e = ee(), _ = { ...l.value, language: l.value.language || ((o = y.store.household.value) == null ? void 0 : o.languages.primary) || "en" };
          (e !== null || l.value.source !== void 0) && (_.source = e);
          const O = await y.api.post("/api/recipes", _);
          y.notify({ level: "success", message: "Recipe imported" }), v("resolve", O), y.navigate(`/recipes/${O.id}`);
        } catch (e) {
          q(e);
        } finally {
          c.value = !1;
        }
      }
    }
    function te() {
      v("cancel"), y.navigate("/settings?section=core-ai-provider");
    }
    return (o, e) => {
      const _ = g("Tab"), O = g("TabList"), B = g("InputText"), N = g("TabPanel"), oe = g("Textarea"), ae = g("TabPanels"), ue = g("Tabs"), F = g("Button"), Q = g("Message"), ie = g("Select"), ne = g("Card");
      return p(), b("div", de, [
        u(ue, {
          value: r.value,
          "onUpdate:value": e[2] || (e[2] = (i) => r.value = i)
        }, {
          default: f(() => [
            u(O, null, {
              default: f(() => [
                u(_, { value: "url" }, {
                  default: f(() => [...e[9] || (e[9] = [
                    $(
                      "URL",
                      -1
                      /* CACHED */
                    )
                  ])]),
                  _: 1
                  /* STABLE */
                }),
                u(_, { value: "text" }, {
                  default: f(() => [...e[10] || (e[10] = [
                    $(
                      "Paste text",
                      -1
                      /* CACHED */
                    )
                  ])]),
                  _: 1
                  /* STABLE */
                }),
                u(_, { value: "photo" }, {
                  default: f(() => [...e[11] || (e[11] = [
                    $(
                      "Photo",
                      -1
                      /* CACHED */
                    )
                  ])]),
                  _: 1
                  /* STABLE */
                })
              ]),
              _: 1
              /* STABLE */
            }),
            u(ae, null, {
              default: f(() => [
                u(N, { value: "url" }, {
                  default: f(() => [
                    e[12] || (e[12] = a(
                      "label",
                      { for: "import-url" },
                      "Recipe URL",
                      -1
                      /* CACHED */
                    )),
                    u(B, {
                      id: "import-url",
                      modelValue: U.value,
                      "onUpdate:modelValue": e[0] || (e[0] = (i) => U.value = i),
                      type: "url",
                      fluid: "",
                      placeholder: "https://…"
                    }, null, 8, ["modelValue"])
                  ]),
                  _: 1
                  /* STABLE */
                }),
                u(N, { value: "text" }, {
                  default: f(() => [
                    e[13] || (e[13] = a(
                      "label",
                      { for: "import-text" },
                      "Recipe text",
                      -1
                      /* CACHED */
                    )),
                    u(oe, {
                      id: "import-text",
                      modelValue: s.value,
                      "onUpdate:modelValue": e[1] || (e[1] = (i) => s.value = i),
                      rows: "6",
                      fluid: ""
                    }, null, 8, ["modelValue"])
                  ]),
                  _: 1
                  /* STABLE */
                }),
                u(N, { value: "photo" }, {
                  default: f(() => [
                    e[14] || (e[14] = a(
                      "label",
                      { for: "import-photo" },
                      "Recipe photo",
                      -1
                      /* CACHED */
                    )),
                    a(
                      "input",
                      {
                        id: "import-photo",
                        type: "file",
                        accept: "image/*",
                        onChange: Z
                      },
                      null,
                      32
                      /* NEED_HYDRATION */
                    ),
                    h.value ? (p(), b("img", {
                      key: 0,
                      src: h.value,
                      alt: "Selected recipe photo",
                      class: "photo-preview"
                    }, null, 8, pe)) : x("v-if", !0)
                  ]),
                  _: 1
                  /* STABLE */
                })
              ]),
              _: 1
              /* STABLE */
            })
          ]),
          _: 1
          /* STABLE */
        }, 8, ["value"]),
        k.value ? (p(), E(Q, {
          key: 0,
          severity: "warn"
        }, {
          default: f(() => [
            e[15] || (e[15] = $(
              "AI isn’t set up yet. ",
              -1
              /* CACHED */
            )),
            u(F, {
              label: "Open AI settings",
              severity: "secondary",
              onClick: te
            })
          ]),
          _: 1
          /* STABLE */
        })) : d.value ? (p(), E(Q, {
          key: 1,
          severity: "error"
        }, {
          default: f(() => [
            $(
              C(d.value),
              1
              /* TEXT */
            )
          ]),
          _: 1
          /* STABLE */
        })) : x("v-if", !0),
        u(F, {
          label: "Extract recipe",
          icon: "pi pi-sparkles",
          loading: t.value,
          disabled: !z.value || c.value,
          onClick: K
        }, null, 8, ["loading", "disabled"]),
        l.value ? (p(), E(ne, {
          key: 2,
          class: "draft-preview"
        }, {
          title: f(() => [
            $(
              C(l.value.title),
              1
              /* TEXT */
            )
          ]),
          content: f(() => [
            l.value.description ? (p(), b(
              "p",
              me,
              C(l.value.description),
              1
              /* TEXT */
            )) : x("v-if", !0),
            a(
              "p",
              null,
              "Serves " + C(l.value.servings),
              1
              /* TEXT */
            ),
            a("fieldset", ve, [
              e[21] || (e[21] = a(
                "legend",
                null,
                "Source (optional)",
                -1
                /* CACHED */
              )),
              a("div", ce, [
                a("div", null, [
                  e[16] || (e[16] = a(
                    "label",
                    { for: "import-source-type" },
                    "Type",
                    -1
                    /* CACHED */
                  )),
                  u(ie, {
                    inputId: "import-source-type",
                    modelValue: m.value,
                    "onUpdate:modelValue": e[3] || (e[3] = (i) => m.value = i),
                    options: P,
                    optionLabel: "label",
                    optionValue: "value",
                    fluid: ""
                  }, null, 8, ["modelValue"])
                ]),
                a("div", null, [
                  e[17] || (e[17] = a(
                    "label",
                    { for: "import-source-name" },
                    "Source name",
                    -1
                    /* CACHED */
                  )),
                  u(B, {
                    id: "import-source-name",
                    modelValue: L.value,
                    "onUpdate:modelValue": e[4] || (e[4] = (i) => L.value = i),
                    placeholder: "e.g. Simple, Smitten Kitchen",
                    fluid: ""
                  }, null, 8, ["modelValue"])
                ]),
                m.value !== "person" ? (p(), b("div", fe, [
                  e[18] || (e[18] = a(
                    "label",
                    { for: "import-source-author" },
                    "Author",
                    -1
                    /* CACHED */
                  )),
                  u(B, {
                    id: "import-source-author",
                    modelValue: S.value,
                    "onUpdate:modelValue": e[5] || (e[5] = (i) => S.value = i),
                    placeholder: "Optional",
                    fluid: ""
                  }, null, 8, ["modelValue"])
                ])) : x("v-if", !0),
                m.value === "cookbook" ? (p(), b("div", ge, [
                  e[19] || (e[19] = a(
                    "label",
                    { for: "import-source-page" },
                    "Page #",
                    -1
                    /* CACHED */
                  )),
                  u(B, {
                    id: "import-source-page",
                    modelValue: T.value,
                    "onUpdate:modelValue": e[6] || (e[6] = (i) => T.value = i),
                    placeholder: "e.g. 142",
                    fluid: ""
                  }, null, 8, ["modelValue"])
                ])) : x("v-if", !0),
                m.value === "website" || m.value === "other" ? (p(), b("div", ye, [
                  e[20] || (e[20] = a(
                    "label",
                    { for: "import-source-url" },
                    "URL",
                    -1
                    /* CACHED */
                  )),
                  u(B, {
                    id: "import-source-url",
                    modelValue: I.value,
                    "onUpdate:modelValue": e[7] || (e[7] = (i) => I.value = i),
                    type: "url",
                    placeholder: "https://…",
                    fluid: ""
                  }, null, 8, ["modelValue"])
                ])) : x("v-if", !0)
              ])
            ]),
            e[22] || (e[22] = a(
              "h3",
              null,
              "Ingredients",
              -1
              /* CACHED */
            )),
            a("ul", null, [
              (p(!0), b(
                j,
                null,
                G(l.value.ingredients, (i, D) => (p(), b(
                  "li",
                  { key: D },
                  C(i.quantity) + " " + C(i.unit) + " " + C(i.name),
                  1
                  /* TEXT */
                ))),
                128
                /* KEYED_FRAGMENT */
              ))
            ]),
            e[23] || (e[23] = a(
              "h3",
              null,
              "Instructions",
              -1
              /* CACHED */
            )),
            a("ol", null, [
              (p(!0), b(
                j,
                null,
                G(l.value.steps, (i, D) => (p(), b(
                  "li",
                  { key: D },
                  C(i.instruction || i.text),
                  1
                  /* TEXT */
                ))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ]),
          _: 1
          /* STABLE */
        })) : x("v-if", !0),
        a("div", _e, [
          u(F, {
            label: "Cancel",
            severity: "secondary",
            disabled: c.value,
            onClick: e[8] || (e[8] = (i) => v("cancel"))
          }, null, 8, ["disabled"]),
          l.value ? (p(), E(F, {
            key: 0,
            label: "Save recipe",
            icon: "pi pi-check",
            loading: c.value,
            onClick: le
          }, null, 8, ["loading"])) : x("v-if", !0)
        ])
      ]);
    };
  }
}), Y = (V, w) => {
  const v = V.__vccOpts || V;
  for (const [y, r] of w)
    v[y] = r;
  return v;
}, be = /* @__PURE__ */ Y(ke, [["__scopeId", "data-v-04fc4e80"]]), xe = {
  key: 0,
  class: "plugin-inline-settings"
}, Ve = { class: "settings-grid" }, Se = { class: "settings-actions" }, Te = /* @__PURE__ */ H({
  inheritAttrs: !1,
  __name: "ImporterPluginSettings",
  props: {
    context: {}
  },
  setup(V) {
    const w = X(), v = n(!1), y = n(!1), r = n(""), U = n(["default"]), s = n({
      url_model_key: "default",
      text_model_key: "default",
      image_model_key: "default"
    });
    function R(l) {
      const t = U.value.length ? U.value : ["default"], c = t.map((d) => ({ value: d, label: d }));
      return l && !t.includes(l) && c.unshift({ value: l, label: `${l} (missing — uses default)` }), c;
    }
    async function M() {
      r.value = "";
      try {
        const [l, t] = await Promise.all([
          w.api.get("/api/x/core-ai-provider/settings").catch(() => ({ models: { default: "gemini-3.8-flash" } })),
          w.api.get("/api/plugins/core-recipe-importer/config")
        ]), c = l != null && l.model_classes && typeof l.model_classes == "object" ? l.model_classes : {}, d = l != null && l.models && typeof l.models == "object" ? Object.keys(l.models).filter((k) => k === "default" || (c[k] || "llm") === "llm") : ["default"];
        U.value = d.length ? d : ["default"], s.value = {
          url_model_key: (t == null ? void 0 : t.url_model_key) || "default",
          text_model_key: (t == null ? void 0 : t.text_model_key) || "default",
          image_model_key: (t == null ? void 0 : t.image_model_key) || "default"
        };
      } catch (l) {
        r.value = (l == null ? void 0 : l.message) || "Failed to load importer settings";
      }
    }
    J(v, (l) => {
      l && M();
    });
    async function h() {
      if (!y.value) {
        y.value = !0, r.value = "";
        try {
          const l = await w.api.put("/api/plugins/core-recipe-importer/config", { ...s.value });
          s.value = {
            url_model_key: (l == null ? void 0 : l.url_model_key) || s.value.url_model_key,
            text_model_key: (l == null ? void 0 : l.text_model_key) || s.value.text_model_key,
            image_model_key: (l == null ? void 0 : l.image_model_key) || s.value.image_model_key
          }, w.notify({ level: "success", message: "Recipe importer settings updated." });
        } catch (l) {
          r.value = (l == null ? void 0 : l.message) || "Failed to save importer settings";
        } finally {
          y.value = !1;
        }
      }
    }
    return (l, t) => {
      var m, L, S, T, I, A;
      const c = g("Button"), d = g("Message"), k = g("Select");
      return ((L = (m = V.context) == null ? void 0 : m.plugin) == null ? void 0 : L.id) === "core-recipe-importer" ? (p(), b(
        j,
        { key: 0 },
        [
          u(c, {
            label: v.value ? "Close Settings" : "Settings",
            icon: v.value ? "pi pi-chevron-up" : "pi pi-cog",
            size: "small",
            outlined: !v.value,
            disabled: ((T = (S = V.context) == null ? void 0 : S.plugin) == null ? void 0 : T.state) !== "active",
            class: "btn-importer-settings-toggle",
            onClick: t[0] || (t[0] = (P) => v.value = !v.value)
          }, null, 8, ["label", "icon", "outlined", "disabled"]),
          v.value && ((A = (I = V.context) == null ? void 0 : I.plugin) == null ? void 0 : A.state) === "active" ? (p(), b("div", xe, [
            r.value ? (p(), E(d, {
              key: 0,
              severity: "error"
            }, {
              default: f(() => [
                $(
                  C(r.value),
                  1
                  /* TEXT */
                )
              ]),
              _: 1
              /* STABLE */
            })) : x("v-if", !0),
            a("div", Ve, [
              a("div", null, [
                t[4] || (t[4] = a(
                  "label",
                  { for: "importer-url-model-key" },
                  "URL import model key",
                  -1
                  /* CACHED */
                )),
                u(k, {
                  inputId: "importer-url-model-key",
                  "aria-label": "URL import model key",
                  modelValue: s.value.url_model_key,
                  "onUpdate:modelValue": t[1] || (t[1] = (P) => s.value.url_model_key = P),
                  options: R(s.value.url_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ]),
              a("div", null, [
                t[5] || (t[5] = a(
                  "label",
                  { for: "importer-text-model-key" },
                  "Text import model key",
                  -1
                  /* CACHED */
                )),
                u(k, {
                  inputId: "importer-text-model-key",
                  "aria-label": "Text import model key",
                  modelValue: s.value.text_model_key,
                  "onUpdate:modelValue": t[2] || (t[2] = (P) => s.value.text_model_key = P),
                  options: R(s.value.text_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ]),
              a("div", null, [
                t[6] || (t[6] = a(
                  "label",
                  { for: "importer-image-model-key" },
                  "Image / OCR import model key",
                  -1
                  /* CACHED */
                )),
                u(k, {
                  inputId: "importer-image-model-key",
                  "aria-label": "Image / OCR import model key",
                  modelValue: s.value.image_model_key,
                  "onUpdate:modelValue": t[3] || (t[3] = (P) => s.value.image_model_key = P),
                  options: R(s.value.image_model_key),
                  optionLabel: "label",
                  optionValue: "value",
                  fluid: ""
                }, null, 8, ["modelValue", "options"])
              ])
            ]),
            a("div", Se, [
              u(c, {
                label: "Save Settings",
                icon: "pi pi-check",
                size: "small",
                loading: y.value,
                onClick: h
              }, null, 8, ["loading"])
            ])
          ])) : x("v-if", !0)
        ],
        64
        /* STABLE_FRAGMENT */
      )) : x("v-if", !0);
    };
  }
}), Ie = /* @__PURE__ */ Y(Te, [["__scopeId", "data-v-1778c0a4"]]);
function Ue(V) {
  V.intent.provider({
    hub: "recipe:create",
    id: "ai-import",
    kind: "ui",
    title: "Import with AI…",
    icon: "sparkles",
    order: 15,
    component: be
  }), V.slot("plugin_manager.plugin.actions", Ie, { order: 10 });
}
export {
  be as ImportRecipeDialog,
  Ie as ImporterPluginSettings,
  Ue as default
};
