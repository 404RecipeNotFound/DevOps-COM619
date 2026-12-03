//An in-memory stand-in for the Spring backend, following docs/BACKEND_API.md, so tests can run without it.
//Unit tests swap it in for fetch (see use-fake-backend.ts), and the Playwright tests serve it through page.route
//(see e2e/fixtures.ts). It has no imports so both can load it, and it's never part of the app bundle.
//The cookie is modelled as a single signed in account, which is all one browser needs.

export interface FakeRequest {
  method: string
  //path and query, e.g. /recipe/recipes/1
  path: string
  headers?: Record<string, string>
  body?: string | null
}

export interface FakeResponse {
  status: number
  body?: unknown
}

interface Account {
  username: string
  email: string
  password: string
  profileId: number | null
}

interface Row {
  id: number
  uuid: string
}

interface Profile extends Row {
  first_name: string
  surname: string
  profile_picture_thumbnail: string | null
  created_at: string
}

interface Ingredient extends Row {
  name: string
  description: string | null
}

interface Recipe extends Row {
  created_by_profile_id: number
  title: string
  description: string | null
  time_to_cook: number | null
  preparation_time: number | null
  is_public: boolean
  created_at: string
}

interface RecipeIngredientLink extends Row {
  recipe_id: number
  ingredient_id: number
}

interface Step extends Row {
  recipe_id: number
  instruction: string
  order_id: number
}

interface Photo extends Row {
  recipe_id: number
  image_data: string
  order_id: number
  created_at: string
}

interface Comment extends Row {
  recipe_id: number
  created_by_profile_id: number
  value: string
  is_pinned: boolean
  created_at: string
  last_modified: string
}

interface Reaction extends Row {
  name: string
  description: string | null
  weighting: number
}

interface RecipeReaction extends Row {
  recipe_id: number
  profile_id: number
  reaction_id: number
}

export interface SeedRecipe {
  title: string
  description?: string
  timeToCook?: number
  preparationTime?: number
  isPublic?: boolean
  steps?: string[]
  ingredients?: string[]
}

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,25}$/

const ok = (body?: unknown): FakeResponse => ({ status: 200, body })
const created = (body: unknown): FakeResponse => ({ status: 201, body })
const noContent = (): FakeResponse => ({ status: 204 })
const fail = (status: number, message: string): FakeResponse => ({ status, body: { message } })

//thrown inside a handler to send an error response straight back
class Reject {
  constructor(public readonly response: FakeResponse) {}
}

const reject = (status: number, message: string): never => {
  throw new Reject(fail(status, message))
}

const text = (value: unknown, field: string, max: number, required = true): string | null => {
  if (value === undefined || value === null || value === '') {
    if (required) reject(400, `${field} is required`)
    return null
  }
  if (typeof value !== 'string' || (required && !value.trim()) || value.length > max) {
    reject(400, `${field} is invalid`)
  }
  return value as string
}

const positiveInt = (value: unknown, field: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    reject(400, `${field} must be a positive integer`)
  }
  return value as number
}

const optionalMinutes = (value: unknown, field: string): number | null => {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || value < 0) reject(400, `${field} cannot be negative`)
  return value as number
}

export class FakeBackend {
  readonly csrfToken = 'fake-csrf-token'
  //every request received, for tests that want to check what was sent
  readonly requests: FakeRequest[] = []

  accounts: Account[] = []
  signedIn: string | null = null
  profiles: Profile[] = []
  ingredients: Ingredient[] = []
  recipes: Recipe[] = []
  links: RecipeIngredientLink[] = []
  steps: Step[] = []
  photos: Photo[] = []
  comments: Comment[] = []
  reactions: Reaction[] = []
  recipeReactions: RecipeReaction[] = []

  private nextId = 1
  private tick = 0

  //---- seeding helpers for tests ----

  addAccount(account: {
    username: string
    email?: string
    password?: string
    profile?: { firstName: string; surname: string }
  }): Account {
    const row: Account = {
      username: account.username,
      email: account.email ?? `${account.username}@example.com`,
      password: account.password ?? 'Password1',
      profileId: null,
    }
    this.accounts.push(row)
    if (account.profile) {
      const profile = this.insert(this.profiles, {
        first_name: account.profile.firstName,
        surname: account.profile.surname,
        profile_picture_thumbnail: null,
        created_at: this.now(),
      })
      row.profileId = profile.id
    }
    return row
  }

