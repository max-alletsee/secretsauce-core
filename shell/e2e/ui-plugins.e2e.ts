import type { Page } from '@playwright/test'
import { test, expect } from './helpers/state'
import { login, chooseMember } from './helpers/ui'

test.use({ actionTimeout: 5000 })

async function createRecipe(page: Page, data: Record<string, unknown>) {
  const response = await page.request.post('/api/recipes', { data: { language: 'en', ...data } })
  expect(response.status(), await response.text()).toBe(201)
  return response.json()
}

async function plannedMeal(page: Page, title: string) {
  await login(page)
  const date = await page.evaluate(() => {
    const day = new Date()
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
  })
  const response = await page.request.post('/api/timeline', { data: { date, meal_type: 'dinner', title, servings_override: 3 } })
  expect(response.status()).toBe(201)
  const entry = await response.json()
  await page.getByRole('link', { name: 'Timeline', exact: true }).first().click()
  await page.reload()
  const card = page.locator('.timeline-card').filter({ hasText: title })
  await expect(card).toBeVisible()
  return { entry, card }
}

test('translation_is_reachable_from_recipe_actions', async ({ page }) => {
  await login(page)
  await page.request.put('/api/x/core-ai-provider/settings', { data: { provider: 'openai', openai_api_key: 'e2e-test-key' } })
  const source = await (await page.request.post('/api/recipes', { data: { title: 'Translation source pasta', language: 'en', ingredients: [{ name: 'Tomatoes', quantity: 400, unit: 'g' }], steps: [{ instruction: 'Cook pasta.' }] } })).json()
  try {
    await page.goto(`/recipes/${source.id}`)
    await page.getByRole('button', { name: 'Actions', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Translate…', exact: true }).click()
    await page.getByRole('combobox', { name: 'Target language' }).click()
    await page.getByRole('option', { name: 'Spanish', exact: true }).click()
    await page.getByRole('button', { name: 'Translate recipe', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Pasta traducida', exact: true })).toBeVisible()
    await page.reload()
    await expect(page.locator('.recipe-detail-page')).toContainText('Tomates')
    await expect(page.locator('.recipe-detail-page')).toContainText('Cocinar la pasta.')
    const translated = await (await page.request.get(new URL(page.url()).pathname.replace('/recipes/', '/api/recipes/'))).json()
    expect(translated.language).toBe('es')
    expect(translated.group_id).toBe(source.group_id)
  } finally {
    await page.request.delete(`/api/recipes/${source.group_id}`)
  }
})

test('translator explains unavailable AI without losing the source', async ({ page }) => {
  await login(page)
  const source = await (await page.request.post('/api/recipes', { data: { title: 'Unavailable translation source', language: 'en' } })).json()
  await page.request.put('/api/x/core-ai-provider/settings', { data: { provider: 'openai', openai_api_key: '' } })
  try {
    await page.goto(`/recipes/${source.id}`)
    await page.getByRole('button', { name: 'Actions', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Translate…', exact: true }).click()
    await page.getByRole('button', { name: 'Translate recipe', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('AI isn’t set up yet')
    await page.getByRole('button', { name: 'Open AI settings', exact: true }).click()
    await expect(page).toHaveURL(/\/settings\?section=core-ai-provider$/)
    await expect(page.locator('#settings-core-ai-provider').getByLabel('Model name', { exact: true })).toBeVisible()
    expect((await page.request.get(`/api/recipes/${source.id}`)).status()).toBe(200)
  } finally {
    await page.request.put('/api/x/core-ai-provider/settings', { data: { provider: 'openai', openai_api_key: 'e2e-test-key' } })
    await page.request.delete(`/api/recipes/${source.group_id}`)
  }
})

test('planner uses household slots and schedules through its rendered sidebar', async ({ page }) => {
  await login(page)
  const household = await (await page.request.get('/api/household')).json()
  await page.request.put('/api/x/core-ai-provider/settings', { data: { provider: 'openai', openai_api_key: 'e2e-test-key' } })
  await page.request.patch('/api/household', { data: { meal_types: [{ id: 'supper', label: 'Evening supper' }] } })
  let suggestion: any
  try {
    await page.goto('/timeline')
    const planner = page.locator('.meal-planner-widget')
    await expect(planner).toBeVisible()
    await planner.getByRole('combobox', { name: 'Meal slot', exact: true }).click()
    await expect(page.getByRole('option', { name: 'Evening supper', exact: true })).toBeVisible()
    await page.getByRole('option', { name: 'Evening supper', exact: true }).click()
    const generated = page.waitForResponse(response => response.url().endsWith('/core-meal-planner-ai/generate') && response.request().method() === 'POST')
    await planner.getByRole('button', { name: 'Generate suggestions', exact: true }).click()
    suggestion = (await (await generated).json()).suggestions[0]
    await expect(planner).toContainText(suggestion.recipe_title)
    await planner.getByRole('button', { name: 'Add to schedule', exact: true }).first().click()
    await expect(planner).toContainText('Scheduled')
    const plan = await (await page.request.get(`/api/x/core-meal-planner-ai/plans/${suggestion.plan_id}`)).json()
    suggestion = plan.suggestions[0]
    const entry = await (await page.request.get(`/api/timeline/${suggestion.timeline_entry_id}`)).json()
    expect(entry.recipe_id).toBe(suggestion.recipe_id)
    expect(entry.meal_type).toBe('supper')
    expect(entry.note).toBeNull()
  } finally {
    await page.request.patch('/api/household', { data: { meal_types: household.meal_types } })
    if (suggestion?.timeline_entry_id) {
      const entry = await (await page.request.get(`/api/timeline/${suggestion.timeline_entry_id}`)).json()
      await page.request.delete(`/api/timeline/${entry.id}?revision=${entry.revision}`)
    }
  }
})

test('planner uses configured decision model and reveals more choices without rerunning AI', async ({ page }) => {
  await login(page)
  const originalAi = await (await page.request.get('/api/x/core-ai-provider/settings')).json()
  const originalPlanner = await (await page.request.get('/api/plugins/core-meal-planner-ai/config')).json()
  const created: any[] = []
  let acceptedEntry: any = null

  try {
    // Configure built-in decision model via AI & Budget UI
    await page.goto('/settings?section=core-ai-provider')
    const aiPanel = page.locator('#settings-core-ai-provider')
    await expect(aiPanel.getByLabel('Decision model key', { exact: true })).toHaveValue('decision')
    await aiPanel.getByLabel('Decision model name', { exact: true }).fill('gpt-6-luna')
    await aiPanel.getByRole('button', { name: 'Save Settings', exact: true }).click()
    await expect.poll(async () => (await (await page.request.get('/api/x/core-ai-provider/settings')).json()).models.decision).toBe('gpt-6-luna')

    // Ensure meal planner uses default 'decision'
    await page.request.put('/api/plugins/core-meal-planner-ai/config', {
      data: { generate_model_key: 'decision', condense_model_key: 'default' },
    })

    // Seed 3 additional recipes (plus seeded Grandma's Tomato Pasta = 4 total)
    for (const title of ['Decision Chili', 'Decision Stir Fry', 'Decision Tacos']) {
      created.push(await createRecipe(page, {
        title,
        total_time_minutes: 30,
        ingredients: [{ name: 'Olive Oil', quantity: 1, unit: 'tbsp' }],
        steps: [{ instruction: `Cook ${title} until done.` }],
      }))
    }

    await page.goto('/timeline')
    const planner = page.locator('.meal-planner-widget')
    await expect(planner).toBeVisible()

    // Track number of /generate calls
    let generateCount = 0
    page.on('request', req => {
      if (req.url().endsWith('/core-meal-planner-ai/generate') && req.method() === 'POST') {
        generateCount += 1
      }
    })

    // Set days to 2 so initial reveal shows 2 and "Show more" reveals the rest
    const daysInput = planner.locator('#planner-days')
    await daysInput.fill('2')

    const generated = page.waitForResponse(r => r.url().endsWith('/core-meal-planner-ai/generate') && r.request().method() === 'POST')
    await planner.getByRole('button', { name: 'Generate suggestions', exact: true }).click()
    const payload = await (await generated).json()
    expect(payload.mode).toBe('decision')
    expect(payload.suggestions.length).toBeGreaterThanOrEqual(4)
    expect(generateCount).toBe(1)

    // Initially displays 2 cards, no probability badge, and has "Show more" button
    await expect(planner.locator('.sug-card')).toHaveCount(2)
    await expect(planner).not.toContainText('% match')
    const showMoreBtn = planner.getByRole('button', { name: 'Show more', exact: true })
    await expect(showMoreBtn).toBeVisible()

    // Clicking "Show more" reveals remaining items WITHOUT another /generate request
    await showMoreBtn.click()
    await expect(planner.locator('.sug-card')).toHaveCount(payload.suggestions.length)
    expect(generateCount).toBe(1)

    // Accept one suggestion and confirm Timeline Entry has no AI note
    const accepted = page.waitForResponse(r => r.url().includes('/core-meal-planner-ai/suggestions/') && r.url().endsWith('/accept'))
    await planner.getByRole('button', { name: 'Add to schedule', exact: true }).first().click()
    const acceptedSug = await (await accepted).json()
    acceptedEntry = await (await page.request.get(`/api/timeline/${acceptedSug.timeline_entry_id}`)).json()
    expect(acceptedEntry.note).toBeNull()
  } finally {
    if (acceptedEntry) {
      await page.request.delete(`/api/timeline/${acceptedEntry.id}?revision=${acceptedEntry.revision}`)
    }
    for (const r of created) {
      await page.request.delete(`/api/recipes/${r.group_id}`)
    }
    await page.request.put('/api/x/core-ai-provider/settings', {
      data: { ...originalAi, openai_api_key: 'e2e-test-key' },
    })
    await page.request.put('/api/plugins/core-meal-planner-ai/config', { data: originalPlanner })
  }
})

test('shopping navigation aggregates scheduled quantities and keeps checked state after reload', async ({ page }) => {
  await login(page)
  const recipe = await createRecipe(page, { title: 'Shopping test soup', servings: 2, ingredients: [{ name: 'Shopping test carrots', quantity: 200, unit: 'g' }] })
  const date = await page.evaluate(() => new Date().toLocaleDateString('en-CA'))
  const entry = await (await page.request.post('/api/timeline', { data: { date, meal_type: 'dinner', recipe_id: recipe.id, servings_override: 4 } })).json()
  let manual: any
  try {
    await page.getByRole('link', { name: 'Shopping list', exact: true }).first().click()
    await expect(page).toHaveURL(/\/shopping-list$/)
    const item = page.locator('.shopping-item').filter({ hasText: 'Shopping test carrots' })
    await expect(item).toContainText('400 g')
    await item.getByRole('checkbox').check()
    await page.reload()
    await expect(item.getByRole('checkbox')).toBeChecked()
    await page.getByLabel('Extra item name', { exact: true }).fill('Browser test coffee')
    await page.getByRole('button', { name: 'Add item', exact: true }).click()
    const extra = page.locator('.shopping-item').filter({ hasText: 'Browser test coffee' })
    await expect(extra).toBeVisible()
    const rows = await (await page.request.get('/api/x/core-shopping-list')).json()
    manual = rows.items.find((row: any) => row.name === 'Browser test coffee')
    await extra.getByRole('checkbox').check()
    await page.reload()
    await expect(extra.getByRole('checkbox')).toBeChecked()
  } finally {
    await page.request.post('/api/x/core-shopping-list/toggle', { data: { key: 'shopping test carrots_g', checked: false } })
    if (manual) await page.request.delete(`/api/x/core-shopping-list/items/${manual.id}`)
    await page.request.delete(`/api/timeline/${entry.id}?revision=${entry.revision}`)
    await page.request.delete(`/api/recipes/${recipe.group_id}`)
  }
})

test('recipe search sends the query to the kernel and hides unrelated recipes', async ({ page }) => {
  await login(page)
  const matching = await createRecipe(page, { title: 'Unique basil search recipe' })
  const other = await createRecipe(page, { title: 'Unrelated oatmeal search recipe' })
  try {
    await page.goto('/recipes')
    await expect(page.locator('.recipe-card').filter({ hasText: other.title })).toBeVisible()
    await page.locator('input[type=search]').fill('Unique basil')
    await expect(page.locator('.recipe-card').filter({ hasText: matching.title })).toBeVisible()
    await expect(page.locator('.recipe-card').filter({ hasText: other.title })).toHaveCount(0)
  } finally {
    await page.request.delete(`/api/recipes/${matching.group_id}`)
    await page.request.delete(`/api/recipes/${other.group_id}`)
  }
})

test('shortlist action persists and sidebar link uses shell navigation', async ({ page }) => {
  await login(page)
  const recipe = await createRecipe(page, { title: 'Sidebar test recipe' })
  try {
    await page.goto(`/recipes/${recipe.id}`)
    await page.getByRole('button', { name: 'Add to shortlist', exact: true }).click()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Remove from shortlist', exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Timeline', exact: true }).first().click()
    await page.evaluate(() => { (window as any).__shortlistSentinel = 'alive' })
    await page.locator('.shortlist-sidebar').getByRole('link', { name: 'Sidebar test recipe', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/recipes/${recipe.id}$`))
    expect(await page.evaluate(() => (window as any).__shortlistSentinel)).toBe('alive')
  } finally {
    await page.request.delete(`/api/x/core-shortlist/${recipe.id}`)
    await page.request.delete(`/api/recipes/${recipe.group_id}`)
  }
})

test('ratings use the actual selected member on a cooked timeline entry and reload the per-member vote', async ({ page }) => {
  await login(page)
  const members = await (await page.request.get('/api/members')).json()
  const member = members.find((row: any) => row.name === 'Alex')
  const date = await page.evaluate(() => new Date().toLocaleDateString('en-CA'))
  const entry = await (await page.request.post('/api/timeline', { data: { date, meal_type: 'dinner', title: 'Ratings test meal', servings_override: 2, status: 'cooked' } })).json()
  try {
    await page.goto('/timeline')
    await chooseMember(page, member.name)
    const card = page.locator('.timeline-card').filter({ hasText: 'Ratings test meal' })
    await card.locator('.upvote-btn').click()
    await expect.poll(async () => (await (await page.request.get(`/api/x/core-ratings?timeline_entry_id=${entry.id}`)).json()).scores).toEqual([{ member_id: member.id, score: 1 }])
    await page.reload()
    await expect(card.locator('.upvote-btn')).toHaveAttribute('aria-pressed', 'true')
    await card.locator('.upvote-btn').click()
    await expect.poll(async () => (await (await page.request.get(`/api/x/core-ratings?timeline_entry_id=${entry.id}`)).json()).scores).toEqual([])
  } finally {
    await page.request.delete(`/api/x/core-ratings?timeline_entry_id=${entry.id}&member_id=${member.id}`)
    await page.request.delete(`/api/timeline/${entry.id}?revision=${entry.revision}`)
  }
})

test('mark_cooked_uses_the_real_outbox_and_persists', async ({ page }) => {
  const { entry, card } = await plannedMeal(page, 'Outbox kitchen meal')
  await card.locator('.timeline-card-main').click()
  await page.getByRole('menuitem', { name: 'Mark as cooked', exact: true }).click({ timeout: 5000 })
  await expect.poll(async () => {
    const rows = await (await page.request.get(`/api/timeline?from=${entry.date}&to=${entry.date}`)).json()
    return rows.find((row: any) => row.id === entry.id)?.status
  }).toBe('cooked')
  await page.reload()
  const cookedCard = page.locator('.timeline-card').filter({ hasText: 'Outbox kitchen meal' })
  await expect(cookedCard.getByTitle('Cooked')).toBeVisible()
  await expect(cookedCard).toContainText('3 servings')
  await expect(cookedCard.locator('.vote-rating')).toBeVisible()
})

test('removing a planned meal confirms, persists and does not reload the document', async ({ page }) => {
  const { entry, card } = await plannedMeal(page, 'Remove kitchen meal')
  await page.evaluate(() => { (window as any).__uiSentinel = 'alive' })
  await card.locator('.timeline-card-main').click()
  await page.getByRole('menuitem', { name: 'Remove from plan', exact: true }).click({ timeout: 5000 })
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('alertdialog')).not.toBeVisible()
  await expect(card).toBeVisible()
  await card.locator('.timeline-card-main').click()
  await page.getByRole('menuitem', { name: 'Remove from plan', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(card).toHaveCount(0)
  expect((await page.request.get(`/api/timeline/${entry.id}`)).status()).toBe(404)
  expect(await page.evaluate(() => (window as any).__uiSentinel)).toBe('alive')
})
