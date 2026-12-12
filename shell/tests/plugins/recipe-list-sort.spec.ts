import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import activate from '../../../secretsauce/plugins/core/core-recipes/ui/src/index'
import { registeredRoute, listedRecipe, recipeListApi } from '../helpers/registeredPlugin'

const wrappers: VueWrapper[] = []
beforeEach(() => { localStorage.clear(); sessionStorage.clear() })
afterEach(() => { vi.useRealTimers(); wrappers.splice(0).forEach(w => w.unmount()); document.body.innerHTML = '' })

const recipe = (n: number, extra: Partial<typeof listedRecipe> = {}) =>
  ({ ...listedRecipe, id: `r${n}_en`, group_id: `r${n}`, title: `Recipe ${String(n).padStart(3, '0')}`, ...extra })

async function openSortMenu() {
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('[role=option]'))
  // A menu still closing from the last Escape would toggle shut on another click.
  if (options().length) return options()
  document.querySelector<HTMLElement>('#recipe-sort')!.click()
  await flushPromises()
  return options()
}
async function sortMenuLabels() {
  const labels = (await openSortMenu()).map(option => option.textContent?.trim())
  document.querySelector<HTMLElement>('#recipe-sort')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  return labels
}
async function pickSort(label: string) {
  const option = (await openSortMenu()).find(o => o.textContent?.trim() === label)
  if (!option) throw new Error(`Missing sort option: ${label}`)
  option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  option.click()
  await flushPromises()
}
const shownSort = () => document.querySelector('#recipe-sort')?.textContent?.trim()
const titles = (wrapper: VueWrapper) => wrapper.findAll('.recipe-card h3').map(h => h.text())
const hints = (wrapper: VueWrapper) => wrapper.findAll('.recipe-card').map(card => card.find('.sort-hint').exists() ? card.find('.sort-hint').text() : null)

