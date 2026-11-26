import { test, expect } from '@playwright/test'

//these only cover the client side validation, so no backend is needed
test.describe('auth form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth')
  })

  test('starts on sign in', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    await expect(page.getByPlaceholder('Choose a username')).toHaveCount(0)
  })

  test('can switch to sign up and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await expect(page.getByRole('heading', { name: 'Join the table' })).toBeVisible()
    await expect(page.getByPlaceholder('Choose a username')).toBeVisible()
    await expect(page.getByPlaceholder('Re-enter your password')).toBeVisible()

    await page.getByRole('button', { name: 'Sign in' }).first().click()
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('rejects an invalid email on signup', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('test-user')
    await page.getByPlaceholder('you@example.com').fill('not-an-email')
    await page.getByPlaceholder('Create a password').fill('ValidPass123')
    await page.getByPlaceholder('Re-enter your password').fill('ValidPass123')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText('Please enter a valid email address.')
  })

  test('sign up rejects a weak password', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('test-user')
    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Create a password').fill('short')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Password must be 8–25 characters and include uppercase, lowercase, and a number.',
    )
  })

  test('sign up rejects mismatched passwords', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('test-user')
    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Create a password').fill('password1')
    await page.getByPlaceholder('Re-enter your password').fill('password2')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText('Passwords do not match.')
  })

  test('show password toggles the input type', async ({ page }) => {
    const password = page.getByPlaceholder('Enter your password')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
  })
})
