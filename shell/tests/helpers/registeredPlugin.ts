import { defineComponent, h, resolveComponent } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { IntentTrigger, Slot } from '@secretsauce/ui'
import { pluginHarness } from './pluginHarness'
import { mountWithUi } from './mountWithUi'
import activateRecipes from '../../../secretsauce/plugins/core/core-recipes/ui/src/index'
import SettingsPage from '../../src/pages/SettingsPage.vue'
import { registerShellSettings } from '../../src/settings'

/** Mount the real registry consumer, never the plugin's unwrapped implementation. */
export function registeredIntent(activate: (ss: any) => void, pluginId: string, api: any, hub: string, context: any = {}) {
  const harness = pluginHarness(api)
  if (hub.startsWith('recipe:')) activateRecipes(harness.ss('core-recipes'))
  activate(harness.ss(pluginId))
  const wrapper = mountWithUi(IntentTrigger, { props: { hub, context }, attachTo: document.body, global: { provide: harness.provide, plugins: [harness.pinia] } })
  return { harness, wrapper }
}
export function registeredSlot(activate: (ss: any) => void, pluginId: string, api: any, name: string, context: any = {}) {
  const harness = pluginHarness(api)
  activate(harness.ss(pluginId))
  const wrapper = mountWithUi(Slot, { props: { name, context }, attachTo: document.body, global: { provide: harness.provide, plugins: [harness.pinia] } })
  return { harness, wrapper }
}
/** `alsoActivate` activates further plugins, e.g. one that adds sort options to the routed page. */
export async function registeredRoute(activate: (ss: any) => void, pluginId: string, api: any, path: string, alsoActivate: [(ss: any) => void, string][] = []) {
  const harness = pluginHarness(api)
  activate(harness.ss(pluginId))
  for (const [other, otherId] of alsoActivate) other(harness.ss(otherId))
  if (path.startsWith('/settings')) {
    const section = harness.settings.getSections().find(section => section.pluginId === pluginId)
    registerShellSettings(harness.settings)
    harness.router.addRoute({ path: '/settings', component: SettingsPage })
    if (!path.includes('?') && section) path += `?section=${section.id}`
  }
  await harness.router.push(path)
  await harness.router.isReady()
  const { RouterView } = await import('vue-router')
  const wrapper = mountWithUi(defineComponent({ setup: () => () => h('div', [h(resolveComponent('ConfirmDialog')), h(RouterView)]) }), { attachTo: document.body, global: { provide: harness.provide, plugins: [harness.pinia, harness.router] } })
  await flushPromises()
  return { harness, wrapper }
}
export async function openProvider(wrapper: any, label: string) {
  await wrapper.find('button.ss-intent-trigger').trigger('click')
  await flushPromises()
  const item = Array.from(document.querySelectorAll<HTMLElement>('[role=menuitem]')).find(item => item.textContent?.includes(label))
  if (item) { item.querySelector<HTMLElement>('a')!.click(); await flushPromises() }
}
export async function clickButton(label: string, root: ParentNode = document) {
  await flushPromises()
  const button = Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(button => button.textContent?.trim() === label || button.getAttribute('aria-label') === label)
  if (!button) throw new Error(`Missing button: ${label}`)
  button.click()
  await flushPromises()
}
export const testMember = { id: 'member-1', revision: 1, name: 'Ann', avatar_color: null, serving_ratio: 1, dietary_restrictions: [], allergies: [], disliked_ingredients: [], favorite_cuisines: [], preferred_language: 'en' }
export const recipeDraft = { title: 'Chocolate cake', description: 'A rich cake', servings: 6, prep_time_minutes: 10, cook_time_minutes: 30, language: 'en', tags: ['cake'], ingredients: [{ name: 'Cocoa', quantity: 100, quantity_max: null, unit: 'g', raw_text: '100g cocoa' }], steps: [{ instruction: 'Mix and bake' }] }
// Fields checked against RecipesRepo serialization and the real importer/translator routes.
export const savedRecipe = { ...recipeDraft, id: 'cake_en', group_id: 'cake', revision: 1, origin: 'manual', created_at: '2026-09-28T12:00:00Z', updated_at: '2026-09-28T12:00:00Z', languages: ['en'], attributes: {}, ingredients: [{ ...recipeDraft.ingredients[0], id: 'ingredient-1', order: 0, notes: null }], steps: [{ ...recipeDraft.steps[0], id: 'step-1', order: 0, timer_minutes: null }] }
// Shape recorded from a real GET /api/recipes?sort=-core-ratings.score response (RecipesRepo.list_recipes).
export const listedRecipe = { id: 'cake_en', group_id: 'cake', language: 'en', revision: 1, title: 'Chocolate cake', description: 'A rich cake', ingredients: [{ name: 'Cocoa', quantity: 100, unit: 'g', raw_text: '100g cocoa', quantity_max: null }], steps: [{ instruction: 'Mix and bake' }], servings: 6, yield_text: null, prep_time_minutes: 10, cook_time_minutes: 30, total_time_minutes: null, tags: ['cake'], source: null, created_at: '2026-09-28T12:00:00Z', updated_at: '2026-09-28T12:00:00Z', actor_member_id: null, origin: 'member', times_cooked: 1, last_cooked: '2026-12-01', cover_asset_id: null as string | null, attributes: {} as Record<string, number | string | null>, languages: ['en'] }
/** A fake GET /api/recipes that pages like the real route: `ordered(params)` returns the whole list in server order. */
export function recipeListApi(ordered: (params: any) => any[], other: Record<string, any> = {}) {
  const listCalls: any[] = [], assetCalls: any[] = []
  const api = { get: async (path: string, params: any = {}) => {
    if (path === '/api/recipes') {
      listCalls.push(params)
      const all = ordered(params), offset = params.offset ?? 0, limit = params.limit ?? 50
      return { items: all.slice(offset, offset + limit), total: all.length, limit, offset }
    }
    if (path === '/api/assets') { assetCalls.push(params); return [] }
    if (path === '/api/recipes/tags' || path === '/api/recipes/sources') return { items: [] }
    if (path === '/api/x/core-shortlist') return []
    if (path in other) return other[path]
    throw new Error(`Unexpected GET ${path}`)
  } }
  return { api, listCalls, assetCalls }
}
