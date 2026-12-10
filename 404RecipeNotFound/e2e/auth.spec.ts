import { test, expect } from './fixtures'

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

  test('sign in needs a username', async ({ page }) => {
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText('Please enter your username.')
  })

  test('sign in rejects the wrong password', async ({ page }) => {
    await page.getByPlaceholder('Your username').fill('testuser')
    await page.getByPlaceholder('Enter your password').fill('WrongPass1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText('Username or password is incorrect.')
  })

  test('signs in with a username and stays signed in after a refresh', async ({ page }) => {
    await page.getByPlaceholder('Your username').fill('testuser')
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/')

    //the session is the backend's cookie, so a refresh asks /recipe/me rather than reading storage
    await page.reload()
    await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toHaveCount(0)
  })

  test('sign up rejects a weak password', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('newuser')
    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Create a password').fill('short')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Password must be 8-25 characters, with an uppercase letter, a lowercase letter and a number.',
    )
  })

  test('sign up rejects mismatched passwords', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('newuser')
    await page.getByPlaceholder('you@example.com').fill('test@example.com')
    await page.getByPlaceholder('Create a password').fill('Password1')
    await page.getByPlaceholder('Re-enter your password').fill('Password2')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText('Passwords do not match.')
  })

  test('sign up reports a username that is taken', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('testuser')
    await page.getByPlaceholder('you@example.com').fill('another@example.com')
    await page.getByPlaceholder('Create a password').fill('Password1')
    await page.getByPlaceholder('Re-enter your password').fill('Password1')
    await page.getByRole('checkbox', { name: /I agree to the Privacy Policy/ }).check()
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByRole('alert')).toHaveText('That username or email is already in use.')
  })

  test('sign up links to both policies, which open in a new tab', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    const form = page.locator('form')
    await expect(form.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/policies/privacy-policy',
    )
    await expect(form.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'target',
      '_blank',
    )
    await expect(form.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute(
      'href',
      '/policies/terms-of-use',
    )
    await expect(form.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute(
      'target',
      '_blank',
    )
  })

  test('sign up is blocked until the policies are agreed to', async ({ page, backend }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    const agree = page.getByRole('checkbox', { name: /I agree to the Privacy Policy/ })
    await expect(agree).not.toBeChecked()

    await page.getByPlaceholder('Choose a username').fill('newuser')
    await page.getByPlaceholder('you@example.com').fill('new@example.com')
    await page.getByPlaceholder('Create a password').fill('Password1')
    await page.getByPlaceholder('Re-enter your password').fill('Password1')
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page.getByRole('alert')).toHaveText(
      'Please agree to the Privacy Policy and Terms of Use.',
    )
    expect(backend.accounts.map((a) => a.username)).not.toContain('newuser')
  })

  test('sign up creates the account and signs in', async ({ page, backend }) => {
    await page.getByRole('button', { name: 'Sign up' }).first().click()
    await page.getByPlaceholder('Choose a username').fill('newuser')
    await page.getByPlaceholder('you@example.com').fill('new@example.com')
    await page.getByPlaceholder('Create a password').fill('Password1')
    await page.getByPlaceholder('Re-enter your password').fill('Password1')
    await page.getByRole('checkbox', { name: /I agree to the Privacy Policy/ }).check()
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(page).toHaveURL('/')
    expect(backend.accounts.map((a) => a.username)).toContain('newuser')
    expect(backend.signedIn).toBe('newuser')
  })

  test('show password toggles the input type', async ({ page }) => {
    const password = page.getByPlaceholder('Enter your password')
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
  })
})
