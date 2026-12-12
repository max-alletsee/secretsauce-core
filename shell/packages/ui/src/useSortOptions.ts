import { computed, inject, type ComputedRef } from 'vue'
import type { SortOption } from './types'

export interface RegisteredSortOption extends SortOption {
  pluginId?: string
}

interface SortRegistryContext {
  getOptions(list: string): RegisteredSortOption[]
}

/** The sort options plugins registered for `list`, in menu order. */
export function useSortOptions(list: string): ComputedRef<RegisteredSortOption[]> {
  const registry = inject<SortRegistryContext>('__SS_SORT_REGISTRY__', { getOptions: () => [] })
  return computed(() => registry.getOptions(list) || [])
}
