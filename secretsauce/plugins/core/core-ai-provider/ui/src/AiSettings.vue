<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useSecretSauce } from '@secretsauce/ui'

type ModelClass = 'llm' | 'decision'

interface ModelRow {
  id: number
  key: string
  value: string
  modelClass: ModelClass
}

interface Price {
  input: number
  output: number
}

interface PriceInput {
  input: number | null
  output: number | null
}

const ss = useSecretSauce(), saving = ref(false), error = ref('')
const form = ref<any>({
  provider: 'gemini',
  model: 'gemini-3.8-flash',
  models: { default: 'gemini-3.8-flash' },
  model_classes: { default: 'llm' },
  gemini_api_key: '',
  openai_api_key: '',
  openrouter_api_key: '',
  enforce_budget: false,
  monthly_budget: 10,
  prices: {},
})
const defaultModel = ref('gemini-3.8-flash')
const decisionModel = ref('')
const customModels = ref<ModelRow[]>([])
let nextRowId = 1

const modelClassOptions = [
  { id: 'llm', label: 'LLM' },
  { id: 'decision', label: 'Decision Model' },
]

const providers = [
  { id: 'gemini', label: 'Google Gemini' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'openrouter', label: 'OpenRouter' },
]
const keyName = computed(() => `${form.value.provider}_api_key`)

/** OpenRouter's list price (USD per 1M tokens) of each saved Model; null when it lists none. */
const defaultPrices = ref<Record<string, Price | null>>({})
/** When the OpenRouter price list was last downloaded; null if it never was. */
const priceListUpdatedAt = ref<string | null>(null)
/** The household's own prices being edited; empty fields mean "use OpenRouter's price". */
const ownPrices = ref<Record<string, PriceInput>>({})
const pricedModels = computed(() => [
  ...new Set([defaultModel.value, decisionModel.value, ...customModels.value.map(row => row.value)].map(name => name.trim()).filter(Boolean)),
])
watch(pricedModels, models => {
  for (const model of models) ownPrices.value[model] ??= { input: null, output: null }
}, { immediate: true })

function syncPricesFromSettings(data: any) {
  const saved: Record<string, Price> = data?.prices && typeof data.prices === 'object' ? data.prices : {}
  ownPrices.value = Object.fromEntries(Object.entries(saved).map(([model, price]) => [model, { input: price.input, output: price.output }]))
  for (const model of pricedModels.value) ownPrices.value[model] ??= { input: null, output: null }
}

function hasOwnPrice(model: string) {
  const own = ownPrices.value[model]
  return own?.input != null && own?.output != null
}

/** Only a downloaded price list can tell that a saved Model has no price there. */
function lacksPrice(model: string) {
  return Boolean(priceListUpdatedAt.value) && model in defaultPrices.value && !defaultPrices.value[model] && !hasOwnPrice(model)
}

function pricePlaceholder(model: string, side: 'input' | 'output') {
  const listed = defaultPrices.value[model]
  return listed ? String(listed[side]) : 'not set'
}

const priceListDate = computed(() => {
  const date = priceListUpdatedAt.value ? new Date(priceListUpdatedAt.value) : null
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(undefined, { dateStyle: 'medium' }) : ''
})

const usage = ref<any>({
  total_cost_usd: 0,
  month_cost_usd: 0,
  month_unpriced_calls: 0,
  total_input_tokens: 0,
  total_output_tokens: 0,
  breakdown_by_plugin: [],
  recent_calls: [] as AiCall[],
})
const recentCalls = computed(() =>
  ((usage.value.recent_calls || []) as AiCall[]).map(call => ({ ...call, tag: statusTag(call) })),
)

interface AiCall {
  id: string
  timestamp: string
  calling_plugin: string
  call_type: string
  model: string
  model_key: string | null
  status: string
  estimated_cost_usd: number | null
}

const BLOCKED_LABELS: Record<string, string> = {
  blocked_budget: 'budget exceeded',
  blocked_no_key: 'no API key',
  blocked_no_decision_model: 'no decision model',
}

/** Only calls that weren't answered by the requested Model Key get a tag. */
function statusTag(call: AiCall): { value: string; severity: 'warn' | 'danger' } | null {
  if (call.status === 'error') return { value: 'error', severity: 'danger' }
  if (call.status.startsWith('fallback_')) return { value: `${call.model_key} → default`, severity: 'warn' }
  if (call.status in BLOCKED_LABELS) return { value: BLOCKED_LABELS[call.status], severity: 'warn' }
  return null
}

