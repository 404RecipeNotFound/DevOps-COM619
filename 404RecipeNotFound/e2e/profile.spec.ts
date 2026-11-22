import { test, expect, type Page } from '@playwright/test'

//a 1x1 png, small enough to pass the 1MB limit
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

//these use the mocked auth/user services, so no backend is needed
const signIn = async (page: Page) => {
  await page.goto('/auth')
  await page.getByPlaceholder('you@example.com').fill('test@example.com')
  await page.getByPlaceholder('Enter your password').fill('password1')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')
}

test.describe('profile page', () => {
  test('sends signed out users to the sign in page', async ({ page }) => {
    await page.goto('/profile')
    await expect(page).toHaveURL('/auth?redirect=/profile')
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await page.goto('/profile')
    })

    test('shows the profile form', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()
      await expect(page.getByRole('main').getByText('test@example.com')).toBeVisible()
      await expect(page.getByText('Member since')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    })

    test('cancel throws away unsaved changes', async ({ page }) => {
      await page.getByPlaceholder('Your name').fill('Someone Else')
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByPlaceholder('Your name')).toHaveValue('')
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    })

    test('header shows the user and can log out', async ({ page }) => {
      const header = page.getByRole('banner')
      const badge = header.getByRole('button', { name: 'test@example.com' })
      await expect(badge).toBeVisible()

      await badge.click()
      await header.getByRole('button', { name: 'Sign out' }).click()
      await expect(page).toHaveURL('/')
      await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
    })

    test('can change name and it is kept after a refresh', async ({ page }) => {
      await page.getByPlaceholder('Your name').fill('Test User')
      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('status')).toHaveText('Your profile has been updated.')

      await page.reload()
      await expect(page.getByPlaceholder('Your name')).toHaveValue('Test User')
    })

    test('rejects clearing a saved name', async ({ page }) => {
      await page.getByPlaceholder('Your name').fill('Test User')
      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('status')).toHaveText('Your profile has been updated.')

      await page.getByPlaceholder('Your name').fill('   ')
      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('alert')).toHaveText('Please enter your name.')
    })

    test('can change profile picture', async ({ page }) => {
      await page.getByLabel('Profile picture').setInputFiles({
        name: 'avatar.png',
        mimeType: 'image/png',
        buffer: tinyPng,
      })
      await expect(page.getByAltText('Your profile picture')).toHaveAttribute('src', /^blob:/)

      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('status')).toHaveText('Your profile has been updated.')

      await page.reload()
      await expect(page.getByAltText('Your profile picture')).toHaveAttribute(
        'src',
        /^data:image\/png/,
      )
    })

    test('rejects the wrong file type', async ({ page }) => {
      await page.getByLabel('Profile picture').setInputFiles({
        name: 'notes.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('not an image'),
      })
      await expect(page.getByRole('alert')).toHaveText('Please choose a JPG, PNG or WebP image.')
    })

    test('rejects images over 1MB', async ({ page }) => {
      await page.getByLabel('Profile picture').setInputFiles({
        name: 'big.png',
        mimeType: 'image/png',
        buffer: Buffer.alloc(1024 * 1024 + 1),
      })
      await expect(page.getByRole('alert')).toHaveText('Please choose an image smaller than 1MB.')
    })
  })
})
