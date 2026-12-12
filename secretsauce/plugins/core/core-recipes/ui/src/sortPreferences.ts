export const RECIPE_SORT_PREFS_KEY = 'secretsauce:recipe_sort_prefs'

/** This device's sort menu: `order` lists option ids, `hidden` the ones switched off. */
export interface RecipeSortPrefs {
  order: string[]
  hidden: string[]
}

interface HasId { id: string }

function stringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return [...new Set(raw.filter((entry): entry is string => typeof entry === 'string' && entry !== ''))]
}

function normalizePrefs(raw: unknown): RecipeSortPrefs {
  if (!raw || typeof raw !== 'object') return { order: [], hidden: [] }
  const obj = raw as Record<string, unknown>
  return { order: stringList(obj.order), hidden: stringList(obj.hidden) }
}

export function readSortPrefs(): RecipeSortPrefs {
  try {
    const raw = localStorage.getItem(RECIPE_SORT_PREFS_KEY)
    return raw ? normalizePrefs(JSON.parse(raw)) : { order: [], hidden: [] }
  } catch {
    return { order: [], hidden: [] }
  }
}

export function writeSortPrefs(prefs: RecipeSortPrefs): RecipeSortPrefs {
  const normalized = normalizePrefs(prefs)
  try {
    localStorage.setItem(RECIPE_SORT_PREFS_KEY, JSON.stringify(normalized))
  } catch {
    // Device storage is optional.
  }
  return normalized
}

/** Saved order first (including options not registered right now), then newly seen options. */
function fullOrder(prefs: RecipeSortPrefs, registered: HasId[]): string[] {
  return [...prefs.order, ...registered.map(o => o.id).filter(id => !prefs.order.includes(id))]
}

/** Every registered option in this device's order, with whether it is switched on. */
export function sortMenuEntries<T extends HasId>(registered: T[], prefs: RecipeSortPrefs): { option: T; enabled: boolean }[] {
  const byId = new Map(registered.map(o => [o.id, o]))
  return fullOrder(prefs, registered)
    .filter(id => byId.has(id))
    .map(id => ({ option: byId.get(id)!, enabled: !prefs.hidden.includes(id) }))
}

/** The options the sort menu shows. Never empty while anything is registered. */
export function enabledSortOptions<T extends HasId>(registered: T[], prefs: RecipeSortPrefs): T[] {
  const enabled = sortMenuEntries(registered, prefs).filter(e => e.enabled).map(e => e.option)
  return enabled.length || !registered.length ? enabled : [registered[0]]
}

/** The saved sort while it is on the menu, otherwise the menu's first option. */
export function activeSortId(menu: HasId[], savedId: string | null): string | null {
  if (savedId && menu.some(o => o.id === savedId)) return savedId
  return menu[0]?.id ?? null
}

/** Switch an option on or off; switching off the last option that is on changes nothing. */
export function setSortOptionEnabled(prefs: RecipeSortPrefs, registered: HasId[], id: string, enabled: boolean): RecipeSortPrefs {
  if (enabled) return { ...prefs, hidden: prefs.hidden.filter(h => h !== id) }
  const stillOn = registered.filter(o => o.id !== id && !prefs.hidden.includes(o.id))
  if (!stillOn.length) return prefs
  return { ...prefs, hidden: prefs.hidden.includes(id) ? prefs.hidden : [...prefs.hidden, id] }
}

/** Swap an option with its neighbour among the registered options (-1 up, 1 down). */
export function moveSortOption(prefs: RecipeSortPrefs, registered: HasId[], id: string, delta: -1 | 1): RecipeSortPrefs {
  const order = fullOrder(prefs, registered)
  const shown = order.filter(entry => registered.some(o => o.id === entry))
  const index = shown.indexOf(id)
  const neighbour = shown[index + delta]
  if (index < 0 || neighbour === undefined) return prefs
  const a = order.indexOf(id), b = order.indexOf(neighbour)
  ;[order[a], order[b]] = [order[b], order[a]]
  return { ...prefs, order }
}