/** A call's cost; blocked calls never went out, so they have none to show. */
function callCost(call: AiCall) {
  if (call.status.startsWith('blocked_')) return ''
  if (call.estimated_cost_usd == null) return 'no price'
  return `$${call.estimated_cost_usd.toFixed(4)}`
}

function formatCallTime(timestamp: string) {
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? timestamp : date.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
}

function syncRowsFromSettings(data: any) {
  const models: Record<string, string> =
    data?.models && typeof data.models === 'object'
      ? data.models
      : { default: data?.model || 'gemini-3.8-flash' }
  const classes: Record<string, string> =
    data?.model_classes && typeof data.model_classes === 'object'
      ? data.model_classes
      : {}
  defaultModel.value = models.default || data?.model || 'gemini-3.8-flash'
  decisionModel.value = models.decision ? String(models.decision) : ''
  customModels.value = Object.entries(models)
    .filter(([k]) => k !== 'default' && k !== 'decision')
    .map(([key, value]) => ({
      id: nextRowId++,
      key,
      value: String(value),
      modelClass: classes[key] === 'decision' ? 'decision' : 'llm',
    }))
}

function addModelRow() {
  customModels.value.push({ id: nextRowId++, key: '', value: '', modelClass: 'llm' })
}

function removeModelRow(index: number) {
  customModels.value.splice(index, 1)
}

async function loadSettings() {
  try {
    const loaded = await ss.api.get('/api/x/core-ai-provider/settings')
    Object.assign(form.value, loaded)
    syncRowsFromSettings(loaded)
    syncPricesFromSettings(loaded)
  } catch (failure: any) {
    error.value = failure?.message || 'Failed to load AI settings'
  }
}

async function loadPrices() {
  try {
    const prices = await ss.api.get('/api/x/core-ai-provider/prices')
    defaultPrices.value = prices?.defaults || {}
    priceListUpdatedAt.value = prices?.updated_at || null
  } catch (failure: any) {
    error.value = failure?.message || 'Failed to load AI prices'
  }
}

async function loadUsage() {
  try {
    usage.value = await ss.api.get('/api/x/core-ai-provider/usage')
  } catch (failure: any) {
    error.value = failure?.message || 'Failed to load AI usage'
  }
}

