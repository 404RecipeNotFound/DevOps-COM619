import { test, expect } from './fixtures'

test.describe('error pages', () => {
  test('an unknown address shows not found, with a way home', async ({ page }) => {
    await page.goto('/this/does/not/exist')
    await expect(page.getByText('Recipe not found')).toBeVisible()
    //opened directly, so there's nothing in the app to go back to
    await expect(page.getByRole('button', { name: 'Go back' })).toHaveCount(0)

    await page.getByRole('main').getByRole('link', { name: /home/i }).click()
    await expect(page).toHaveURL('/')
  })

  //"Go back" only shows after moving around inside the app, which nothing links to an error page for,
  //so that part is covered by the unit tests (src/views/__tests__/pages.spec.ts)
  test('the forbidden page explains itself', async ({ page }) => {
    await page.goto('/forbidden')
    await expect(page.getByText('Forbidden')).toBeVisible()
    await expect(page).toHaveTitle(/404RecipeNotFound/)
  })
})

test.describe('policy pages', () => {
  test('are linked from the footer', async ({ page }) => {
    await page.goto('/')
    const footer = page.getByRole('navigation', { name: 'Legal and policies' })

    await footer.getByRole('link', { name: 'Privacy Policy' }).click()
    await expect(page).toHaveURL('/policies/privacy-policy')
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible()

    await footer.getByRole('link', { name: 'Terms of Use' }).click()
    await expect(page).toHaveURL('/policies/terms-of-use')
    await expect(page.getByRole('heading', { name: 'Terms of Use' })).toBeVisible()

    await footer.getByRole('link', { name: 'Online Safety' }).click()
    await expect(page).toHaveURL('/policies/online-safety')
    await page.getByRole('link', { name: "Children's Risk Assessment" }).click()
    await expect(page).toHaveURL('/policies/childrens-risk-assessment')
    await expect(page.getByRole('heading', { name: "Children's Risk Assessment" })).toBeVisible()
  })
})

test.describe('theme', () => {
  test.use({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })

  test('switches to dark mode and remembers it after a refresh', async ({ page }) => {
    await page.goto('/')
    const html = page.locator('html')
    await expect(html).not.toHaveClass(/dark/)

    await page.getByRole('button', { name: 'Switch to dark mode' }).click()
    await expect(html).toHaveClass(/dark/)

    await page.reload()
    await expect(html).toHaveClass(/dark/)
    await page.getByRole('button', { name: 'Switch to light mode' }).click()
    await expect(html).not.toHaveClass(/dark/)
  })
})
