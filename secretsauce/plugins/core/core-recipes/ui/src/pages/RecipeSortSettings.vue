<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSortOptions } from '@secretsauce/ui'
import { RECIPE_SORT_LIST } from '../sortOptions'
import {
  moveSortOption,
  readSortPrefs,
  setSortOptionEnabled,
  sortMenuEntries,
  writeSortPrefs,
  type RecipeSortPrefs,
} from '../sortPreferences'

const registered = useSortOptions(RECIPE_SORT_LIST)
const prefs = ref<RecipeSortPrefs>(readSortPrefs())
const entries = computed(() => sortMenuEntries(registered.value, prefs.value))
const enabledCount = computed(() => entries.value.filter(entry => entry.enabled).length)

function save(next: RecipeSortPrefs) {
  if (next !== prefs.value) prefs.value = writeSortPrefs(next)
}
function setEnabled(id: string, enabled: boolean) {
  save(setSortOptionEnabled(prefs.value, registered.value, id, enabled))
}
function move(id: string, delta: -1 | 1) {
  save(moveSortOption(prefs.value, registered.value, id, delta))
}
onMounted(() => { prefs.value = readSortPrefs() })
</script>

<template>
  <div class="ss-recipe-sort-settings">
    <h3>Display on this device</h3>
    <p class="section-help">
      Choose which sort options the Recipes overview offers on this device, and in which order. The first option that is on is used until you pick another one.
    </p>
    <ul class="sort-option-list">
      <li v-for="(entry, idx) in entries" :key="entry.option.id" class="sort-option-row" :data-sort-option="entry.option.id">
        <div class="sort-option-toggle">
          <ToggleSwitch
            :inputId="`sort-option-${entry.option.id}`"
            :aria-label="`Show ${entry.option.label}`"
            :modelValue="entry.enabled"
            :disabled="entry.enabled && enabledCount === 1"
            @update:modelValue="(value: boolean) => setEnabled(entry.option.id, value)"
          />
          <label :for="`sort-option-${entry.option.id}`" class="sort-option-label">{{ entry.option.label }}</label>
          <small v-if="entry.enabled && enabledCount === 1" class="muted">At least one sort option stays on.</small>
        </div>
        <div class="sort-option-actions">
          <Button icon="pi pi-arrow-up" size="small" text :aria-label="`Move ${entry.option.label} up`" :disabled="idx === 0" @click="move(entry.option.id, -1)" />
          <Button icon="pi pi-arrow-down" size="small" text :aria-label="`Move ${entry.option.label} down`" :disabled="idx === entries.length - 1" @click="move(entry.option.id, 1)" />
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ss-recipe-sort-settings { display: grid; gap: .5rem; }
h3 { margin: 0; font-size: .95rem; }
.section-help, .muted { margin: 0; font-size: .85rem; color: var(--p-text-muted-color); }
.sort-option-list { list-style: none; padding: 0; margin: 0; display: grid; gap: .375rem; }
.sort-option-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  padding: .375rem .5rem;
  border: 1px solid var(--p-content-border-color);
  border-radius: var(--p-content-border-radius);
}
.sort-option-toggle { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; }
.sort-option-label { font-weight: 500; cursor: pointer; }
.sort-option-actions { display: flex; align-items: center; gap: .25rem; }
</style>