async function saveSettings() {
  if (saving.value) return
  error.value = ''
  const defVal = defaultModel.value.trim()
  if (!defVal) {
    error.value = 'The default fallback model name must not be empty'
    return
  }
  const models: Record<string, string> = { default: defVal }
  const modelClasses: Record<string, ModelClass> = { default: 'llm' }
  const decVal = decisionModel.value.trim()
  if (decVal) {
    models.decision = decVal
    modelClasses.decision = 'decision'
  }
  for (const row of customModels.value) {
    const k = row.key.trim()
    const v = row.value.trim()
    if (!k || !v) {
      error.value = 'All model keys and model names must be non-empty'
      return
    }
    if (k === 'default' || k === 'decision' || k in models) {
      error.value = `Duplicate model key: ${k}`
      return
    }
    models[k] = v
    modelClasses[k] = row.modelClass === 'decision' ? 'decision' : 'llm'
  }
  // Only prices of models still configured are kept.
  const prices: Record<string, Price> = {}
  for (const model of pricedModels.value) {
    const own = ownPrices.value[model]
    if (own?.input == null && own?.output == null) continue
    if (own.input == null || own.output == null) {
      error.value = `Enter both an input and an output price for ${model}, or neither to use OpenRouter's price`
      return
    }
    prices[model] = { input: own.input, output: own.output }
  }
  saving.value = true
  try {
    const payload = { ...form.value, model: models.default, models, model_classes: modelClasses, prices }
    const saved = await ss.api.put('/api/x/core-ai-provider/settings', payload)
    Object.assign(form.value, saved)
    syncRowsFromSettings(saved)
    syncPricesFromSettings(saved)
    await loadPrices()
    ss.notify({ level: 'success', message: 'AI settings updated successfully.' })
  } catch (failure: any) {
    error.value = failure?.message || 'Failed to update AI settings'
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadSettings()
  loadPrices()
  loadUsage()
})
</script>
<template>
  <div class="ai-settings">
    <Message v-if="error" severity="error">{{ error }}</Message>
    <div class="fields">
      <div><label for="ai-provider">Provider engine</label><Select inputId="ai-provider" aria-label="Provider engine" v-model="form.provider" :options="providers" optionLabel="label" optionValue="id" fluid /></div>
      <div class="api-key"><label for="ai-key">API key</label><InputText id="ai-key" v-model="form[keyName]" type="password" autocomplete="new-password" fluid /><small>Stored keys are masked. Leave the mask unchanged to keep the saved key.</small></div>
      <div class="models-section">
        <div class="models-header">
          <span class="models-title">Model definitions (key / class / provider model)</span>
          <Button label="Add model" icon="pi pi-plus" size="small" outlined class="btn-add-model" @click="addModelRow" />
        </div>
        <div class="model-rows">
          <div class="model-row default-row">
            <InputText id="ai-model-key-default" modelValue="default" aria-label="Fallback model key" disabled readonly fluid />
            <InputText id="ai-model-class-default" modelValue="LLM" aria-label="Fallback model class" disabled readonly fluid />
            <InputText id="ai-model" aria-label="Model name" v-model="defaultModel" class="model-input" fluid />
            <span class="row-spacer" aria-hidden="true" />
          </div>
          <div class="model-row decision-row">
            <InputText id="ai-model-key-decision" modelValue="decision" aria-label="Decision model key" disabled readonly fluid />
            <InputText id="ai-model-class-decision" modelValue="Decision Model" aria-label="Decision model class" disabled readonly fluid />
            <InputText id="ai-model-decision" aria-label="Decision model name" v-model="decisionModel" class="decision-model-input" placeholder="Optional (e.g. gemini-decision-1, typesafe/jev-1.14)" fluid />
            <span class="row-spacer" aria-hidden="true" />
          </div>
          <div v-for="(row, idx) in customModels" :key="row.id" class="model-row">
            <InputText :id="`ai-model-key-${idx}`" :aria-label="`Model key ${idx + 1}`" v-model="row.key" class="model-key-input" placeholder="Key (e.g. fast)" fluid />
            <Select :inputId="`ai-model-class-${idx}`" :aria-label="`Model class ${idx + 1}`" v-model="row.modelClass" :options="modelClassOptions" optionLabel="label" optionValue="id" class="model-class-select" fluid />
            <InputText :id="`ai-model-value-${idx}`" :aria-label="`Model name ${idx + 1}`" v-model="row.value" class="model-value-input" placeholder="Provider model name" fluid />
            <Button icon="pi pi-trash" severity="danger" text rounded :aria-label="`Remove model ${row.key || idx + 1}`" class="btn-remove-model" @click="removeModelRow(idx)" />
          </div>
        </div>
      </div>
      <div class="prices-section">
        <span id="ai-prices-title" class="section-title">Prices (USD per 1M tokens)</span>
        <small class="price-source">
          <template v-if="priceListUpdatedAt">Leave a price empty to use OpenRouter's list price (as of {{ priceListDate }}).</template>
          <template v-else>OpenRouter's price list hasn't been downloaded yet; until then only the prices entered here are used.</template>
          <template v-if="form.provider === 'openrouter'"> OpenRouter also reports what each call cost; these prices are only used when it doesn't.</template>
        </small>
        <div class="price-rows" role="group" aria-labelledby="ai-prices-title">
          <div class="price-row price-header" aria-hidden="true"><span>Model</span><span>Input</span><span>Output</span></div>
          <div v-for="(model, idx) in pricedModels" :key="model" class="price-row">
            <span class="price-model">{{ model }}<small v-if="lacksPrice(model)" class="price-missing">No price: calls are logged without a cost</small></span>
            <template v-if="ownPrices[model]">
              <InputNumber v-model="ownPrices[model].input" :inputId="`ai-price-input-${idx}`" :aria-label="`Input price for ${model}`" :placeholder="pricePlaceholder(model, 'input')" :min="0" :maxFractionDigits="4" class="price-input" fluid />
              <InputNumber v-model="ownPrices[model].output" :inputId="`ai-price-output-${idx}`" :aria-label="`Output price for ${model}`" :placeholder="pricePlaceholder(model, 'output')" :min="0" :maxFractionDigits="4" class="price-output" fluid />
            </template>
          </div>
        </div>
      </div>
      <div class="budget-toggle"><ToggleSwitch inputId="enforce-budget" v-model="form.enforce_budget" /><label for="enforce-budget">Enforce monthly budget limit</label></div>
      <div><label for="ai-budget">Monthly budget limit ($)</label><InputNumber inputId="ai-budget" v-model="form.monthly_budget" :min="0" :step=".5" :maxFractionDigits="2" fluid /></div>
    </div>
    <div class="actions"><Button label="Save Settings" class="save-btn" icon="pi pi-check" :loading="saving" @click="saveSettings" /></div>
    <Divider />
    <div class="usage-header"><h4>Usage & cost</h4><Button label="Refresh" icon="pi pi-refresh" text @click="loadUsage" /></div>
    <Message v-if="usage.month_unpriced_calls" severity="warn" class="unpriced-warning">{{ usage.month_unpriced_calls }} AI {{ usage.month_unpriced_calls === 1 ? 'call' : 'calls' }} this month used a model without a price and {{ usage.month_unpriced_calls === 1 ? 'is' : 'are' }} not in the month spend. Set its price under Prices.</Message>
    <div class="stats"><div><span>Month spend</span><strong>${{ usage.month_cost_usd?.toFixed(4) || '0.0000' }}</strong></div><div><span>All-time spend</span><strong>${{ usage.total_cost_usd?.toFixed(4) || '0.0000' }}</strong></div><div><span>Input tokens</span><strong>{{ usage.total_input_tokens?.toLocaleString() || '0' }}</strong></div><div><span>Output tokens</span><strong>{{ usage.total_output_tokens?.toLocaleString() || '0' }}</strong></div></div>
    <ul v-if="usage.breakdown_by_plugin?.length" class="usage-list"><li v-for="row in usage.breakdown_by_plugin" :key="row.calling_plugin"><span>{{ row.calling_plugin }}</span><Tag :value="`$${row.cost.toFixed(4)} (${row.call_count} calls)`" severity="secondary" /></li></ul>
    <span id="recent-ai-calls" class="section-title">Recent AI calls</span>
    <ul v-if="recentCalls.length" class="usage-list recent-calls" aria-labelledby="recent-ai-calls">
      <li v-for="call in recentCalls" :key="call.id">
        <span class="call-task">{{ call.calling_plugin }} · {{ call.call_type }}<small>{{ formatCallTime(call.timestamp) }}</small></span>
        <span class="call-model"><small>{{ call.model || '—' }}</small><small v-if="callCost(call)" class="call-cost">{{ callCost(call) }}</small><Tag v-if="call.tag" :value="call.tag.value" :severity="call.tag.severity" /></span>
      </li>
    </ul>
    <small v-else>No AI calls yet.</small>
  </div>