describe('recipe list sorting (API boundary double)', () => {
  it('loads every page of the active sort and keeps the server order', async () => {
    const serverOrder = Array.from({ length: 201 }, (_, n) => recipe(200 - n))
    const { api, listCalls } = recipeListApi(() => serverOrder)
    const { wrapper } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)

    expect(listCalls).toEqual([0, 200].map(offset => ({ q: '', sort: 'title', limit: 200, offset })))
    expect(wrapper.findAll('.recipe-card')).toHaveLength(201)
    expect(titles(wrapper).slice(0, 2)).toEqual(['Recipe 200', 'Recipe 199'])
  }, 20_000)

  it('offers the built-in sorts, sends the chosen one and remembers it on this device', async () => {
    const { api, listCalls } = recipeListApi(() => [recipe(1)])
    const first = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(first.wrapper)
    expect(shownSort()).toBe('Title (A–Z)')
    expect(await sortMenuLabels()).toEqual([
      'Title (A–Z)', 'Newest first', 'Oldest first', 'Most cooked', 'Not cooked lately', 'Prep time', 'Random',
    ])

    const expected = { 'Newest first': '-added_at', 'Oldest first': 'added_at', 'Prep time': 'prep_time_minutes', 'Not cooked lately': 'last_cooked', 'Most cooked': '-times_cooked,-last_cooked' }
    for (const [label, sort] of Object.entries(expected)) {
      await pickSort(label)
      expect(listCalls.at(-1)).toEqual({ q: '', sort, limit: 200, offset: 0 })
    }
    expect(localStorage.getItem('secretsauce:recipe_sort')).toBe('most-cooked')

    first.wrapper.unmount(); document.body.innerHTML = ''
    listCalls.splice(0)
    const second = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(second.wrapper)
    expect(listCalls).toEqual([{ q: '', sort: '-times_cooked,-last_cooked', limit: 200, offset: 0 }])
    expect(shownSort()).toBe('Most cooked')
  })

  it('shows the value a cooked-based sort orders by on each card', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 12, 9, 30))
    const items = [
      recipe(1, { times_cooked: 12, last_cooked: '2026-09-10' }),
      recipe(2, { times_cooked: 1, last_cooked: '2026-12-11' }),
      recipe(3, { times_cooked: 2, last_cooked: '2026-12-20' }),
      recipe(4, { times_cooked: 0, last_cooked: null }),
    ]
    const { api } = recipeListApi(() => items)
    const { wrapper } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)
    expect(hints(wrapper)).toEqual([null, null, null, null])

    await pickSort('Most cooked')
    expect(hints(wrapper)).toEqual(['Cooked 12×', 'Cooked 1×', 'Cooked 2×', 'Never cooked'])
    await pickSort('Not cooked lately')
    expect(hints(wrapper)).toEqual(['Last cooked 3 months ago', 'Last cooked yesterday', 'Last cooked today', 'Never cooked'])
  })

  it('orders by best match while searching and returns to the saved sort afterwards', async () => {
    localStorage.setItem('secretsauce:recipe_sort', 'most-cooked')
    const { api, listCalls } = recipeListApi(() => [recipe(1)])
    const { wrapper } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)

    await wrapper.find('input[type=search]').setValue('soup')
    await flushPromises()
    expect(listCalls.at(-1)).toEqual({ q: 'soup', sort: 'relevance', limit: 200, offset: 0 })
    expect(shownSort()).toBe('Best match')
    expect((await sortMenuLabels())[0]).toBe('Best match')

    await pickSort('Prep time')
    expect(listCalls.at(-1)).toEqual({ q: 'soup', sort: 'prep_time_minutes', limit: 200, offset: 0 })
    expect(localStorage.getItem('secretsauce:recipe_sort')).toBe('most-cooked')

    await wrapper.find('input[type=search]').setValue('')
    await flushPromises()
    expect(listCalls.at(-1)).toEqual({ q: '', sort: '-times_cooked,-last_cooked', limit: 200, offset: 0 })
    expect(shownSort()).toBe('Most cooked')
    expect(await sortMenuLabels()).not.toContain('Best match')
  })

  it('keeps a sort picked during a search while the search is refined', async () => {
    const { api, listCalls } = recipeListApi(() => [recipe(1)])
    const { wrapper } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)
    await wrapper.find('input[type=search]').setValue('sou')
    await flushPromises()
    await pickSort('Prep time')

    await wrapper.find('input[type=search]').setValue('soup')
    await flushPromises()
    expect(listCalls.at(-1)).toEqual({ q: 'soup', sort: 'prep_time_minutes', limit: 200, offset: 0 })
    expect(shownSort()).toBe('Prep time')
  })

  it('keeps a random order for the session until shuffled', async () => {
    const { api, listCalls } = recipeListApi(() => [recipe(1)])
    const first = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(first.wrapper)
    expect(first.wrapper.find('button[aria-label="Shuffle"]').exists()).toBe(false)

    await pickSort('Random')
    const seeded = listCalls.at(-1).sort
    expect(seeded).toMatch(/^random:\d+$/)

    first.wrapper.unmount(); document.body.innerHTML = ''
    const second = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(second.wrapper)
    expect(listCalls.at(-1).sort).toBe(seeded)

    await second.wrapper.find('button[aria-label="Shuffle"]').trigger('click')
    await flushPromises()
    expect(listCalls.at(-1).sort).toMatch(/^random:\d+$/)
    expect(listCalls.at(-1).sort).not.toBe(seeded)
  })

  it('reloads a cooked-based sort when the timeline changes', async () => {
    const { api, listCalls } = recipeListApi(() => [recipe(1)])
    const { wrapper, harness } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)
    const event = { kind: 'event', seq: 5, name: 'timeline:updated', entity_type: 'timeline', entity_id: 't1', revision: 2, actor_member_id: null, origin: 'member', created_at: '2026-12-12T10:00:00Z' }

    harness.emitStream('timeline:updated', event)
    await flushPromises()
    expect(listCalls).toHaveLength(1)

    await pickSort('Most cooked')
    const calls = listCalls.length
    harness.emitStream('timeline:updated', event)
    await flushPromises()
    expect(listCalls).toHaveLength(calls + 1)
  })

  it('takes covers from the list instead of asking for each recipe', async () => {
    const { api, assetCalls } = recipeListApi(() => [recipe(1, { cover_asset_id: 'asset-9' }), recipe(2)])
    const { wrapper } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)
    expect(assetCalls).toEqual([])
    expect(wrapper.findAll('.cover-image img').map(img => img.attributes('src'))).toEqual(['/api/assets/asset-9/file'])
  })

  it('builds the menu from this device\'s sort settings', async () => {
    localStorage.setItem('secretsauce:recipe_sort_prefs', JSON.stringify({ order: ['most-cooked', 'title'], hidden: ['prep-time', 'random'] }))
    localStorage.setItem('secretsauce:recipe_sort', 'prep-time')
    const { api, listCalls } = recipeListApi(() => [recipe(1)])
    const { wrapper } = await registeredRoute(activate, 'core-recipes', api, '/recipes')
    wrappers.push(wrapper)

    expect(await sortMenuLabels()).toEqual(['Most cooked', 'Title (A–Z)', 'Newest first', 'Oldest first', 'Not cooked lately'])
    expect(listCalls).toEqual([{ q: '', sort: '-times_cooked,-last_cooked', limit: 200, offset: 0 }])
    expect(shownSort()).toBe('Most cooked')
    expect(localStorage.getItem('secretsauce:recipe_sort')).toBe('prep-time')
  })
})

