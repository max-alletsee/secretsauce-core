import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { useSortOptions } from '../src/useSortOptions'

function probe(list: string) {
  return defineComponent({
    setup() {
      const options = useSortOptions(list)
      return () => h('p', options.value.map(o => o.id).join(','))
    },
  })
}

describe('useSortOptions', () => {
  it('lists the registered options of one list and follows registry changes', async () => {
    const entries = ref([
      { id: 'title', label: 'Title', sort: 'title', list: 'recipe.list' },
      { id: 'name', label: 'Name', sort: 'name', list: 'member.list' },
    ])
    const registry = { getOptions: (list: string) => entries.value.filter(e => e.list === list) }
    const wrapper = mount(probe('recipe.list'), { global: { provide: { __SS_SORT_REGISTRY__: registry } } })
    expect(wrapper.text()).toBe('title')

    entries.value = [...entries.value, { id: 'random', label: 'Random', sort: 'random:{seed}', list: 'recipe.list' }]
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('title,random')
  })

  it('is empty without a registry', () => {
    expect(mount(probe('recipe.list')).text()).toBe('')
  })
})
