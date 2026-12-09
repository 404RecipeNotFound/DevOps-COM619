import { test, expect, submitSignIn } from './fixtures'
import type { Page } from '@playwright/test'

const signUp = async (page: Page, email: string, password: string, confirm = password) => {
  await page.getByRole('button', { name: 'Sign up' }).first().click()
  await page.getByPlaceholder('Your first name').fill('New')
  await page.getByPlaceholder('Your surname').fill('Cook')
  await page.getByPlaceholder('you@example.com').fill(email)
  await page.getByPlaceholder('Create a password').fill(password)
  await page.getByPlaceholder('Re-enter your password').fill(confirm)
  await page.getByRole('button', { name: 'Create account' }).click()
}

test.describe('auth form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth')
  })

  test('starts on sign in', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    await expect(page.getByPlaceholder('Your first name')).toHaveCount(0)
  })

  test('can switch to sign up and back', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await expect(page.getByRole('heading', { name: 'Join the table' })).toBeVisible()
    await expect(page.getByPlaceholder('Your first name')).toBeVisible()
    await expect(page.getByPlaceholder('Re-enter your password')).toBeVisible()

    await page.getByRole('button', { name: 'Sign in' }).first().click()
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('sign in needs an email address', async ({ page }) => {
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText('Please enter your email address.')
  })

  test('sign in rejects the wrong password', async ({ page }) => {
    await submitSignIn(page, 'WrongPass1')
    await expect(page.getByRole('alert')).toHaveText('Email address or password is incorrect.')
  })

  test('signs in with an email address and stays signed in after a refresh', async ({ page }) => {
    await submitSignIn(page)
    await expect(page).toHaveURL('/')

    await page.reload()
    await expect(page.getByRole('banner').getByRole('button', { name: 'Test User' })).toBeVisible()
  })

  test('sign up rejects a weak password', async ({ page }) => {
    await signUp(page, 'new@example.com', 'short')
    await expect(page.getByRole('alert')).toHaveText(
      'Password must be 8-25 characters, with an uppercase letter, a lowercase letter and a number.',
    )
  })

  test('sign up rejects mismatched passwords', async ({ page }) => {
    await signUp(page, 'new@example.com', 'Password1', 'Password2')
    await expect(page.getByRole('alert')).toHaveText('Passwords do not match.')
  })

  test('sign up reports an email that is taken', async ({ page }) => {
    await signUp(page, 'testuser@example.com', 'Password1')
    await expect(page.getByRole('alert')).toHaveText(
      'We could not create your account. That email address may already be in use.',
    )
  })

  test('sign up creates the account and signs in', async ({ page, backend }) => {
    await signUp(page, 'new@example.com', 'Password1')

    await expect(page).toHaveURL('/')
    await expect(page.getByRole('banner').getByRole('button', { name: 'New Cook' })).toBeVisible()
    expect(backend.accounts.map((a) => a.email)).toContain('new@example.com')
  })

  test('show password toggles the input type', async ({ page }) => {
    const password = page.getByPlaceholder('Enter your password')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
  })
})
