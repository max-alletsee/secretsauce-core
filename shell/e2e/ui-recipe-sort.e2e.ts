import type { APIRequestContext, Page } from '@playwright/test'
import { test, expect } from './helpers/state'
import { login } from './helpers/ui'

test.setTimeout(60000)

function localDate(offset: number) {
  const date = new Date(); date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Banana cooked 3× (once on its German translation, once planned then marked cooked), Apple 1×, Cherry only planned. */
async function seedCookingHistory(request: APIRequestContext) {
  const recipe = async (title: string, extra: Record<string, unknown> = {}) => {
    const res = await request.post('/api/recipes', { data: { title, language: 'en', ...extra } })
    expect(res.status(), await res.text()).toBe(201)
    return res.json()
  }
  const meal = async (target: any, offset: number, status = 'cooked') => {
    const res = await request.post('/api/timeline', { data: { date: localDate(offset), meal_type: 'dinner', recipe_id: target.id, status } })
    expect(res.status(), await res.text()).toBe(201)
    return res.json()
  }
  const apple = await recipe('Sortcheck Apple')
  const banana = await recipe('Sortcheck Banana')
  const bananaDe = await recipe('Sortcheck Bananenbrot', { language: 'de', group_id: banana.group_id })
  const cherry = await recipe('Sortcheck Cherry')
  await meal(banana, -10)
  await meal(bananaDe, -5)
  const planned = await meal(banana, -3, 'planned')
  const patched = await request.patch(`/api/timeline/${planned.id}`, { data: { revision: planned.revision, status: 'cooked' } })
  expect(patched.ok(), await patched.text()).toBe(true)
  await meal(apple, -12)
  await meal(cherry, -4, 'planned')
  await meal(cherry, -8, 'planned')
}

const sortBox = (page: Page) => page.getByRole('combobox', { name: 'Sort recipes' })
const listSort = (url: string) => new URL(url).searchParams.get('sort')
const isList = (url: string) => new URL(url).pathname.endsWith('/api/recipes')

async function pickSort(page: Page, label: string) {
  await sortBox(page).click()
  await page.getByRole('option', { name: label, exact: true }).click()
}
async function menuLabels(page: Page) {
  await sortBox(page).click()
  const labels = await page.getByRole('option').allTextContents()
  await page.keyboard.press('Escape')
  return labels.map(label => label.trim())
}

test('Most cooked counts cooked meals across translations and survives a reload', async ({ page, request }) => {
  await login(page)
  await seedCookingHistory(request)
  await page.goto('/recipes')
  await expect(sortBox(page)).toHaveText('Title (A–Z)')

  const sorted = page.waitForRequest(r => isList(r.url()) && listSort(r.url()) === '-times_cooked,-last_cooked')
  await pickSort(page, 'Most cooked')
  await sorted
  const cards = page.locator('.recipe-card').filter({ hasText: 'Sortcheck' })
  await expect(cards.locator('h3')).toHaveText(['Sortcheck Banana', 'Sortcheck Apple', 'Sortcheck Cherry'])
  await expect(cards.locator('.sort-hint')).toHaveText(['Cooked 3×', 'Cooked 1×', 'Never cooked'])
  expect(await page.evaluate(() => localStorage.getItem('secretsauce:recipe_sort'))).toBe('most-cooked')

  await page.reload()
  await expect(sortBox(page)).toHaveText('Most cooked')
  await expect(cards.locator('h3')).toHaveText(['Sortcheck Banana', 'Sortcheck Apple', 'Sortcheck Cherry'])

  await pickSort(page, 'Not cooked lately')
  await expect(cards.locator('h3')).toHaveText(['Sortcheck Cherry', 'Sortcheck Apple', 'Sortcheck Banana'])
  await expect(cards.locator('.sort-hint').first()).toHaveText('Never cooked')
})

test('every sort the menu offers loads from the server without an error', async ({ page, request }) => {
  await login(page)
  await seedCookingHistory(request)
  const failed: string[] = []
  page.on('response', response => { if (isList(response.url()) && response.status() !== 200) failed.push(`${response.status()} ${response.url()}`) })
  await page.goto('/recipes')

  const labels = await menuLabels(page)
  expect(labels).toEqual(['Title (A–Z)', 'Newest first', 'Oldest first', 'Most cooked', 'Not cooked lately', 'Top rated', 'Prep time', 'Random'])
  for (const label of labels.slice(1)) {
    const loaded = page.waitForResponse(r => isList(r.url()))
    await pickSort(page, label)
    expect((await loaded).status()).toBe(200)
    await expect(sortBox(page)).toHaveText(label)
    await expect(page.locator('.recipe-card').filter({ hasText: 'Sortcheck Banana' })).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'Shuffle' })).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search recipes' }).fill('Sortcheck')
  await expect(sortBox(page)).toHaveText('Best match')
  await expect(page.locator('.recipe-card')).toHaveCount(3)
  expect(failed).toEqual([])
})

test('a random order stays put for the session until shuffled', async ({ page, request }) => {
  await login(page)
  await seedCookingHistory(request)
  await page.goto('/recipes')
  const shuffled = page.waitForRequest(r => isList(r.url()) && /^random:\d+$/.test(listSort(r.url()) || ''))
  await pickSort(page, 'Random')
  const seeded = listSort((await shuffled).url())

  await page.locator('.recipe-card').filter({ hasText: 'Sortcheck Apple' }).locator('h3 button').click()
  await expect(page).toHaveURL(/\/recipes\/.+/)
  const again = page.waitForRequest(r => isList(r.url()))
  await page.goBack()
  expect(listSort((await again).url())).toBe(seeded)

  const reshuffled = page.waitForRequest(r => isList(r.url()))
  await page.getByRole('button', { name: 'Shuffle' }).click()
  const next = listSort((await reshuffled).url())
  expect(next).toMatch(/^random:\d+$/)
  expect(next).not.toBe(seeded)
})

test('Recipe Sorting settings switch options off and reorder the menu on this device', async ({ page }) => {
  await login(page)
  await page.goto('/settings?section=recipe-sorting')
  await page.getByRole('switch', { name: 'Show Prep time' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Move Most cooked up' }).click()

  await page.goto('/recipes')
  await expect(sortBox(page)).toHaveText('Most cooked')
  expect(await menuLabels(page)).toEqual(['Most cooked', 'Title (A–Z)', 'Newest first', 'Oldest first', 'Not cooked lately', 'Top rated', 'Random'])
  await pickSort(page, 'Random')

  // Switching off the saved sort falls back to the first option that is on.
  await page.goto('/settings?section=recipe-sorting')
  await page.getByRole('switch', { name: 'Show Random' }).click()
  await page.goto('/recipes')
  await expect(sortBox(page)).toHaveText('Most cooked')

  // The last option that is on cannot be switched off.
  await page.goto('/settings?section=recipe-sorting')
  for (const label of ['Title (A–Z)', 'Newest first', 'Oldest first', 'Not cooked lately', 'Top rated']) {
    await page.getByRole('switch', { name: `Show ${label}` }).click()
  }
  await expect(page.getByRole('switch', { name: 'Show Most cooked' })).toBeDisabled()
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Show Most cooked' })).toBeChecked()
  await expect(page.getByRole('switch', { name: 'Show Most cooked' })).toBeDisabled()
})
