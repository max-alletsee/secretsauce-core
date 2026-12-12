import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { createRouteRegistry } from './routes'
import { createSlotRegistry } from './slots'
import { createIntentRegistry } from './intents'
import { createI18nRegistry } from './i18n'
import { createSortRegistry } from './sorts'

describe('Shell Registries', () => {
  it('replaces route with same path when registered with lower order', () => {
    const reg = createRouteRegistry()
    const CompCore = defineComponent({ render: () => h('div', 'Core') })
    const CompCustom = defineComponent({ render: () => h('div', 'Custom') })

    reg.register('core-recipes', { path: '/recipes', component: CompCore, order: 100 })
    expect(reg.getRoutes()[0].component).toBe(CompCore)

    // Higher priority (lower order number) replaces it
    reg.register('my-plugin', { path: '/recipes', component: CompCustom, order: 50 })
    expect(reg.getRoutes()).toHaveLength(1)
    expect(reg.getRoutes()[0].component).toBe(CompCustom)

    // Unregistering my-plugin restores core-recipes
    reg.unregister('my-plugin')
    expect(reg.getRoutes()).toHaveLength(1)
    expect(reg.getRoutes()[0].component).toBe(CompCore)
  })

  it('dynamically adds routes to bound router', () => {
    const added: any[] = []
    const removed: string[] = []
    const mockRouter: any = {
      hasRoute: (name: string) => added.some((r) => r.name === name),
      addRoute: (r: any) => added.push(r),
      removeRoute: (name: string) => {
        removed.push(name)
        const idx = added.findIndex((r) => r.name === name)
        if (idx !== -1) added.splice(idx, 1)
      },
    }

    const reg = createRouteRegistry()
    reg.bindRouter(mockRouter)

    const Comp = defineComponent({ render: () => h('div', 'Test') })
    reg.register('core-recipes', { path: '/recipes', component: Comp })

    expect(added).toHaveLength(1)
    expect(added[0].path).toBe('/recipes')

    reg.unregister('core-recipes')
    expect(removed).toContain('/recipes')
    expect(added).toHaveLength(0)
  })

  it('holds intent providers until hub is registered', () => {
    const reg = createIntentRegistry()
    reg.registerProvider('plugin-a', {
      hub: 'recipe:create',
      id: 'import-url',
      title: 'Import',
      order: 10,
      kind: 'headless',
      execute: () => undefined,
    })
    expect(reg.getProviders('recipe:create')).toHaveLength(0)

    reg.registerHub({ id: 'recipe:create', title: 'Create Recipe' })
    expect(reg.getProviders('recipe:create')).toHaveLength(1)
  })

  it.each([
    { kind: undefined, execute: () => {} },
    { kind: 'unknown', execute: () => {} },
    { kind: 'ui' },
    { kind: 'headless' },
  ])('rejects an invalid intent provider shape: %j', (shape) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const reg = createIntentRegistry()
      reg.registerHub({ id: 'recipe:create', title: 'Create' })
      reg.registerProvider('broken-plugin', { hub: 'recipe:create', id: 'broken-provider', title: 'Broken', order: 1, ...shape } as any)
      expect(reg.getProviders('recipe:create')).toEqual([])
      expect(error.mock.calls.flat().join(' ')).toContain('broken-plugin')
      expect(error.mock.calls.flat().join(' ')).toContain('broken-provider')
    } finally { error.mockRestore() }
  })

  it('translates messages with {param} placeholders', () => {
    const i18n = createI18nRegistry()
    i18n.add('de', { welcome: 'Willkommen, {name}!' })
    expect(i18n.t('welcome', { name: 'Alice' }, 'de')).toBe('Willkommen, Alice!')
  })

  it('lists sort options per list by order, then registration order', () => {
    const reg = createSortRegistry()
    reg.register('core-recipes', 'recipe.list', { id: 'title', label: 'Title', sort: 'title', order: 10 })
    reg.register('core-recipes', 'recipe.list', { id: 'random', label: 'Random', sort: 'random:{seed}', order: 80 })
    reg.register('core-ratings', 'recipe.list', { id: 'top-rated', label: 'Top rated', sort: '-core-ratings.score', order: 60 })
    reg.register('core-ratings', 'recipe.list', { id: 'late', label: 'Late', sort: 'title' })
    reg.register('other', 'member.list', { id: 'name', label: 'Name', sort: 'name' })

    expect(reg.getOptions('recipe.list').map(o => [o.pluginId, o.id, o.order])).toEqual([
      ['core-recipes', 'title', 10],
      ['core-ratings', 'late', 50],
      ['core-ratings', 'top-rated', 60],
      ['core-recipes', 'random', 80],
    ])
    expect(reg.getOptions('member.list').map(o => o.id)).toEqual(['name'])
    expect(reg.getOptions('unknown')).toEqual([])

    reg.unregister('core-ratings')
    expect(reg.getOptions('recipe.list').map(o => o.id)).toEqual(['title', 'random'])
  })

  it('ignores invalid and duplicate sort options with a diagnostic', () => {
    const diagnostic = vi.spyOn(console, 'error').mockImplementation(() => {})
    const reg = createSortRegistry()
    reg.register('a', 'recipe.list', { id: 'title', label: 'Title', sort: 'title' })
    reg.register('b', 'recipe.list', { id: 'title', label: 'Other title', sort: '-title' })
    reg.register('b', 'recipe.list', { id: '', label: 'No id', sort: 'title' } as any)
    reg.register('b', 'recipe.list', { id: 'no-sort', label: 'No sort' } as any)
    reg.register('b', 'recipe.list', { id: 'no-label', sort: 'title' } as any)
    reg.register('b', 'recipe.list', { id: 'bad-hint', label: 'Bad hint', sort: 'title', hint: 'nope' } as any)

    expect(reg.getOptions('recipe.list').map(o => [o.pluginId, o.label])).toEqual([['a', 'Title']])
    expect(diagnostic).toHaveBeenCalledTimes(5)
    diagnostic.mockRestore()
  })
})
