import { test, expect } from '@playwright/test'

//these only cover the client side validation, so no backend is needed
test.describe('auth form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth')
  })

  test('starts on sign in', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    await expect(page.getByPlaceholder('Your name')).toHaveCount(0)
  })

  test('can switch to sign up and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await expect(page.getByRole('heading', { name: 'Join the table' })).toBeVisible()
    await expect(page.getByPlaceholder('Your name')).toBeVisible()
    await expect(page.getByPlaceholder('Re-enter your password')).toBeVisible()

    await page.getByRole('button', { name: 'Sign in' }).first().click()
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('rejects an invalid email', async ({ page }) => {
    await page.getByPlaceholder('you@example.com').fill('not-an-email')
    await page.getByPlaceholder('Enter your password').fill('password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText('Please enter a valid email address.')
  })

  test('sign up rejects a weak password', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Your name').fill('Test User')
    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Create a password').fill('short')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Password must be at least 8 characters, with a letter and a number.',
    )
  })

  test('sign up rejects mismatched passwords', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Your name').fill('Test User')
    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Create a password').fill('password1')
    await page.getByPlaceholder('Re-enter your password').fill('password2')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText('Passwords do not match.')
  })

  test('shows the GitHub button on sign in and sign up', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Continue with GitHub' })).toBeVisible()
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await expect(page.getByRole('button', { name: 'Continue with GitHub' })).toBeVisible()
  })

  test('GitHub callback with a bad state shows an error', async ({ page }) => {
    await page.goto('/auth/github/callback?code=abc&state=not-started')
    await expect(page.getByRole('heading', { name: 'Sign in failed' })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveText(
      'We could not verify your GitHub sign in, please try again.',
    )
  })

  test('show password toggles the input type', async ({ page }) => {
    const password = page.getByPlaceholder('Enter your password')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
  })
})
