import type { SortOption } from '@secretsauce/ui'

export const RECIPE_SORT_LIST = 'recipe.list'
export const RECIPE_SORT_KEY = 'secretsauce:recipe_sort'
export const RECIPE_SORT_SEED_KEY = 'secretsauce:recipe_sort_seed'
const MAX_SEED = 4294967295

/** Shown first while searching; never saved and not configurable. */
export const BEST_MATCH: SortOption = { id: 'best-match', label: 'Best match', sort: 'relevance' }

export function timesCookedHint(recipe: { times_cooked?: number | null }): string {
  const times = Number(recipe.times_cooked) || 0
  return times > 0 ? `Cooked ${times}×` : 'Never cooked'
}

/** "today", "yesterday", "3 weeks ago" … for a local calendar day `YYYY-MM-DD`; future days count as today. */
export function cookedAgo(day: string, now: Date = new Date()): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!match) return day
  const then = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.max(0, Math.round((today.getTime() - then.getTime()) / 86_400_000))
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (days < 7) return format.format(-days, 'day')
  if (days < 30) return format.format(-Math.round(days / 7), 'week')
  if (days < 365) return format.format(-Math.max(1, Math.round(days / 30.44)), 'month')
  return format.format(-Math.round(days / 365.25), 'year')
}

export function lastCookedHint(recipe: { last_cooked?: string | null }): string {
  return recipe.last_cooked ? `Last cooked ${cookedAgo(recipe.last_cooked)}` : 'Never cooked'
}

export const BUILT_IN_SORTS: SortOption[] = [
  { id: 'title', label: 'Title (A–Z)', sort: 'title', order: 10 },
  { id: 'newest', label: 'Newest first', sort: '-added_at', order: 20 },
  { id: 'oldest', label: 'Oldest first', sort: 'added_at', order: 30 },
  { id: 'most-cooked', label: 'Most cooked', sort: '-times_cooked,-last_cooked', order: 40, hint: timesCookedHint },
  { id: 'not-cooked-lately', label: 'Not cooked lately', sort: 'last_cooked', order: 50, hint: lastCookedHint },
  // 60 is left for the Ratings plugin's "Top rated".
  { id: 'prep-time', label: 'Prep time', sort: 'prep_time_minutes', order: 70 },
  { id: 'random', label: 'Random', sort: 'random:{seed}', order: 80 },
]

export function registerRecipeSorts(ss: any) {
  for (const option of BUILT_IN_SORTS) ss.sort?.option?.(RECIPE_SORT_LIST, option)
}

export function readSavedSort(): string | null {
  try { return localStorage.getItem(RECIPE_SORT_KEY) } catch { return null }
}

export function writeSavedSort(id: string) {
  try { localStorage.setItem(RECIPE_SORT_KEY, id) } catch { /* Device storage is optional. */ }
}

let memorySeed: number | null = null

/** Deal a new shuffle seed for this browser session. */
export function newSortSeed(): number {
  let seed: number
  try { seed = crypto.getRandomValues(new Uint32Array(1))[0] } catch { seed = Math.floor(Math.random() * MAX_SEED) }
  memorySeed = seed
  try { sessionStorage.setItem(RECIPE_SORT_SEED_KEY, String(seed)) } catch { /* Kept in memory instead. */ }
  return seed
}

/** This session's shuffle seed, so a random order survives leaving and returning to the list. */
export function readSortSeed(): number {
  try {
    const raw = sessionStorage.getItem(RECIPE_SORT_SEED_KEY)
    if (raw && /^\d+$/.test(raw) && Number(raw) <= MAX_SEED) return Number(raw)
  } catch { /* Fall back to memory. */ }
  return memorySeed ?? newSortSeed()
}

export function sortString(option: SortOption | null | undefined, seed: number): string {
  return option ? option.sort.replace('{seed}', String(seed)) : 'title'
}