</template>
<style scoped>
.ai-settings { display: grid; gap: 1rem; }.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }.fields label { display: block; margin-bottom: .5rem; }.api-key, .models-section, .prices-section { grid-column: 1 / -1; }small, .stats span { color: var(--p-text-muted-color); }
.models-header { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .5rem; }.models-title, .section-title { font-weight: 500; }
.recent-calls li { flex-wrap: wrap; }.call-task, .call-model { display: flex; align-items: center; gap: .5rem; min-width: 0; overflow-wrap: anywhere; }.call-task small { margin-left: .25rem; white-space: nowrap; }.call-model { margin-left: auto; }
.prices-section { display: grid; gap: .5rem; }.price-rows { display: grid; gap: .5rem; }.price-row { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: .5rem; align-items: center; }.price-header span { color: var(--p-text-muted-color); font-size: .875rem; }.price-model { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; }.price-missing { color: var(--p-orange-600, var(--p-text-muted-color)); }
.model-rows { display: grid; gap: .5rem; }.model-row { display: grid; grid-template-columns: minmax(7rem, 1fr) minmax(8.5rem, 1fr) 2fr auto; gap: .5rem; align-items: center; }.row-spacer { width: 2.5rem; }
.budget-toggle, .actions, .usage-header, .usage-list li { display: flex; align-items: center; gap: .75rem; justify-content: space-between; }.budget-toggle label { margin: 0; }.actions { justify-content: flex-end; }h4 { margin: 0; }
.stats { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }.stats > div { padding: .75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-surface-50); }.stats strong { display: block; margin-top: .5rem; }.usage-list { padding: 0; list-style: none; display: grid; gap: .5rem; }
@media (max-width: 767px) { .fields { grid-template-columns: 1fr; }.price-row { grid-template-columns: 1fr 1fr; }.price-model { grid-column: 1 / -1; }.price-header { display: none; }.model-row { grid-template-columns: 1fr 1fr; }.call-task { flex-direction: column; align-items: flex-start; gap: 0; }.call-task small { margin-left: 0; } }
</style>
