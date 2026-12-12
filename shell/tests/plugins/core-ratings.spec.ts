import { describe, it, expect, afterEach } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import activate from '../../../secretsauce/plugins/core/core-ratings/ui/src/index'
import activateRecipes from '../../../secretsauce/plugins/core/core-recipes/ui/src/index'
import { registeredRoute, registeredSlot, testMember, listedRecipe, recipeListApi } from '../helpers/registeredPlugin'
const wrappers: VueWrapper[] = []
afterEach(() => { wrappers.splice(0).forEach(w => w.unmount()); document.body.innerHTML = ''; localStorage.clear() })
describe('registered ratings footer (API boundary double)', () => {
  it('votes, switches members, and toggles the selected member vote off on cooked entries', async () => {
    const scores: { member_id: string; score: number }[] = []
    const { wrapper, harness } = registeredSlot(activate, 'core-ratings', {
      get: async (path: string, query: any) => { expect(path).toBe('/api/x/core-ratings'); expect(query).toEqual({ timeline_entry_id: 'tl-1' }); return { scores: scores.map(s => ({ ...s })), net_score: scores.reduce((sum, s) => sum + s.score, 0) } },
      put: async (path: string, body: any) => { expect(path).toBe('/api/x/core-ratings'); expect(body).toEqual({ timeline_entry_id: 'tl-1', member_id: 'member-1', score: 1 }); scores.push({ member_id: body.member_id, score: body.score }); return { status: 'ok', net_score: 1 } },
      delete: async (path: string, query: any) => { expect(path).toBe('/api/x/core-ratings'); expect(query).toEqual({ timeline_entry_id: 'tl-1', member_id: 'member-1' }); scores.splice(0); },
    } as any, 'timeline.entry.footer', { entry: { id: 'tl-1', status: 'cooked' } })
    wrappers.push(wrapper)
    harness.memberStore.setMembers([testMember, { ...testMember, id: 'member-2', name: 'Bob' }]); harness.memberStore.setCurrentMember('member-1')
    await flushPromises(); await wrapper.find('.upvote-btn').trigger('click'); await flushPromises()
    expect(wrapper.find('.upvote-btn').attributes('aria-pressed')).toBe('true'); expect(wrapper.text()).toContain('+1')
    harness.memberStore.setCurrentMember('member-2'); await flushPromises()
    expect(wrapper.find('.upvote-btn').attributes('aria-pressed')).toBe('false')
    harness.memberStore.setCurrentMember('member-1'); await flushPromises(); await wrapper.find('.upvote-btn').trigger('click'); await flushPromises()
    expect(wrapper.find('.upvote-btn').attributes('aria-pressed')).toBe('false'); expect(wrapper.text()).toContain('0')
  })
  it('does not render or fetch ratings when the timeline entry is still planned', async () => {
    let fetched = false
    const { wrapper } = registeredSlot(activate, 'core-ratings', {
      get: async () => { fetched = true; return { scores: [], net_score: 0 } },
    } as any, 'timeline.entry.footer', { entry: { id: 'tl-planned', status: 'planned' } })
    wrappers.push(wrapper); await flushPromises()
    expect(wrapper.find('.vote-rating').exists()).toBe(false)
    expect(fetched).toBe(false)
  })
  it('requires a real member and explains write failures without inventing a vote', async () => {
    const { wrapper, harness } = registeredSlot(activate, 'core-ratings', { get: async () => ({ scores: [], net_score: 0 }), put: async () => { throw new Error('Vote not saved') } } as any, 'timeline.entry.footer', { entry: { id: 'tl-1', status: 'cooked' } })
    wrappers.push(wrapper); await flushPromises()
    expect(wrapper.find('.upvote-btn').attributes('disabled')).toBeDefined()
    harness.memberStore.setMembers([testMember]); harness.memberStore.setCurrentMember(testMember.id); await flushPromises()
    await wrapper.find('.upvote-btn').trigger('click'); await flushPromises()
    expect(wrapper.text()).toContain('Vote not saved'); expect(wrapper.find('.upvote-btn').attributes('aria-pressed')).toBe('false')
  })
})

describe('Top rated sort on the recipe list (API boundary double)', () => {
  const scored = (n: number, score: number | null) => ({ ...listedRecipe, id: `r${n}_en`, group_id: `r${n}`, title: `Recipe ${n}`, attributes: { 'core-ratings.score': score } })
  async function pick(label: string) {
    document.querySelector<HTMLElement>('#recipe-sort')!.click(); await flushPromises()
    const option = Array.from(document.querySelectorAll<HTMLElement>('[role=option]')).find(o => o.textContent?.trim() === label)
    if (!option) throw new Error(`Missing sort option: ${label}`)
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); option.click(); await flushPromises()
  }

  it('adds Top rated, shows each Recipe Score and disappears with the plugin', async () => {
    const { api, listCalls } = recipeListApi(params => params.sort === '-core-ratings.score'
      ? [scored(1, 5), scored(2, 0), scored(3, -2), scored(4, null)]
      : [scored(1, null), scored(2, null)])
    const { wrapper, harness } = await registeredRoute(activateRecipes, 'core-recipes', api, '/recipes', [[activate, 'core-ratings']])
    wrappers.push(wrapper)

    await pick('Top rated')
    expect(listCalls.at(-1)).toEqual({ q: '', sort: '-core-ratings.score', limit: 200, offset: 0 })
    expect(localStorage.getItem('secretsauce:recipe_sort')).toBe('top-rated')
    const hints = () => wrapper.findAll('.recipe-card').map(card => card.find('.sort-hint').exists() ? card.find('.sort-hint').text() : null)
    expect(hints()).toEqual(['+5', '0', '-2', null])

    harness.sorts.unregister('core-ratings')
    await flushPromises()
    expect(listCalls.at(-1)).toEqual({ q: '', sort: 'title', limit: 200, offset: 0 })
    expect(hints()).toEqual([null, null])
    expect(localStorage.getItem('secretsauce:recipe_sort')).toBe('top-rated')
  })

  it('places Top rated between the cooking sorts and Prep time', async () => {
    const { api } = recipeListApi(() => [])
    const { wrapper } = await registeredRoute(activateRecipes, 'core-recipes', api, '/recipes', [[activate, 'core-ratings']])
    wrappers.push(wrapper)
    document.querySelector<HTMLElement>('#recipe-sort')!.click(); await flushPromises()
    expect(Array.from(document.querySelectorAll('[role=option]')).map(o => o.textContent?.trim())).toEqual([
      'Title (A–Z)', 'Newest first', 'Oldest first', 'Most cooked', 'Not cooked lately', 'Top rated', 'Prep time', 'Random',
    ])
  })
})
