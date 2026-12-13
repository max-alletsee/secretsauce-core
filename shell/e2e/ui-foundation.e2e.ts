import { test, expect } from './helpers/state'
import { login, chooseMember } from './helpers/ui'

test('Settings is pinned last and Plugins is not a separate navigation item', async ({ page }) => {
  await login(page)
  const nav = page.locator('nav:visible')
  await expect(nav.locator('a').last()).toHaveText('Settings')
  await expect(nav.getByRole('link', { name: 'Plugins', exact: true })).toHaveCount(0)
})

test('phone navigation shows always-visible bottom menu and navigates directly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page)
  await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveCount(0)
  const bottomNav = page.locator('nav.ss-bottom-nav')
  await expect(bottomNav).toBeVisible()
  await expect(bottomNav.locator('a').last()).toHaveText('Settings')
  await bottomNav.getByRole('link', { name: 'Recipes', exact: true }).click()
  await expect(page).toHaveURL(/\/recipes$/)
  await expect(bottomNav).toBeVisible()
})

test('themes apply live and survive reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await login(page)
  const colours: string[] = []
  for (const [id, label] of [['aura-tomato', 'Aura · Tomato'], ['nora-tomato', 'Nora · Tomato'], ['material-indigo', 'Material · Indigo'], ['lara-amber', 'Lara · Amber']]) {
    await page.goto('/settings?section=device')
    await page.getByLabel('Theme', { exact: true }).click()
    await page.getByRole('option', { name: label, exact: true }).click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem('ss-theme'))).toBe(id)
    const colour = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p-primary-color').trim())
    expect(colour).toBeTruthy()
    colours.push(colour)
    await page.reload()
    await expect(page.getByLabel('Theme', { exact: true })).toContainText(label)
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--p-primary-color').trim())).toBe(colour)
  }
  expect(colours[0]).toBe('#f43f5e') // Aura uses rose-500.
  expect(colours[1]).toBe('#e11d48') // Nora uses rose-600.
  expect(new Set([colours[0], colours[2], colours[3]]).size).toBe(3)
})

test('unknown themes and denied device storage do not break boot', async ({ page }) => {
  const pageErrors: string[] = [], consoleErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && !message.text().includes('401 (Unauthorized)')) consoleErrors.push(message.text()) })
  await login(page)
  await page.evaluate(() => localStorage.setItem('ss-theme', 'obsolete-theme'))
  await page.goto('/settings?section=device')
  await expect(page.getByLabel('Theme', { exact: true })).toContainText('Aura · Tomato')
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Denied', 'SecurityError') }
    Storage.prototype.setItem = () => { throw new DOMException('Denied', 'SecurityError') }
  })
  await page.reload()
  await expect(page.locator('nav:visible').getByRole('link', { name: 'Settings' })).toBeVisible()
  await expect(page.getByLabel('Theme', { exact: true })).toBeVisible()
  await chooseMember(page, 'Charlie')
  await page.getByRole('link', { name: 'Recipes', exact: true }).first().click()
  await expect(page.locator('.recipe-list-page')).toBeVisible()
  expect(pageErrors).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('versioned importmap bypasses stale cached unversioned vendor bundles', async ({ page }) => {
  // Model a pre-upgrade browser whose HTTP cache holds an immutable 1-year
  // entry at the legacy unversioned vendor URL (with no query string).
  await page.route('**/static/vendor/secretsauce-ui.js', async (route) => {
    if (new URL(route.request().url()).search === '') {
      await route.fulfill({
        status: 200,
        contentType: 'text/javascript; charset=utf-8',
        headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
        body: 'export const stalePreUpgrade = true;\n',
      })
    } else {
      await route.continue()
    }
  })

  const consoleErrors: string[] = []
  page.on('console', msg => { if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) consoleErrors.push(msg.text()) })

  await login(page)
  const date = await page.evaluate(() => {
    const day = new Date()
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
  })
  const recipe = await (await page.request.post('/api/recipes', {
    data: { title: 'Cache-busted Pasta', language: 'en', ingredients: [{ name: 'Pasta', quantity: 200, unit: 'g' }], steps: [{ instruction: 'Boil.' }] },
  })).json()
  const entry = await (await page.request.post('/api/timeline', {
    data: { date, meal_type: 'dinner', entry_type: 'recipe', recipe_id: recipe.id, title: recipe.title },
  })).json()
  try {
    await page.goto('/timeline')
    await expect(page.locator('nav:visible').getByRole('link', { name: 'Recipes', exact: true })).toBeVisible()
    const card = page.locator('.timeline-card').filter({ hasText: 'Cache-busted Pasta' })
    await expect(card).toBeVisible()
    await card.click()
    await page.getByRole('menuitem', { name: 'View recipe', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/recipes/${recipe.id}$`))
    await expect(page.getByRole('heading', { name: 'Cache-busted Pasta', exact: true })).toBeVisible()

    const importMap = await page.evaluate(() => {
      const el = document.querySelector('script[type="importmap"]')
      return el ? JSON.parse(el.textContent || '{}') : null
    })
    expect(importMap?.imports?.['@secretsauce/ui']).toMatch(/\/static\/vendor\/secretsauce-ui\.js\?v=[0-9a-f]{16}$/)
    expect(consoleErrors).toEqual([])
  } finally {
    const current = await page.request.get(`/api/timeline/${entry.id}`)
    if (current.ok()) await page.request.delete(`/api/timeline/${entry.id}?revision=${(await current.json()).revision}`)
    await page.request.delete(`/api/recipes/${recipe.group_id}`)
  }
})
