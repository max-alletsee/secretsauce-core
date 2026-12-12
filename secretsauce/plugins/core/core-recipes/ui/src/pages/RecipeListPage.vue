<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { Slot, IntentTrigger, useSecretSauce, useSortOptions } from '@secretsauce/ui'
import RecipeCard from '../components/RecipeCard.vue'
import { pendingSourceFilter, type SourceSummary } from '../sourceFilter'
import {
  partitionVisibleTags,
  readTagPrefs,
  type RecipeTagPrefs,
  type TagSummary,
} from '../tagPreferences'
import {
  BEST_MATCH,
  RECIPE_SORT_LIST,
  newSortSeed,
  readSavedSort,
  readSortSeed,
  sortString,
  writeSavedSort,
} from '../sortOptions'
import { activeSortId, enabledSortOptions, readSortPrefs } from '../sortPreferences'
const emit = defineEmits<{ openRecipe: [string] }>()
const ss = useSecretSauce()
const recipes = ref<any[]>([]), search = ref(''), activeTag = ref<string | null>(null), error = ref('')
const selectedSources = ref<string[]>([]), householdSources = ref<SourceSummary[]>([])
const householdTags = ref<TagSummary[]>([]), tagPrefs = ref<RecipeTagPrefs>(readTagPrefs()), tagsExpanded = ref(false)
const shortlistOnly = ref(false), shortlistedIds = ref(new Set<string>())
function readShowImages(): boolean {
  try { return localStorage.getItem('secretsauce:show_recipe_images') !== 'false' }
  catch { return true }
}
const showImages = ref(readShowImages())

// Sorting happens on the server. The menu holds this device's enabled options; while
// searching, "Best match" comes first and a pick applies to that search only.
const PAGE_SIZE = 200, MAX_PAGES = 50
const registeredSorts = useSortOptions(RECIPE_SORT_LIST)
const sortPrefs = ref(readSortPrefs())
const savedSortId = ref(readSavedSort())
const searchSortId = ref<string | null>(null)
const sortSeed = ref(readSortSeed())
const trimmedSearch = computed(() => search.value.trim())
const sortOptions = computed(() => enabledSortOptions(registeredSorts.value, sortPrefs.value))
const sortMenu = computed(() => trimmedSearch.value ? [BEST_MATCH, ...sortOptions.value] : sortOptions.value)
const activeSortKey = computed(() => trimmedSearch.value
  ? (searchSortId.value && sortMenu.value.some(o => o.id === searchSortId.value) ? searchSortId.value : BEST_MATCH.id)
  : activeSortId(sortOptions.value, savedSortId.value))
