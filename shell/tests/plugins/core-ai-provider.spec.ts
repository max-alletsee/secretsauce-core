import { describe, it, expect, afterEach } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import activate from '../../../secretsauce/plugins/core/core-ai-provider/ui/src/index'
import { registeredRoute, clickButton } from '../helpers/registeredPlugin'
const wrappers: VueWrapper[] = []
afterEach(() => { wrappers.splice(0).forEach(w => w.unmount()); document.body.innerHTML = '' })
// Shapes checked against core-ai-provider's GET /settings, /usage and /prices routes.
const settings = {
  provider: 'gemini',
  model: 'gemini-3.8-flash',
  models: { default: 'gemini-3.8-flash', fast: 'gemini-2.5-flash-lite' },
  model_classes: { default: 'llm', fast: 'llm' },
  gemini_api_key: '••••••••',
  openai_api_key: '',
  openrouter_api_key: '',
  enforce_budget: true,
  monthly_budget: 15,
  prices: {},
}
const call = (overrides: Record<string, unknown>) => ({
  id: 'call-1', timestamp: '2026-12-06T10:00:00Z', calling_plugin: 'core-recipe-importer', provider: 'gemini',
  model: 'gemini-3.8-flash', model_key: 'default', call_type: 'recipe_import_url', status: 'ok',
  input_tokens: 4213, output_tokens: 2462, estimated_cost_usd: 0.012392, ...overrides,
})
const usage = { total_cost_usd: 1.2345, month_cost_usd: .5432, month_unpriced_calls: 0, total_input_tokens: 15000, total_output_tokens: 5000, breakdown_by_plugin: [{ calling_plugin: 'core-recipe-importer', cost: .5, call_count: 5 }], recent_calls: [] }
// GET /prices: OpenRouter's list price per saved Model, null where it lists none.
const prices = { source: 'openrouter', updated_at: '2026-12-08T10:00:00Z', defaults: { 'gemini-3.8-flash': { input: 0.825, output: 4.125 }, 'gemini-2.5-flash-lite': null } }
const reader = (s: any = settings, u: any = usage, p: any = prices) => async (path: string) => {
  if (path.endsWith('/settings')) return s
  if (path.endsWith('/usage')) return u
  if (path.endsWith('/prices')) return p
  throw new Error(`Unexpected GET ${path}`)
}
const priceField = (wrapper: VueWrapper, side: 'Input' | 'Output', model: string) => wrapper.find(`input[aria-label="${side} price for ${model}"]`)
async function enterPrice(wrapper: VueWrapper, side: 'Input' | 'Output', model: string, value: string) {
  const field = priceField(wrapper, side, model)
  await field.setValue(value)
  await field.trigger('blur')
}
async function mountSettings(put: (path: string, body: any) => Promise<any>, s: any = settings, u: any = usage, p: any = prices) {
  const { wrapper, harness } = await registeredRoute(activate, 'core-ai-provider', { get: reader(s, u, p), put } as any, '/settings')
  wrappers.push(wrapper)
  return { wrapper, harness }
}
describe('registered AI Settings section (API boundary double)', () => {
  it('renders usage, locks default model key, allows adding/removing custom model keys, and saves models map', async () => {
    let savedBody: any = null
    const { wrapper, harness } = await mountSettings(async (path, body) => {
      expect(path).toBe('/api/x/core-ai-provider/settings')
      savedBody = body
      return { ...settings, ...body }
    })
    expect(wrapper.text()).toContain('0.5432')
    expect(wrapper.text()).toContain('core-recipe-importer')

    // Default key input is locked and cannot be deleted
    const defaultKeyInput = wrapper.find('#ai-model-key-default')
    expect(defaultKeyInput.exists()).toBe(true)
    expect((defaultKeyInput.element as HTMLInputElement).value).toBe('default')
    expect((defaultKeyInput.element as HTMLInputElement).disabled).toBe(true)

    // Built-in decision key input is locked and optional
    const decisionKeyInput = wrapper.find('#ai-model-key-decision')
    expect(decisionKeyInput.exists()).toBe(true)
    expect((decisionKeyInput.element as HTMLInputElement).value).toBe('decision')
    expect((decisionKeyInput.element as HTMLInputElement).disabled).toBe(true)

    // Update default model name and set optional decision model name
    await wrapper.find('#ai-model').setValue('gemini-test-model')
    await wrapper.find('#ai-model-decision').setValue('gemini-decision-1')

    // Add a new custom model key/value pair
    await clickButton('Add model')
    const keyInputs = wrapper.findAll('.model-key-input')
    const valInputs = wrapper.findAll('.model-value-input')
    expect(keyInputs.length).toBe(2) // 'fast' + newly added row
    await keyInputs[1].setValue('smart')
    await valInputs[1].setValue('gemini-2.5-pro')

    // Remove the first custom row ('fast')
    const removeBtns = wrapper.findAll('.btn-remove-model')
    expect(removeBtns.length).toBe(2)
    await removeBtns[0].trigger('click')

    await clickButton('Save Settings')
    expect(savedBody).toBeTruthy()
    expect(savedBody.models).toEqual({
      default: 'gemini-test-model',
      decision: 'gemini-decision-1',
      smart: 'gemini-2.5-pro',
    })
    expect(savedBody.model_classes).toEqual({
      default: 'llm',
      decision: 'decision',
      smart: 'llm',
    })
    expect(savedBody.monthly_budget).toBe(15)
    expect(savedBody.prices).toEqual({})
    expect(harness.notifications).toContainEqual(expect.objectContaining({ level: 'success' }))
  })
  it('shows the backend save error and retains model input', async () => {
    const { wrapper } = await mountSettings(async () => { throw new Error('AI settings write failed') })
    await wrapper.find('#ai-model').setValue('unsaved-model'); await clickButton('Save Settings')
    expect(wrapper.text()).toContain('AI settings write failed'); expect((wrapper.find('#ai-model').element as HTMLInputElement).value).toBe('unsaved-model')
  })
  it("shows OpenRouter's prices as placeholders, flags models it has no price for, and saves the prices entered", async () => {
    let savedBody: any = null
    const { wrapper } = await mountSettings(async (_path, body) => { savedBody = body; return { ...settings, ...body } })

    expect(wrapper.find('.price-source').text()).toContain("OpenRouter's list price")
    expect(priceField(wrapper, 'Input', 'gemini-3.8-flash').attributes('placeholder')).toBe('0.825')
    expect(priceField(wrapper, 'Output', 'gemini-3.8-flash').attributes('placeholder')).toBe('4.125')
    expect(priceField(wrapper, 'Input', 'gemini-2.5-flash-lite').attributes('placeholder')).toBe('not set')
    expect(wrapper.findAll('.price-missing').map(note => note.text())).toEqual(['No price: calls are logged without a cost'])

    await enterPrice(wrapper, 'Input', 'gemini-2.5-flash-lite', '0.1')
    await enterPrice(wrapper, 'Output', 'gemini-2.5-flash-lite', '0.4')
    await clickButton('Save Settings')

    expect(savedBody.prices).toEqual({ 'gemini-2.5-flash-lite': { input: 0.1, output: 0.4 } })
    expect(wrapper.findAll('.price-missing')).toHaveLength(0)
  })
  it("doesn't flag missing prices before OpenRouter's price list has been downloaded", async () => {
    const notYet = { source: 'openrouter', updated_at: null, defaults: { 'gemini-3.8-flash': null, 'gemini-2.5-flash-lite': null } }
    const { wrapper } = await mountSettings(async () => settings, settings, usage, notYet)

    expect(wrapper.find('.price-source').text()).toContain("hasn't been downloaded yet")
    expect(wrapper.findAll('.price-missing')).toHaveLength(0)
    expect(priceField(wrapper, 'Input', 'gemini-3.8-flash').attributes('placeholder')).toBe('not set')
  })
  it('refuses to save a price with only one side filled in', async () => {
    let putCalls = 0
    const { wrapper } = await mountSettings(async (_path, body) => { putCalls++; return { ...settings, ...body } })

    await enterPrice(wrapper, 'Input', 'gemini-2.5-flash-lite', '0.1')
    await clickButton('Save Settings')

    expect(putCalls).toBe(0)
    expect(wrapper.text()).toContain('Enter both an input and an output price for gemini-2.5-flash-lite')
  })
  it('loads saved prices into the fields and drops prices of models no longer configured', async () => {
    let savedBody: any = null
    const saved = { ...settings, prices: { 'gemini-3.8-flash': { input: 1, output: 10 }, 'retired-model': { input: 5, output: 5 } } }
    const { wrapper } = await mountSettings(async (_path, body) => { savedBody = body; return { ...saved, ...body } }, saved)

    expect((priceField(wrapper, 'Input', 'gemini-3.8-flash').element as HTMLInputElement).value).toBe('1')
    expect((priceField(wrapper, 'Output', 'gemini-3.8-flash').element as HTMLInputElement).value).toBe('10')
    expect(priceField(wrapper, 'Input', 'retired-model').exists()).toBe(false)

    await clickButton('Save Settings')
    expect(savedBody.prices).toEqual({ 'gemini-3.8-flash': { input: 1, output: 10 } })
  })
  it('shows what each recent call cost and warns about calls without a price', async () => {
    const withCalls = {
      ...usage,
      month_unpriced_calls: 1,
      recent_calls: [
        call({ id: 'priced' }),
        call({ id: 'unpriced', model: 'gemini-lab-experiment', estimated_cost_usd: null }),
        call({ id: 'blocked', status: 'blocked_budget', input_tokens: 0, output_tokens: 0, estimated_cost_usd: 0 }),
      ],
    }
    const { wrapper } = await mountSettings(async () => settings, settings, withCalls)

    expect(wrapper.findAll('.call-cost').map(cost => cost.text())).toEqual(['$0.0124', 'no price'])
    expect(wrapper.find('.unpriced-warning').text()).toContain('1 AI call this month used a model without a price')
  })
})
