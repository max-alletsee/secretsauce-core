import { describe, it, expect, beforeEach } from 'vitest'
import {
  readSortPrefs, writeSortPrefs, sortMenuEntries, enabledSortOptions, activeSortId, setSortOptionEnabled, moveSortOption,
} from '../../../secretsauce/plugins/core/core-recipes/ui/src/sortPreferences'

const opt = (id: string) => ({ id, label: id, sort: id })
const registered = ['title', 'newest', 'top-rated', 'random'].map(opt)
const ids = (options: { id: string }[]) => options.map(o => o.id)

beforeEach(() => localStorage.clear())

describe('recipe sort preferences', () => {
  it('reads defaults and drops malformed stored values', () => {
    expect(readSortPrefs()).toEqual({ order: [], hidden: [] })
    localStorage.setItem('secretsauce:recipe_sort_prefs', '{not json')
    expect(readSortPrefs()).toEqual({ order: [], hidden: [] })
    localStorage.setItem('secretsauce:recipe_sort_prefs', JSON.stringify({ order: ['a', 3, 'a', 'b'], hidden: 'x' }))
    expect(readSortPrefs()).toEqual({ order: ['a', 'b'], hidden: [] })
    expect(writeSortPrefs({ order: ['b'], hidden: ['b'] })).toEqual({ order: ['b'], hidden: ['b'] })
    expect(readSortPrefs()).toEqual({ order: ['b'], hidden: ['b'] })
  })

  it('orders the saved options first, then new ones in registry order, keeping saved entries of missing options', () => {
    const prefs = { order: ['random', 'gone', 'title'], hidden: ['gone', 'newest'] }
    expect(sortMenuEntries(registered, prefs).map(e => [e.option.id, e.enabled])).toEqual([
      ['random', true], ['title', true], ['newest', false], ['top-rated', true],
    ])
    expect(ids(enabledSortOptions(registered, prefs))).toEqual(['random', 'title', 'top-rated'])
  })

  it('falls back to the first registered option when every registered option is off', () => {
    expect(ids(enabledSortOptions(registered, { order: [], hidden: ids(registered) }))).toEqual(['title'])
    expect(enabledSortOptions([], { order: [], hidden: [] })).toEqual([])
  })

  it('uses the saved sort while it is on the menu, else the first option', () => {
    const menu = ['newest', 'random'].map(opt)
    expect(activeSortId(menu, 'random')).toBe('random')
    expect(activeSortId(menu, 'top-rated')).toBe('newest')
    expect(activeSortId(menu, null)).toBe('newest')
    expect(activeSortId([], 'random')).toBeNull()
  })

  it('switches options on and off but never the last one on', () => {
    let prefs = { order: [], hidden: [] as string[] }
    for (const id of ['title', 'newest', 'top-rated']) prefs = setSortOptionEnabled(prefs, registered, id, false)
    expect(prefs.hidden).toEqual(['title', 'newest', 'top-rated'])
    expect(setSortOptionEnabled(prefs, registered, 'random', false)).toBe(prefs)
    prefs = setSortOptionEnabled(prefs, registered, 'newest', true)
    expect(prefs.hidden).toEqual(['title', 'top-rated'])
  })

  it('moves an option past its visible neighbour and keeps missing options in place', () => {
    const prefs = { order: ['random', 'gone', 'title'], hidden: [] }
    expect(moveSortOption(prefs, registered, 'title', -1).order).toEqual(['title', 'gone', 'random', 'newest', 'top-rated'])
    expect(moveSortOption(prefs, registered, 'random', 1).order).toEqual(['title', 'gone', 'random', 'newest', 'top-rated'])
    expect(moveSortOption(prefs, registered, 'random', -1)).toBe(prefs)
    expect(moveSortOption(prefs, registered, 'top-rated', 1)).toBe(prefs)
  })
})
