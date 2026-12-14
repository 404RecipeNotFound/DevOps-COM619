import { test, expect, signIn, testUserId } from './fixtures'

//a tiny valid PNG, for the photo uploads
const png = (name: string) => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
})

test.describe('reading a recipe', () => {
  let recipePath: string

  //opening a recipe needs an account, so these read as someone other than the author
  test.beforeEach(async ({ page, backend }) => {
    const author = backend.addAccount({
      username: 'author',
      firstName: 'Recipe',
      surname: 'Author',
    })
    const recipe = backend.addRecipe(author.uuid, {
      title: 'Banana bread',
      description: 'Uses up the brown bananas.',
      preparationTime: 15,
      timeToCook: 60,
      portion: 8,
      steps: ['Mash the bananas', 'Bake for an hour'],
      ingredients: [
        { name: 'Large Eggs', measurement: '2' },
        { name: 'All-Purpose Flour', measurement: '250g' },
      ],
    })
    recipePath = `/recipes/${recipe.uuid}`
    await signIn(page)
  })

  test('opens from its tile on the home page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'View the Banana bread recipe' }).first().click()
    await expect(page).toHaveURL(new RegExp(`${recipePath}`))
    await expect(page.getByRole('heading', { name: 'Banana bread' })).toBeVisible()
  })

  test('shows the description, times and steps', async ({ page }) => {
    await page.goto(recipePath)
    await expect(page).toHaveTitle(/404RecipeNotFound/)
    await expect(page.getByText('Uses up the brown bananas.')).toBeVisible()
    await expect(page.getByText('75 mins')).toBeVisible()
    await expect(page.getByText('Mash the bananas')).toBeVisible()
    await expect(page.getByText('Bake for an hour')).toBeVisible()
  })

  test('switches between instructions, ingredients and gallery', async ({ page }) => {
    await page.goto(recipePath)
    const sections = page.getByRole('navigation', { name: 'Recipe sections' })

    await sections.getByRole('link', { name: /Ingredients/ }).click()
    await expect(page).toHaveURL(`${recipePath}?section=ingrediants`)
    await expect(page.getByText('All-Purpose Flour')).toBeVisible()
    await expect(page.getByText('250g')).toBeVisible()
    await expect(page.getByText('Mash the bananas')).toHaveCount(0)

    await sections.getByRole('link', { name: /Gallery/ }).click()
    await expect(page.getByText('No photos have been added yet.')).toBeVisible()

    //the section is kept in the URL, so a refresh stays on it
    await page.reload()
    await expect(page.getByText('No photos have been added yet.')).toBeVisible()
  })

  test('shows a message for a recipe that does not exist', async ({ page }) => {
    await page.goto('/recipes/00000000-0000-4000-8000-00000000ffff')
    await expect(page.getByRole('alert')).toHaveText('We could not find that recipe.')
  })

  test('a numeric recipe link is never looked up, recipes are addressed by uuid only', async ({
    page,
    backend,
  }) => {
    await page.goto('/recipes/1')
    await expect(page.getByRole('alert')).toHaveText('We could not find that recipe.')
    expect(backend.requests.some((r) => r.path.startsWith('/api/v1/recipe/1'))).toBe(false)
  })

  test('someone who does not own it is sent back from the edit page', async ({ page }) => {
    await page.goto(`${recipePath}/edit`)
    await expect(page).toHaveURL(`${recipePath}?section=instructions`)
    await expect(page.getByPlaceholder('e.g. Banana bread')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Edit recipe' })).toHaveCount(0)
  })
})

test.describe('opening a recipe when signed out', () => {
  test('sends guests from the tile to sign in, then on to the recipe', async ({
    page,
    backend,
  }) => {
    const author = backend.addAccount({
      username: 'author',
      firstName: 'Recipe',
      surname: 'Author',
    })
    const recipePath = `/recipes/${backend.addRecipe(author.uuid, { title: 'Banana bread' }).uuid}`

    await page.goto('/')
    await page.getByRole('link', { name: 'View the Banana bread recipe' }).first().click()
    await expect(page).toHaveURL(`/auth?redirect=${recipePath}`)

    await page.getByPlaceholder('you@example.com').fill('testuser@example.com')
    await page.getByPlaceholder('Enter your password').fill('Password1')
    await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(recipePath)
    await expect(page.getByRole('heading', { name: 'Banana bread' })).toBeVisible()
  })
})

