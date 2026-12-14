import { test as base, expect, type Page } from '@playwright/test'
import { FakeBackend, readFiles } from '../src/testing/fake-backend'

//every test gets its own in-memory backend (src/testing/fake-backend.ts), served to the page for any /api/... request,
//so the tests run without the Spring backend. Use `backend` in a test to seed data or check what was saved.
//The default account is testuser@example.com / Password1, named Test User.
export const test = base.extend<{ backend: FakeBackend }>({
  backend: [
    async ({ page }, use) => {
      const backend = new FakeBackend()
      backend.addAccount({
        username: 'testuser',
        email: 'testuser@example.com',
        firstName: 'Test',
        surname: 'User',
      })

      //main.css loads its fonts from Google. The page's load event waits for them, so a slow answer from Google made
      //page.goto and page.reload time out at random. The tests don't need the real fonts, so answer them here
      await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
        route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
      )

      await page.route(
        (url) => url.pathname.startsWith('/api/'),
        async (route) => {
          const request = route.request()
          const url = new URL(request.url())
          const contentType = request.headers()['content-type'] ?? ''
          //multipart uploads (profile pictures, recipe photos) are parsed into files, like the unit test transport does
          const files = contentType.startsWith('multipart/form-data')
            ? await readFiles(
                await new Response(request.postDataBuffer(), {
                  headers: { 'content-type': contentType },
                }).formData(),
              )
            : undefined
          const result = backend.handle({
            method: request.method(),
            path: url.pathname + url.search,
            headers: request.headers(),
            body: files ? null : request.postData(),
            ...(files && { files }),
          })
          if (result.binary) {
            await route.fulfill({
              status: result.status,
              contentType: result.binary.type,
              body: Buffer.from(result.binary.base64, 'base64'),
            })
            return
          }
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

//signs in with the account's email, which defaults to <username>@example.com
export const signIn = async (page: Page, username = 'testuser', password = 'Password1') => {
  await page.goto('/auth')
  await page.getByPlaceholder('you@example.com').fill(`${username}@example.com`)
  await page.getByPlaceholder('Enter your password').fill(password)
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/')
}

//the uuid of the default testuser account
export const testUserId = (backend: FakeBackend) =>
  backend.accounts.find((account) => account.username === 'testuser')!.uuid