describe('Recipe Sorting settings (API boundary double)', () => {
  const settingsRow = (label: string) => Array.from(document.querySelectorAll<HTMLElement>('.sort-option-row')).find(row => row.textContent?.includes(label))!

  it('switches sort options off per device but always keeps one on', async () => {
    const { api } = recipeListApi(() => [recipe(1)])
    const { wrapper, harness } = await registeredRoute(activate, 'core-recipes', api, '/settings?section=recipe-sorting')
    wrappers.push(wrapper)
    expect(wrapper.text()).toContain('Recipe Sorting')
    const labels = ['Title (A–Z)', 'Newest first', 'Oldest first', 'Most cooked', 'Not cooked lately', 'Prep time', 'Random']
    expect(wrapper.findAll('.sort-option-row .sort-option-label').map(l => l.text())).toEqual(labels)

    for (const id of ['title', 'newest', 'oldest', 'most-cooked', 'not-cooked-lately', 'prep-time']) {
      await wrapper.find(`input#sort-option-${id}`).setValue(false)
      await flushPromises()
    }
    expect(JSON.parse(localStorage.getItem('secretsauce:recipe_sort_prefs')!).hidden).toEqual(['title', 'newest', 'oldest', 'most-cooked', 'not-cooked-lately', 'prep-time'])
    expect((wrapper.find('input#sort-option-random').element as HTMLInputElement).disabled).toBe(true)
    expect(settingsRow('Random').textContent).toContain('At least one sort option stays on')

    await wrapper.find('input#sort-option-prep-time').setValue(true)
    await flushPromises()
    expect((wrapper.find('input#sort-option-random').element as HTMLInputElement).disabled).toBe(false)

    await harness.router.push('/recipes')
    await flushPromises()
    expect(await sortMenuLabels()).toEqual(['Prep time', 'Random'])
  })

  it('reorders the sort menu', async () => {
    const { api } = recipeListApi(() => [recipe(1)])
    const { wrapper, harness } = await registeredRoute(activate, 'core-recipes', api, '/settings?section=recipe-sorting')
    wrappers.push(wrapper)
    expect((wrapper.find('button[aria-label="Move Title (A–Z) up"]').element as HTMLButtonElement).disabled).toBe(true)
    expect((wrapper.find('button[aria-label="Move Random down"]').element as HTMLButtonElement).disabled).toBe(true)

    for (let i = 0; i < 3; i++) {
      await wrapper.find('button[aria-label="Move Most cooked up"]').trigger('click')
      await flushPromises()
    }
    await wrapper.find('button[aria-label="Move Title (A–Z) down"]').trigger('click')
    await flushPromises()
    const order = ['Most cooked', 'Newest first', 'Title (A–Z)', 'Oldest first', 'Not cooked lately', 'Prep time', 'Random']
    expect(wrapper.findAll('.sort-option-row .sort-option-label').map(l => l.text())).toEqual(order)

    await harness.router.push('/recipes')
    await flushPromises()
    expect(await sortMenuLabels()).toEqual(order)
    expect(shownSort()).toBe('Most cooked')
  })
})
