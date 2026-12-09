import { test as base, expect, type Page } from '@playwright/test'
import { FakeBackend } from '../src/testing/fake-backend'

//the file in an upload as Base64: it sits between the blank line after its headers and the closing boundary
const uploadedFile = (body: Buffer | null) => {
  if (!body) return undefined
  const start = body.indexOf('\r\n\r\n') + 4
  return body.subarray(start, body.lastIndexOf('\r\n--')).toString('base64')
}

//every test gets its own in-memory backend (src/testing/fake-backend.ts), served to the page for the same paths
//vite.config.ts proxies, so the tests run without the Spring backend. Use `backend` in a test to seed data or check what
//was saved.
//The default account is testuser@example.com / Password1, called Test User.
export const test = base.extend<{ backend: FakeBackend }>({
  backend: [
    async ({ page }, use) => {
      const backend = new FakeBackend()
      backend.addAccount('testuser', { firstName: 'Test', surname: 'User' })

      await page.route(
        (url) => /^\/(account|api\/v1|guest|recipe)(\/|$)/.test(url.pathname),
        async (route) => {
          const request = route.request()
          const url = new URL(request.url())
          const isUpload = request.headers()['content-type']?.startsWith('multipart/form-data')
          const result = backend.handle({
            method: request.method(),
            path: url.pathname + url.search,
            headers: request.headers(),
            ...(isUpload
              ? { file: uploadedFile(request.postDataBuffer()) }
              : { body: request.postData() }),
          })
          const hasBody = result.body !== undefined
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

//fills in and submits the sign in form, for when the test is already on it
export const submitSignIn = async (page: Page, password = 'Password1') => {
  await page.getByPlaceholder('you@example.com').fill('testuser@example.com')
  await page.getByPlaceholder('Enter your password').fill(password)
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
}

export const signIn = async (page: Page) => {
  await page.goto('/auth')
  await submitSignIn(page)
  await expect(page).toHaveURL('/')
}

//the default account
export const testUser = (backend: FakeBackend) => backend.accounts[0]!