const activeSort = computed(() => sortMenu.value.find(o => o.id === activeSortKey.value) ?? null)
const activeSortString = computed(() => sortString(activeSort.value, sortSeed.value))
const showShuffle = computed(() => !!activeSort.value?.sort.includes('{seed}'))
function chooseSort(id: string) {
  const option = sortMenu.value.find(o => o.id === id)
  if (!option) return
  if (option.sort.includes('{seed}')) sortSeed.value = newSortSeed()
  if (trimmedSearch.value) searchSortId.value = id
  else { savedSortId.value = id; writeSavedSort(id) }
}
function shuffle() { sortSeed.value = newSortSeed() }
function sortHint(recipe: any): string | null {
  return activeSort.value?.hint?.(recipe) ?? null
}
let request = 0
async function loadShortlist() {
  try { const rows = await ss.api.get<any[]>('/api/x/core-shortlist'); shortlistedIds.value = new Set(rows.map(row => row.recipe_id)) }
  catch { /* Optional shortlist plugin may be disabled. */ }
}
async function loadSources() {
  try {
    const res = await ss.api.get<{ items?: SourceSummary[] } | SourceSummary[]>('/api/recipes/sources')
    if (Array.isArray(res)) householdSources.value = res
    else if (res && Array.isArray(res.items)) householdSources.value = res.items
  } catch { /* Sources endpoint optional offline. */ }
}
async function loadTags() {
  try {
    const res = await ss.api.get<{ items?: TagSummary[] } | TagSummary[]>('/api/recipes/tags')
    const items = Array.isArray(res) ? res : (res && Array.isArray(res.items) ? res.items : [])
    householdTags.value = items
    if (activeTag.value && !items.some(t => t.name === activeTag.value)) {
      activeTag.value = null
    }
  } catch { /* Tags endpoint optional offline. */ }
}
async function toggleShortlistFilter() { shortlistOnly.value = !shortlistOnly.value; if (shortlistOnly.value) await loadShortlist() }
async function loadRecipes() {
  const sequence = ++request
  error.value = ''
  try {
    const query: Record<string, any> = { q: trimmedSearch.value, sort: activeSortString.value, limit: PAGE_SIZE }
    if (selectedSources.value.length > 0) {
      query.source = selectedSources.value
    }
    if (activeTag.value) {
      query.tag = activeTag.value
    }
    // Every page, so the order covers the whole collection; drop repeats a write between pages can cause.
    const seen = new Set<string>(), items: any[] = []
    let offset = 0
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await ss.api.get<any>('/api/recipes', { ...query, offset })
      if (sequence !== request) return
      for (const item of result.items) {
        if (seen.has(item.group_id)) continue
        seen.add(item.group_id)
        items.push(item)
      }
      offset += result.items.length
      if (result.items.length < PAGE_SIZE || offset >= result.total) break
    }
    recipes.value = items.map(recipe => ({
      ...recipe,
      cover_url: recipe.cover_asset_id ? ss.url(`/api/assets/${recipe.cover_asset_id}/file`) : null,
    }))
  }
  catch (failure: any) { if (sequence === request) error.value = failure?.message || 'Could not load recipes' }
}
function openRecipe(id: string) { emit('openRecipe', id); ss.navigate?.(`/recipes/${id}`) }
function refreshAll() {
  loadRecipes()
  loadSources()
  loadTags()
}
const stopCreated = ss.on('recipe:created', refreshAll)
const stopUpdated = ss.on('recipe:updated', refreshAll)
const stopDeleted = ss.on('recipe:deleted', refreshAll)
// Times Cooked and Last Cooked change with the Timeline.
function reloadCookedSort() { if (/times_cooked|last_cooked/.test(activeSortString.value)) loadRecipes() }
const stopTimeline = ['timeline:created', 'timeline:updated', 'timeline:deleted'].map(name => ss.on(name, reloadCookedSort))
onBeforeUnmount(() => {
  if (typeof stopCreated === 'function') stopCreated()
  if (typeof stopUpdated === 'function') stopUpdated()
  if (typeof stopDeleted === 'function') stopDeleted()
  for (const stop of stopTimeline) if (typeof stop === 'function') stop()
})
onMounted(() => {
  showImages.value = readShowImages()
  tagPrefs.value = readTagPrefs()
  sortPrefs.value = readSortPrefs()
  if (pendingSourceFilter.value) {
    selectedSources.value = [...pendingSourceFilter.value]
    pendingSourceFilter.value = null
  }
  loadRecipes()
  loadShortlist()
  loadSources()
  loadTags()
})
// Starting or clearing a search returns to Best match / the saved sort; refining a search keeps the pick.
watch(() => trimmedSearch.value !== '', () => { searchSortId.value = null })
watch([trimmedSearch, selectedSources, activeTag, activeSortString], loadRecipes)
const sourceOptions = computed(() => {
  const options: { value: string; label: string }[] = [
    { value: 'none', label: 'No source' },
  ]
  const seen = new Set<string>(['none'])
  for (const s of householdSources.value) {
    if (!s.name || seen.has(s.name)) continue
    seen.add(s.name)
    options.push({
      value: s.name,
      label: s.author ? `${s.name} (${s.author})` : s.name,
    })
  }
  for (const active of selectedSources.value) {
    if (!seen.has(active)) {
      seen.add(active)
      options.push({ value: active, label: active })
    }
  }
  return options
})
const tagDisplay = computed(() =>
  partitionVisibleTags(householdTags.value, tagPrefs.value, tagsExpanded.value, activeTag.value),
)
const filteredRecipes = computed(() => {
  let list = recipes.value.map(recipe => ({ ...recipe, is_shortlisted: shortlistedIds.value.has(recipe.id) }))
  if (shortlistOnly.value) list = list.filter(recipe => shortlistedIds.value.has(recipe.id))
  return list
})
</script>
<template>
  <div class="recipe-list-page">
    <h1>Recipes</h1>
    <div class="intent-header-bar"><IconField class="search-box"><InputIcon class="pi pi-search" /><InputText v-model="search" aria-label="Search recipes" type="search" placeholder="Search recipes…" class="input-search" fluid /></IconField><IntentTrigger hub="recipe:create" label="New recipe" /></div>
    <div class="filter-sort-bar">
      <Slot name="recipe.list.filters" :context="{ active: shortlistOnly, toggle: toggleShortlistFilter }" />
      <MultiSelect
        v-model="selectedSources"
        class="source-filter-select"
        aria-label="Filter by source"
        :options="sourceOptions"
        optionLabel="label"
        optionValue="value"
        filter
        placeholder="All sources"
        selectedItemsLabel="{0} sources"
        :maxSelectedLabels="1"
        :showToggleAll="false"
      />
      <Button
        v-for="tag in tagDisplay.visible"
        :key="tag.name"
        class="tag-filter-btn"
        :label="`${tag.name} (${tag.count})`"
        size="small"
        :outlined="activeTag !== tag.name"
        :aria-pressed="activeTag === tag.name"
        @click="activeTag = activeTag === tag.name ? null : tag.name"
      />
      <Button
        v-if="tagDisplay.showToggle"
        class="tag-more-btn"
        :label="tagsExpanded ? 'Less' : `More (${tagDisplay.hiddenCount})`"
        size="small"
        text
        :aria-expanded="tagsExpanded"
        @click="tagsExpanded = !tagsExpanded"
      />
      <Select inputId="recipe-sort" :modelValue="activeSortKey" aria-label="Sort recipes" :options="sortMenu" optionLabel="label" optionValue="id" @update:modelValue="chooseSort" />
      <Button v-if="showShuffle" icon="pi pi-refresh" size="small" text aria-label="Shuffle" title="Shuffle" @click="shuffle" />
    </div>
    <Message v-if="error" severity="error">{{ error }}</Message>
    <div v-if="filteredRecipes.length" class="recipes-grid"><RecipeCard v-for="recipe in filteredRecipes" :key="recipe.id" :recipe="recipe" :show-cover="showImages" :hint="sortHint(recipe)" @select="openRecipe" /></div>
    <div v-else class="empty-state"><p>No recipes found.</p><IntentTrigger hub="recipe:create" label="Add your first recipe" /></div>
  </div>
</template>
<style scoped>
.recipe-list-page { padding: .75rem 1rem; max-width: 75rem; margin: 0 auto; }
h1 { margin: 0 0 .5rem; font-size: 1.25rem; line-height: 1.2; }
.intent-header-bar, .filter-sort-bar { display: flex; gap: .5rem; align-items: center; flex-wrap: wrap; margin-bottom: .625rem; }
.search-box { flex: 1; min-width: 12rem; }
.source-filter-select { min-width: 11rem; max-width: 16rem; }
.recipes-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); gap: .625rem; }
.empty-state { display: grid; justify-items: center; gap: .625rem; padding: 1.5rem 1rem; color: var(--p-text-muted-color); }
@media (max-width: 767px) { .recipe-list-page { padding: .5rem .625rem; } }
</style>
