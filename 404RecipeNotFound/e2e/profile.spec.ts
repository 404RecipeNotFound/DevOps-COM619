import { test, expect, signIn } from './fixtures'

//a 1x1 png, well under the 2MB limit
const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

test.describe('profile page', () => {
  test('sends signed out users to the sign in page', async ({ page }) => {
    await page.goto('/profile')
    await expect(page).toHaveURL('/auth?redirect=/profile')
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('a new account creates its profile from here', async ({ page, backend }) => {
    backend.addAccount({ username: 'newuser' })
    await signIn(page, 'newuser')
    await page.goto('/profile')

    await expect(page.getByText('Add your name to finish setting up your profile.')).toBeVisible()
    await page.getByPlaceholder('Your first name').fill('New')
    await page.getByPlaceholder('Your surname').fill('Cook')
    await page.getByRole('button', { name: 'Create profile' }).click()
    await expect(page.getByRole('status')).toHaveText('Your profile has been created.')

    expect(backend.profiles.at(-1)).toMatchObject({ first_name: 'New', surname: 'Cook' })
    await expect(page.getByText('Add your name to finish setting up your profile.')).toHaveCount(0)
  })

  test.describe('when signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await page.goto('/profile')
    })

    test('shows the profile form', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible()
      await expect(page.getByRole('main').getByText('testuser@example.com')).toBeVisible()
      await expect(page.getByText('Member since')).toBeVisible()
      await expect(page.getByPlaceholder('Your first name')).toHaveValue('Test')
      await expect(page.getByPlaceholder('Your surname')).toHaveValue('User')
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    })

    test('cancel throws away unsaved changes', async ({ page }) => {
      await page.getByPlaceholder('Your first name').fill('Someone')
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByPlaceholder('Your first name')).toHaveValue('Test')
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    })

    test('header shows the user and can log out', async ({ page, backend }) => {
      const header = page.getByRole('banner')
      const badge = header.getByRole('button', { name: 'Test User' })
      await expect(badge).toBeVisible()

      await badge.click()
      await header.getByRole('button', { name: 'Sign out' }).click()
      await expect(page).toHaveURL('/')
      await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
      expect(backend.signedIn).toBeNull()
    })

    test('can change name and it is kept after a refresh', async ({ page }) => {
      await page.getByPlaceholder('Your first name').fill('Chef')
      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('status')).toHaveText('Your profile has been updated.')

      await page.reload()
      await expect(page.getByPlaceholder('Your first name')).toHaveValue('Chef')
    })

    test('rejects clearing a saved name', async ({ page }) => {
      await page.getByPlaceholder('Your first name').fill('   ')
      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('alert')).toHaveText('Please enter your first name.')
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

    test('rejects images over 2MB', async ({ page }) => {
      await page.getByLabel('Profile picture').setInputFiles({
        name: 'big.png',
        mimeType: 'image/png',
        buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
      })
      await expect(page.getByRole('alert')).toHaveText('Please choose an image smaller than 2MB.')
    })
  })
})
