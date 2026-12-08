import { describe, it, expect, afterEach } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import activate from '../../../secretsauce/plugins/core/core-meal-planner-ai/ui/src/index'
import { registeredSlot, clickButton } from '../helpers/registeredPlugin'

const wrappers: VueWrapper[] = []
afterEach(() => { wrappers.splice(0).forEach(w => w.unmount()); document.body.innerHTML = '' })

const suggestions = ['Salad', 'Stew', 'Pasta', 'Curry', 'Tacos', 'Soup', 'Ramen'].map((title, index) => ({
  id: `sug-${index}`,
  plan_id: 'plan-1',
  recipe_id: `recipe-${index}_en`,
  recipe_title: title,
  meal_type: 'dinner',
  suggested_date: null,
  reasoning: 'Should never be rendered',
  confidence: Number((0.4 - index * 0.05).toFixed(2)),
  status: 'suggested',
  created_at: '2026-09-28T12:00:00Z',
}))

describe('registered meal planner sidebar (API boundary double)', () => {
  it('uses household slots, omits probabilities/reasoning, reveals more from ranked distribution without re-calling generate, and accepts/dismisses', async () => {
    let generateCalls = 0
    const { wrapper, harness } = registeredSlot(activate, 'core-meal-planner-ai', { post: async (path: string, body: any) => {
      if (path === '/api/x/core-meal-planner-ai/generate') {
        generateCalls += 1
        expect(body).toEqual({ days: 5, prompt: 'Healthy meals', meal_types: ['supper'] })
        return {
          id: 'plan-1',
          title: 'Weeknight meals',
          start_date: null,
          prompt: 'Healthy meals',
          created_at: '2026-09-28T12:00:00Z',
          mode: 'decision',
          suggestions: suggestions.map(s => ({ ...s })),
        }
      }
      if (path === '/api/x/core-meal-planner-ai/suggestions/sug-0/accept') {
        expect(body.meal_type).toBe('supper')
        expect(body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        return { ...suggestions[0], status: 'accepted', timeline_entry_id: 'timeline-1' }
      }
      if (path === '/api/x/core-meal-planner-ai/suggestions/sug-1/dismiss') return { ...suggestions[1], status: 'dismissed' }
      throw new Error(`Unexpected POST ${path}`)
    } } as any, 'timeline.sidebar')
    wrappers.push(wrapper)
    harness.householdStore.household.meal_types = [{ id: 'supper', label: 'Evening supper' }]
    await wrapper.find('#planner-prompt').setValue('Healthy meals')
    await clickButton('Generate suggestions')

    // Initially shows top 5 (days=5), hides 6th & 7th behind "Show more"
    expect(generateCalls).toBe(1)
    expect(wrapper.text()).toContain('Showing 5 of 7')
    expect(wrapper.text()).toContain('Salad')
    expect(wrapper.text()).toContain('Tacos')
    expect(wrapper.text()).not.toContain('Soup')
    expect(wrapper.text()).not.toContain('Ramen')
    // No probability badge or AI reasoning shown
    expect(wrapper.text()).not.toContain('% match')
    expect(wrapper.text()).not.toContain('Should never be rendered')

    // Clicking "Show more" reveals remaining ranked items without re-calling /generate
    await clickButton('Show more')
    expect(generateCalls).toBe(1)
    expect(wrapper.text()).toContain('Showing 7 of 7')
    expect(wrapper.text()).toContain('Soup')
    expect(wrapper.text()).toContain('Ramen')
    expect(wrapper.find('.btn-show-more').exists()).toBe(false)

    await clickButton('Add to schedule')
    expect(wrapper.text()).toContain('Scheduled')
    await clickButton('Dismiss')
    expect(wrapper.text()).toContain('Dismissed')
    expect(harness.notifications).toContainEqual(expect.objectContaining({ level: 'success' }))
  })

  it('shows clear message when no eligible recipes remain', async () => {
    const { wrapper, harness } = registeredSlot(activate, 'core-meal-planner-ai', { post: async (path: string) => {
      if (path.endsWith('/generate')) {
        return {
          id: null,
          suggestions: [],
          empty_reason: 'all_excluded',
          message: 'All recipes are already planned for upcoming days or were cooked within the last 10 days.',
        }
      }
      throw new Error(`Unexpected POST ${path}`)
    } } as any, 'timeline.sidebar')
    wrappers.push(wrapper)
    harness.householdStore.household.meal_types = [{ id: 'dinner', label: 'Dinner' }]
    await flushPromises()
    await clickButton('Generate suggestions')
    expect(wrapper.text()).toContain('cooked within the last 10 days')
  })

  it('retains a suggestion and explains failed acceptance', async () => {
    const { wrapper, harness } = registeredSlot(activate, 'core-meal-planner-ai', { post: async (path: string) => {
      if (path.endsWith('/generate')) return { suggestions: [{ ...suggestions[0] }] }
      throw new Error('Suggestion was already accepted on another device')
    } } as any, 'timeline.sidebar')
    wrappers.push(wrapper)
    harness.householdStore.household.meal_types = [{ id: 'dinner', label: 'Dinner' }]
    await flushPromises(); await clickButton('Generate suggestions'); await clickButton('Add to schedule')
    expect(wrapper.text()).toContain('Suggestion was already accepted on another device')
    expect(wrapper.text()).not.toContain('Scheduled')
  })

  it('renders inline plugin settings for generate_model_key, condense_model_key, and backfill action', async () => {
    let savedConfig: any = null
    let backfillCalled = false
    const { wrapper, harness } = registeredSlot(
      activate,
      'core-meal-planner-ai',
      {
        get: async (path: string) => {
          if (path === '/api/x/core-ai-provider/settings') {
            return {
              models: { default: 'gpt-4o-mini', decision: 'gpt-6-luna', fast: 'gpt-4o-nano' },
              model_classes: { default: 'llm', decision: 'decision', fast: 'llm' },
            }
          }
          if (path === '/api/plugins/core-meal-planner-ai/config') {
            return { generate_model_key: 'decision', condense_model_key: 'fast' }
          }
          throw new Error(`Unexpected GET ${path}`)
        },
        put: async (path: string, body: any) => {
          expect(path).toBe('/api/plugins/core-meal-planner-ai/config')
          savedConfig = body
          return body
        },
        post: async (path: string) => {
          if (path === '/api/x/core-meal-planner-ai/backfill-condensed') {
            backfillCalled = true
            return { job_id: 'job-1', status: 'pending' }
          }
          throw new Error(`Unexpected POST ${path}`)
        },
      } as any,
      'plugin_manager.plugin.actions',
      { plugin: { id: 'core-meal-planner-ai', state: 'active', enabled: true } },
    )
    wrappers.push(wrapper)

    await clickButton('Settings', wrapper.element)
    await flushPromises()
    expect(wrapper.text()).toContain('If its call fails, the default model from AI & Budget is used.')
    await clickButton('Backfill condensed instructions', wrapper.element)
    await flushPromises()
    expect(backfillCalled).toBe(true)

    await clickButton('Save Settings', wrapper.element)
    expect(savedConfig).toEqual({ generate_model_key: 'decision', condense_model_key: 'fast' })
    expect(harness.notifications).toContainEqual(expect.objectContaining({ level: 'success' }))
  })
})