test.describe('editing a recipe', () => {
  let recipePath: string

  test.beforeEach(async ({ page, backend }) => {
    const recipe = backend.addRecipe(testUserId(backend), {
      title: 'Pancakes',
      steps: ['Whisk', 'Fry'],
      ingredients: [{ name: 'Large Eggs', measurement: '2' }],
    })
    recipePath = `/recipes/${recipe.uuid}`
    await signIn(page)
  })

  test('the owner edits from the pencil on the hero and saves', async ({ page, backend }) => {
    await page.goto(recipePath)
    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await expect(page).toHaveURL(`${recipePath}/edit?section=instructions`)

    await page.getByPlaceholder('e.g. Banana bread').fill('Fluffy pancakes')
    await page.getByLabel('Prep (mins)').fill('10')
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page).toHaveURL(`${recipePath}?section=instructions`)
    await expect(page.getByRole('heading', { name: 'Fluffy pancakes' })).toBeVisible()
    expect(backend.recipes[0]).toMatchObject({ title: 'Fluffy pancakes', preparationTime: 10 })
  })

  test('adds an ingredient by searching the catalogue', async ({ page, backend }) => {
    await page.goto(`${recipePath}/edit?section=ingrediants`)
    await page.getByRole('button', { name: '+ Add ingredient' }).click()

    const picker = page.getByRole('dialog', { name: 'Add an ingredient' })
    await picker.getByLabel('Search ingredients').fill('dragon fruit')
    await expect(picker.getByText('Only ingredients from this list can be added.')).toBeVisible()
    await picker.getByLabel('Search ingredients').fill('caster')
    await picker.getByRole('button', { name: /^Caster Sugar/ }).click()
    await expect(picker).toHaveCount(0)

    //a quantity is needed before it can be saved
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByRole('alert')).toHaveText('Please give a quantity for Caster Sugar.')
    await page.getByPlaceholder('e.g. 200g').last().fill('80g')
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page).toHaveURL(`${recipePath}?section=ingrediants`)
    await expect(page.getByText('Caster Sugar')).toBeVisible()
    expect(backend.recipeIngredients.map((i) => i.measurement)).toEqual(['2', '80g'])
  })

  test('reorders and removes steps', async ({ page, backend }) => {
    await page.goto(`${recipePath}/edit`)

    await page.getByRole('button', { name: 'Move step 2 up' }).click()
    await page.getByRole('button', { name: 'Delete step 2' }).click()
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page).toHaveURL(`${recipePath}?section=instructions`)
    expect(backend.steps.map((s) => s.instruction)).toEqual(['Fry'])
  })

  test('will not save a published recipe without any steps', async ({ page, backend }) => {
    await page.goto(`${recipePath}/edit`)

    await page.getByRole('button', { name: 'Delete step 1' }).click()
    await page.getByRole('button', { name: 'Delete step 1' }).click()
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page.getByRole('alert')).toHaveText('Add at least one step before publishing.')
    expect(backend.steps).toHaveLength(2)
  })

  test('adds several photos at once, in the order they were picked', async ({ page, backend }) => {
    await page.goto(`${recipePath}/edit?section=gallery`)
    await expect(page.getByText('No photos yet.')).toBeVisible()

    await page.getByLabel('Gallery photos').setInputFiles([png('first.png'), png('second.png')])
    await expect(page.getByRole('img', { name: /^Photo \d$/ })).toHaveCount(2)

    await page.getByPlaceholder('e.g. Fresh out of the oven').first().fill('Stacked')
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page).toHaveURL(`${recipePath}?section=gallery`)
    await expect(page.getByRole('img', { name: 'Stacked' })).toBeVisible()
    expect(backend.photos.map((p) => p.orderId)).toEqual([1, 2])
  })

  test('rejects a photo of the wrong type', async ({ page }) => {
    await page.goto(`${recipePath}/edit?section=gallery`)

    await page
      .getByLabel('Gallery photos')
      .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })

    await expect(page.getByRole('alert')).toHaveText('Please choose JPG or PNG images.')
    await expect(page.getByText('No photos yet.')).toBeVisible()
  })

  test('asks before leaving with unsaved changes', async ({ page, backend }) => {
    await page.goto(recipePath)
    await page.getByRole('link', { name: 'Edit recipe' }).click()
    await page.getByPlaceholder('e.g. Banana bread').fill('Changed my mind')

    //say no first, and nothing changes
    page.once('dialog', (dialog) => dialog.dismiss())
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page).toHaveURL(`${recipePath}/edit?section=instructions`)

    //then yes, back to the page the editor was opened from, with the recipe as it was
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page).toHaveURL(recipePath)
    await expect(page.getByRole('heading', { name: 'Pancakes' })).toBeVisible()
    expect(backend.recipes[0]!.title).toBe('Pancakes')
  })
})