  signIn(username: string) {
    this.signedIn = username
  }

  addReactionType(name: string): Reaction {
    return this.insert(this.reactions, { name, description: null, weighting: 1 })
  }

  addRecipe(profileId: number, recipe: SeedRecipe): Recipe {
    const row = this.insert(this.recipes, {
      created_by_profile_id: profileId,
      title: recipe.title,
      description: recipe.description ?? null,
      time_to_cook: recipe.timeToCook ?? null,
      preparation_time: recipe.preparationTime ?? null,
      is_public: recipe.isPublic ?? true,
      created_at: this.now(),
    })
    recipe.steps?.forEach((instruction, index) =>
      this.insert(this.steps, { recipe_id: row.id, instruction, order_id: index + 1 }),
    )
    recipe.ingredients?.forEach((name) => {
      const ingredient = this.findOrAddIngredient(name)
      this.insert(this.links, { recipe_id: row.id, ingredient_id: ingredient.id })
    })
    return row
  }

  //---- transports ----

  //drop-in replacement for window.fetch
  fetch = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const parsed = new URL(url, 'http://localhost')
    const result = this.handle({
      method: init.method ?? 'GET',
      path: parsed.pathname + parsed.search,
      headers: Object.fromEntries(new Headers(init.headers).entries()),
      body: typeof init.body === 'string' ? init.body : null,
    })
    const hasBody = result.status !== 204 && result.body !== undefined
    return new Response(hasBody ? JSON.stringify(result.body) : null, {
      status: result.status,
      headers: hasBody ? { 'Content-Type': 'application/json' } : {},
    })
  }

  handle(request: FakeRequest): FakeResponse {
    this.requests.push(request)
    try {
      return this.route(request)
    } catch (e) {
      if (e instanceof Reject) return e.response
      throw e
    }
  }

  //---- internals ----

  private now() {
    //always moving forward, so an edit is always later than what it edited
    return new Date(Date.UTC(2026, 0, 1) + this.tick++ * 1000).toISOString()
  }

  private insert<T extends Row>(table: T[], values: Omit<T, 'id' | 'uuid'>): T {
    const id = this.nextId++
    const row = { id, uuid: `uuid-${id}`, ...values } as T
    table.push(row)
    return row
  }

  private remove<T extends Row>(table: T[], row: T) {
    table.splice(table.indexOf(row), 1)
  }

  private findOrAddIngredient(name: string): Ingredient {
    return (
      this.ingredients.find((i) => i.name.toLowerCase() === name.toLowerCase()) ??
      this.insert(this.ingredients, { name, description: null })
    )
  }

  private account(): Account | null {
    return this.accounts.find((a) => a.username === this.signedIn) ?? null
  }

  private requireAccount(): Account {
    return this.account() ?? reject(401, 'Not signed in')
  }

  private requireProfile(): number {
    const profileId = this.requireAccount().profileId
    return profileId ?? reject(409, 'Create a profile first')
  }

  private visibleRecipe(recipeId: number): Recipe {
    const recipe = this.recipes.find((r) => r.id === recipeId)
    const viewer = this.account()?.profileId ?? null
    if (!recipe || (!recipe.is_public && recipe.created_by_profile_id !== viewer)) {
      reject(404, 'Recipe not found')
    }
    return recipe as Recipe
  }

  //for author-only writes: 404 if the caller can't see it, 403 if they can but it isn't theirs
  private ownRecipe(recipeId: number): Recipe {
    const profileId = this.requireProfile()
    const recipe = this.visibleRecipe(recipeId)
    if (recipe.created_by_profile_id !== profileId) reject(403, 'Not the recipe author')
    return recipe
  }

  private recipeFields(body: Record<string, unknown>) {
    return {
      title: text(body.title, 'title', 500) as string,
      description: text(body.description, 'description', 50_000, false),
      time_to_cook: optionalMinutes(body.timeToCook, 'timeToCook'),
      preparation_time: optionalMinutes(body.preparationTime, 'preparationTime'),
      is_public: body.isPublic === undefined ? true : body.isPublic === true,
    }
  }

  private profileFields(body: Record<string, unknown>) {
    return {
      first_name: text(body.firstName, 'firstName', 100) as string,
      surname: text(body.surname, 'surname', 100) as string,
      profile_picture_thumbnail: text(
        body.profilePictureThumbnail,
        'profilePictureThumbnail',
        3_000_000,
        false,
      ),
    }
  }

  private recipeReactionView(row: RecipeReaction) {
    const reaction = this.reactions.find((r) => r.id === row.reaction_id)
    return { ...row, name: reaction?.name ?? '', weighting: reaction?.weighting ?? 0 }
  }

  private route({ method, path, headers = {}, body }: FakeRequest): FakeResponse {
    const pathname = new URL(path, 'http://localhost').pathname
    if (!pathname.startsWith('/recipe/')) return fail(404, 'Not found')
    const route = pathname.slice('/recipe'.length).replace(/\/$/, '')
    const verb = method.toUpperCase()
    const lowerHeaders = Object.fromEntries(
      Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]),
    )

    if (route === '/csrf' && verb === 'GET') return ok({ token: this.csrfToken })
    if (verb !== 'GET' && lowerHeaders['x-xsrf-token'] !== this.csrfToken) {
      return fail(403, 'Invalid CSRF token')
    }

    let data: Record<string, unknown> = {}
    if (body) {
      try {
        data = JSON.parse(body) as Record<string, unknown>
      } catch {
        return fail(400, 'Invalid JSON')
      }
    }

    const match = (pattern: string) => {
      const regex = new RegExp(`^${pattern.replace(/:\w+/g, '(\\d+)')}$`)
      const found = regex.exec(route)
      return found ? found.slice(1).map(Number) : null
    }
    let params: number[] | null

    //---- authentication ----
    if (route === '/signup' && verb === 'POST') {
      const username = text(data.username, 'username', 100) as string
      const email = text(data.emailAddress, 'emailAddress', 320) as string
      if (!email.includes('@')) return fail(400, 'emailAddress is invalid')
      if (typeof data.password !== 'string' || !PASSWORD_RULE.test(data.password)) {
        return fail(400, 'password is invalid')
      }
      if (this.accounts.some((a) => a.username === username || a.email === email)) {
        return fail(409, 'Username or email already in use')
      }
      this.accounts.push({ username, email, password: data.password, profileId: null })
      return ok({ message: 'Account created' })
    }
    if (route === '/login' && verb === 'POST') {
      text(data.username, 'username', 100)
      text(data.password, 'password', 100)
      const account = this.accounts.find(
        (a) => a.username === data.username && a.password === data.password,
      )
      if (!account) return fail(401, 'Invalid username or password')
      this.signedIn = account.username
      return noContent()
    }
    if (route === '/logout' && verb === 'POST') {
      this.signedIn = null
      return noContent()
    }
    if (route === '/me' && verb === 'GET') {
      const account = this.requireAccount()
      return ok({ username: account.username, email: account.email, profileId: account.profileId })
    }

    //---- profile ----
    if (route === '/me/profile') {
      const account = this.requireAccount()
      const profile = this.profiles.find((p) => p.id === account.profileId)
      if (verb === 'POST') {
        if (profile) return fail(409, 'Profile already exists')
        const row = this.insert(this.profiles, {
          ...this.profileFields(data),
          created_at: this.now(),
        })
        account.profileId = row.id
        return created(row)
      }
      if (!profile) return fail(409, 'Create a profile first')
      if (verb === 'GET') return ok(profile)
      if (verb === 'PUT') return ok(Object.assign(profile, this.profileFields(data)))
      if (verb === 'DELETE') {
        if (this.recipes.some((r) => r.created_by_profile_id === profile.id)) {
          return fail(409, 'Profile is still referenced')
        }
        this.remove(this.profiles, profile)
        account.profileId = null
        return noContent()
      }
    }

    //---- ingredients ----
    if (route === '/ingredients') {
      if (verb === 'GET') {
        return ok([...this.ingredients].sort((a, b) => a.name.localeCompare(b.name)))
      }
      if (verb === 'POST') {
        this.requireAccount()
        return created(
          this.insert(this.ingredients, {
            name: text(data.name, 'name', 200) as string,
            description: text(data.description, 'description', 10_000, false),
          }),
        )
      }
    }
    if ((params = match('/ingredients/:id'))) {
      this.requireAccount()
      const ingredient = this.ingredients.find((i) => i.id === params![0])
      if (!ingredient) return fail(404, 'Ingredient not found')
      if (verb === 'PUT') {
        return ok(
          Object.assign(ingredient, {
            name: text(data.name, 'name', 200) as string,
            description: text(data.description, 'description', 10_000, false),
          }),
        )
      }
      if (verb === 'DELETE') {
        if (this.links.some((l) => l.ingredient_id === ingredient.id)) {
          return fail(409, 'Ingredient is used by a recipe')
        }
        this.remove(this.ingredients, ingredient)
        return noContent()
      }
    }

    //---- recipes ----
    if (route === '/recipes') {
      if (verb === 'GET') {
        const viewer = this.account()?.profileId ?? null
        return ok(this.recipes.filter((r) => r.is_public || r.created_by_profile_id === viewer))
      }
      if (verb === 'POST') {
        const profileId = this.requireProfile()
        return created(
          this.insert(this.recipes, {
            created_by_profile_id: profileId,
            ...this.recipeFields(data),
            created_at: this.now(),
          }),
        )
      }
    }
    if ((params = match('/recipes/:id'))) {
      const [recipeId] = params as [number]
      if (verb === 'GET') return ok(this.visibleRecipe(recipeId))
      const recipe = this.ownRecipe(recipeId)
      if (verb === 'PUT') return ok(Object.assign(recipe, this.recipeFields(data)))
      if (verb === 'DELETE') {
        const ofRecipe = <T extends { recipe_id: number }>(rows: T[]) =>
          rows.filter((row) => row.recipe_id !== recipeId)
        this.links = ofRecipe(this.links)
        this.steps = ofRecipe(this.steps)
        this.photos = ofRecipe(this.photos)
        this.comments = ofRecipe(this.comments)
        this.recipeReactions = ofRecipe(this.recipeReactions)
        this.remove(this.recipes, recipe)
        return noContent()
      }
    }

    //---- recipe ingredients ----
    if ((params = match('/recipes/:id/ingredients'))) {
      const [recipeId] = params as [number]
      if (verb === 'GET') {
        this.visibleRecipe(recipeId)
        return ok(
          this.links
            .filter((l) => l.recipe_id === recipeId)
            .map((link) => {
              const ingredient = this.ingredients.find((i) => i.id === link.ingredient_id)!
              return {
                id: link.id,
                uuid: link.uuid,
                ingredient_id: ingredient.id,
                ingredient_uuid: ingredient.uuid,
                name: ingredient.name,
                description: ingredient.description,
              }
            }),
        )
      }
      if (verb === 'POST') {
        this.ownRecipe(recipeId)
        const ingredientId = positiveInt(data.ingredientId, 'ingredientId')
        if (!this.ingredients.some((i) => i.id === ingredientId)) {
          return fail(404, 'Ingredient not found')
        }
        if (this.links.some((l) => l.recipe_id === recipeId && l.ingredient_id === ingredientId)) {
          return fail(409, 'Ingredient already linked')
        }
        return created(
          this.insert(this.links, { recipe_id: recipeId, ingredient_id: ingredientId }),
        )
      }
    }
    if ((params = match('/recipes/:id/ingredients/:ingredientId')) && verb === 'DELETE') {
      const [recipeId, ingredientId] = params as [number, number]
      this.ownRecipe(recipeId)
      const link = this.links.find(
        (l) => l.recipe_id === recipeId && l.ingredient_id === ingredientId,
      )
      if (!link) return fail(404, 'Link not found')
      this.remove(this.links, link)
      return noContent()
    }

    //---- steps and photos share the same shape ----
    for (const [segment, table, field, max] of [
      ['steps', this.steps, 'instruction', 20_000],
      ['photos', this.photos, 'imageData', 7_000_000],
    ] as const) {
      const rows = table as (Step | Photo)[]
      const fields = () => {
        const value = text(data[field], field, max) as string
        const orderId = positiveInt(data.orderId, 'orderId')
        return segment === 'steps'
          ? { instruction: value, order_id: orderId }
          : { image_data: value, order_id: orderId }
      }
      const clash = (recipeId: number, orderId: number, except?: Row) =>
        rows.some((r) => r.recipe_id === recipeId && r.order_id === orderId && r !== except)

      if ((params = match(`/recipes/:id/${segment}`))) {
        const [recipeId] = params as [number]
        if (verb === 'GET') {
          this.visibleRecipe(recipeId)
          return ok(
            rows.filter((r) => r.recipe_id === recipeId).sort((a, b) => a.order_id - b.order_id),
          )
        }
        if (verb === 'POST') {
          this.ownRecipe(recipeId)
          const values = fields()
          if (clash(recipeId, values.order_id)) return fail(409, 'Order already used')
          const extra = segment === 'photos' ? { created_at: this.now() } : {}
          return created(
            this.insert(rows as Row[], { recipe_id: recipeId, ...values, ...extra } as never),
          )
        }
      }
      if ((params = match(`/recipes/:id/${segment}/:rowId`))) {
        const [recipeId, rowId] = params as [number, number]
        this.ownRecipe(recipeId)
        const row = rows.find((r) => r.id === rowId && r.recipe_id === recipeId)
        if (!row) return fail(404, 'Not found')
        if (verb === 'PUT') {
          const values = fields()
          if (clash(recipeId, values.order_id, row)) return fail(409, 'Order already used')
          return ok(Object.assign(row, values))
        }
        if (verb === 'DELETE') {
          this.remove(rows as Row[], row)
          return noContent()
        }
      }
    }

    //---- comments ----
    if ((params = match('/recipes/:id/comments'))) {
      const [recipeId] = params as [number]
      if (verb === 'GET') {
        this.visibleRecipe(recipeId)
        return ok(this.comments.filter((c) => c.recipe_id === recipeId))
      }
      if (verb === 'POST') {
        const profileId = this.requireProfile()
        this.visibleRecipe(recipeId)
        const now = this.now()
        return created(
          this.insert(this.comments, {
            recipe_id: recipeId,
            created_by_profile_id: profileId,
            value: text(data.value, 'value', 10_000) as string,
            is_pinned: false,
            created_at: now,
            last_modified: now,
          }),
        )
      }
    }
    if ((params = match('/recipes/:id/comments/:commentId'))) {
      const [recipeId, commentId] = params as [number, number]
      const profileId = this.requireProfile()
      const recipe = this.visibleRecipe(recipeId)
      const comment = this.comments.find((c) => c.id === commentId && c.recipe_id === recipeId)
      if (!comment) return fail(404, 'Comment not found')
      const isAuthor = comment.created_by_profile_id === profileId
      if (verb === 'PUT') {
        if (!isAuthor) return fail(403, 'Not the comment author')
        comment.value = text(data.value, 'value', 10_000) as string
        comment.last_modified = this.now()
        return ok(comment)
      }
      if (verb === 'DELETE') {
        if (!isAuthor && recipe.created_by_profile_id !== profileId) {
          return fail(403, 'Not allowed')
        }
        this.remove(this.comments, comment)
        return noContent()
      }
    }

    //---- reactions ----
    if (route === '/reactions') {
      if (verb === 'GET') return ok(this.reactions)
      this.requireAccount()
      return fail(403, 'ROLE_ADMIN required')
    }
    if (match('/reactions/:id')) {
      this.requireAccount()
      return fail(403, 'ROLE_ADMIN required')
    }
    if ((params = match('/recipes/:id/reactions'))) {
      const [recipeId] = params as [number]
      if (verb === 'GET') {
        this.visibleRecipe(recipeId)
        return ok(
          this.recipeReactions
            .filter((r) => r.recipe_id === recipeId)
            .map((r) => this.recipeReactionView(r)),
        )
      }
      const profileId = this.requireProfile()
      this.visibleRecipe(recipeId)
      const existing = this.recipeReactions.find(
        (r) => r.recipe_id === recipeId && r.profile_id === profileId,
      )
      if (verb === 'DELETE') {
        if (!existing) return fail(404, 'No reaction')
        this.remove(this.recipeReactions, existing)
        return noContent()
      }
      const reactionId = positiveInt(data.reactionId, 'reactionId')
      if (!this.reactions.some((r) => r.id === reactionId)) return fail(404, 'Unknown reaction')
      if (verb === 'POST') {
        if (existing) return fail(409, 'Already reacted')
        return created(
          this.insert(this.recipeReactions, {
            recipe_id: recipeId,
            profile_id: profileId,
            reaction_id: reactionId,
          }),
        )
      }
      if (verb === 'PUT') {
        if (!existing) return fail(404, 'No reaction')
        existing.reaction_id = reactionId
        return ok(existing)
      }
    }

    return fail(404, 'Not found')
  }
}
