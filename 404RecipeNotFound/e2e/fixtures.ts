import { test as base, expect, type Page } from '@playwright/test'
import { FakeBackend } from '../src/testing/fake-backend'

//every test gets its own in-memory backend (src/testing/fake-backend.ts), served to the page for any /recipe/...
//request, so the tests run without the Spring backend. Use `backend` in a test to seed data or check what was saved.
//The default account is testuser / Password1, with its profile set up as Test User.
export const test = base.extend<{ backend: FakeBackend }>({
  backend: [
    async ({ page }, use) => {
      const backend = new FakeBackend()
      backend.addAccount({
        username: 'testuser',
        email: 'testuser@example.com',
        profile: { firstName: 'Test', surname: 'User' },
      })

      await page.route(
        (url) => url.pathname.startsWith('/recipe/'),
        async (route) => {
          const request = route.request()
          const url = new URL(request.url())
          const result = backend.handle({
            method: request.method(),
            path: url.pathname + url.search,
            headers: request.headers(),
            body: request.postData(),
          })
          const hasBody = result.status !== 204 && result.body !== undefined
          await route.fulfill({
            status: result.status,
            contentType: 'application/json',
            body: hasBody ? JSON.stringify(result.body) : '',
          })
        },
      )

      await use(backend)
    },
    { auto: true },
  ],
})

export { expect }

export const signIn = async (page: Page, username = 'testuser', password = 'Password1') => {
  await page.goto('/auth')
  await page.getByPlaceholder('Your username').fill(username)
  await page.getByPlaceholder('Enter your password').fill(password)
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')
}

//the profile id of the default testuser account
export const testUserProfileId = (backend: FakeBackend) =>
  backend.accounts.find((account) => account.username === 'testuser')!.profileId!
