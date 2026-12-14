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

  test('an account without a name just shows its email', async ({ page, backend }) => {
    backend.addAccount({ username: 'newuser' })
    await signIn(page, 'newuser')
    await page.goto('/profile')

    await expect(page.getByRole('main').getByText('newuser@example.com')).toBeVisible()
    await expect(page.getByText('Name', { exact: true })).toHaveCount(0)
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
      await expect(page.getByLabel('First name')).toHaveValue('Test')
      await expect(page.getByLabel('Surname')).toHaveValue('User')
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    })

    test('changes the name, and the header follows', async ({ page, backend }) => {
      await page.getByLabel('First name').fill('Sam')
      await page.getByLabel('Surname').fill('Taylor')
      await page.getByRole('button', { name: 'Save changes' }).click()

      await expect(page.getByRole('status')).toHaveText('Your name has been updated.')
      await expect(
        page.getByRole('banner').getByRole('button', { name: 'Sam Taylor' }),
      ).toBeVisible()
      expect(backend.accounts.find((a) => a.username === 'testuser')).toMatchObject({
        firstName: 'Sam',
        surname: 'Taylor',
      })
    })

    test('cancel throws away a picked picture', async ({ page }) => {
      await page.getByLabel('Profile picture').setInputFiles({
        name: 'avatar.png',
        mimeType: 'image/png',
        buffer: tinyPng,
      })
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeEnabled()
      await page.getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    })

    test('header shows the user and can log out', async ({ page }) => {
      const header = page.getByRole('banner')
      const badge = header.getByRole('button', { name: 'Test User' })
      await expect(badge).toBeVisible()

      await badge.click()
      await header.getByRole('button', { name: 'Sign out' }).click()
      await expect(page).toHaveURL('/')
      await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
      //there's no logout endpoint, signing out forgets the JWT
      expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
    })

    test('can change profile picture', async ({ page, browserName }) => {
      await page.getByLabel('Profile picture').setInputFiles({
        name: 'avatar.png',
        mimeType: 'image/png',
        buffer: tinyPng,
      })
      await expect(page.getByAltText('Your profile picture')).toHaveAttribute('src', /^blob:/)

      await page.getByRole('button', { name: 'Save changes' }).click()
      await expect(page.getByRole('status')).toHaveText('Your profile picture has been updated.')

      //Playwright can't read the bytes of a file upload from an intercepted request in WebKit, so the fake backend
      //saves an empty picture there and has nothing to send back after the reload
      if (browserName === 'webkit') return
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
      await expect(page.getByRole('alert')).toHaveText('Please choose a JPG or PNG image.')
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
