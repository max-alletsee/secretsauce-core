import { ref } from 'vue'
import type { SortOption } from '@secretsauce/ui'

export interface SortOptionEntry extends SortOption {
  pluginId: string
  list: string
  order: number
}

/** Sort options plugins add to named lists, such as the recipe list's sort menu ('recipe.list'). */
export function createSortRegistry() {
  const options = ref<SortOptionEntry[]>([])

  function register(pluginId: string, list: string, def: SortOption) {
    const valid = def && typeof def.id === 'string' && def.id && typeof def.label === 'string' && def.label &&
      typeof def.sort === 'string' && def.sort && (def.hint === undefined || typeof def.hint === 'function')
    if (!valid) {
      console.error(`Invalid sort option ${pluginId}/${def?.id} for ${list}: expected id, label, sort and an optional hint function`)
      return
    }
    if (options.value.some(o => o.list === list && o.id === def.id)) {
      console.error(`Duplicate sort option ${def.id} for ${list} from ${pluginId}; keeping the first one`)
      return
    }
    options.value.push({ ...def, pluginId, list, order: def.order ?? 50 })
  }

  function unregister(pluginId: string) {
    options.value = options.value.filter(o => o.pluginId !== pluginId)
  }

  function getOptions(list: string): SortOptionEntry[] {
    // Array.prototype.sort is stable, so equal orders keep registration order.
    return options.value.filter(o => o.list === list).sort((a, b) => a.order - b.order)
  }

  return { options, register, unregister, getOptions }
}
