import { test, expect } from '@playwright/test'

test.describe('desktop navigation', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('sign in link goes to the auth page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('banner').getByRole('link', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/auth')
    await expect(page).toHaveTitle('404RecipeNotFound - Sign in')
  })

  test('back to home link returns to the home page', async ({ page }) => {
    await page.goto('/auth')
    await page.getByRole('link', { name: 'Back to Home' }).click()
    await expect(page).toHaveURL('/')
  })

  test('hamburger button is hidden', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Toggle navigation menu' })).toBeHidden()
  })
})

test.describe('mobile navigation', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('hamburger opens and closes the menu', async ({ page }) => {
    await page.goto('/')
    const hamburger = page.getByRole('button', { name: 'Toggle navigation menu' })
    const signIn = page.getByRole('link', { name: 'Sign in' })

    await expect(hamburger).toHaveAttribute('aria-expanded', 'false')
    await expect(signIn).toBeHidden()

    await hamburger.click()
    await expect(hamburger).toHaveAttribute('aria-expanded', 'true')
    await expect(signIn).toBeVisible()

    await hamburger.click()
    await expect(hamburger).toHaveAttribute('aria-expanded', 'false')
    await expect(signIn).toBeHidden()
  })

  test('menu link navigates to the auth page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Toggle navigation menu' }).click()
    await page.getByRole('link', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/auth')
  })
})
