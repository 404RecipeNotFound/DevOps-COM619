//An in-memory stand-in for the Spring backend, following docs/BACKEND_API.md, so tests can run without it.
//Unit tests swap it in for fetch (see use-fake-backend.ts), and the Playwright tests serve it through page.route
//(see e2e/fixtures.ts). It has no imports so both can load it, and it's never part of the app bundle.
//The cookie is modelled as a single signed in account, which is all one browser needs.
///api/v1/auth and /api/v1/policies follow the real controller instead (AuthenticationController, PolicyController):
//email login, a JWT sent as a Bearer token, and X-CSRF-TOKEN on writes. Signing in there also signs the account in
//for the /recipe/ routes.
//Every record is identified by a uuid only, like the real backend: no numeric id is ever stored, sent or accepted.

export interface FakeRequest {
  method: string
  //path and query, e.g. /recipe/recipes/00000000-0000-4000-8000-000000000001
  path: string
  headers?: Record<string, string>
  body?: string | null
  //the files of a multipart/form-data body, read by the transport with readFiles()
  files?: Record<string, FakeFile>
}

export interface FakeFile {
  type: string
  base64: string
}

export interface FakeResponse {
  status: number
  //sent as JSON
  body?: unknown
  //sent as raw bytes instead, e.g. image/png for a profile picture
  binary?: FakeFile
}

//the users table: names and the picture live on the account, there's no separate profile
interface Account {
  uuid: string
  username: string
  email: string
  password: string
  firstName: string | null
  surname: string | null
  //Base64 PNG or JPEG
  profilePicture: string | null
  createdAt: string
}

interface Row {
  uuid: string
}

interface Ingredient extends Row {
  name: string
  description: string | null
}

interface Recipe extends Row {
  author_uuid: string
  title: string
  description: string | null
  time_to_cook: number | null
  preparation_time: number | null
  is_public: boolean
  created_at: string
}

interface RecipeIngredientLink extends Row {
  recipe_uuid: string
  ingredient_uuid: string
}

interface Step extends Row {
  recipe_uuid: string
  instruction: string
  order_id: number
}

interface Photo extends Row {
  recipe_uuid: string
  image_data: string
  order_id: number
  created_at: string
}

interface Comment extends Row {
  recipe_uuid: string
  author_uuid: string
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
  recipe_uuid: string
  user_uuid: string
  reaction_uuid: string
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

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const uuidField = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) reject(400, `${field} must be a UUID`)
  return value as string
}

//deterministic, so tests can work out a user's uuid from their username
const hashHex = (text: string, seed: number) => {
  let hash = seed >>> 0
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
  return hash.toString(16).padStart(8, '0')
}

//the uuid the fake gives the account with this username
export const userUuid = (username: string): string => {
  const hex =
    hashHex(username, 2166136261) + hashHex(username, 84696351) + hashHex(username, 19088743)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 24)}${hex.slice(0, 8)}`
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

//what GET /api/v1/policies/{name} serves unless a test changes it, '' answers 404 like an unpublished policy
export const DEFAULT_POLICIES: Record<string, string> = {
  'privacy-policy':
    '# Privacy Policy\n\n## 1. Who operates this service?\n\nA **student** project.\n',
  'terms-of-use': '# Terms of Use\n\n## 1. About this service\n\n- Be kind\n- Cook safely\n',
  'illegal-content-risk-assessment':
    '# Illegal Content Risk Assessment\n\n## Step 1: The service\n\nA recipe site.\n',
  'childrens-access-assessment':
    "# Children's Access Assessment\n\n## Stage 1: Can children access it?\n\nYes.\n",
  'childrens-risk-assessment':
    "# Children's Risk Assessment\n\n## Step 1: The service\n\nLow risk.\n",
}

//the files in a multipart body, as Base64, so handle() can stay synchronous
export const readFiles = async (form: FormData): Promise<Record<string, FakeFile>> => {
  const files: Record<string, FakeFile> = {}
  for (const [name, value] of form.entries()) {
    if (typeof value === 'string') continue
    const bytes = new Uint8Array(await value.arrayBuffer())
    let binary = ''
    bytes.forEach((byte) => (binary += String.fromCharCode(byte)))
    files[name] = { type: value.type, base64: btoa(binary) }
  }
  return files
}

export class FakeBackend {
  readonly csrfToken = 'fake-csrf-token'
  //how long issued JWTs last, in milliseconds
  tokenLifetime = 3_600_000
  policies: Record<string, string> = { ...DEFAULT_POLICIES }
  //every request received, for tests that want to check what was sent
  readonly requests: FakeRequest[] = []

  accounts: Account[] = []
  signedIn: string | null = null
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
    firstName?: string | null
    surname?: string | null
  }): Account {
    const row: Account = {
      uuid: userUuid(account.username),
      username: account.username,
      email: account.email ?? `${account.username}@example.com`,
      password: account.password ?? 'Password1',
      firstName: account.firstName ?? null,
      surname: account.surname ?? null,
      profilePicture: null,
      createdAt: this.now(),
    }
    this.accounts.push(row)
    return row
  }

  //signs in for the /recipe/ routes, and returns the JWT /api/v1 would have issued
  signIn(username: string): string {
    this.signedIn = username
    return this.tokenFor(username)
  }

  tokenFor(username: string): string {
    return `fake-jwt.${username}`
  }

  addReactionType(name: string): Reaction {
    return this.insert(this.reactions, { name, description: null, weighting: 1 })
  }

  addRecipe(authorUuid: string, recipe: SeedRecipe): Recipe {
    const row = this.insert(this.recipes, {
      author_uuid: authorUuid,
      title: recipe.title,
      description: recipe.description ?? null,
      time_to_cook: recipe.timeToCook ?? null,
      preparation_time: recipe.preparationTime ?? null,
      is_public: recipe.isPublic ?? true,
      created_at: this.now(),
    })
    recipe.steps?.forEach((instruction, index) =>
      this.insert(this.steps, { recipe_uuid: row.uuid, instruction, order_id: index + 1 }),
    )
    recipe.ingredients?.forEach((name) => {
      const ingredient = this.findOrAddIngredient(name)
      this.insert(this.links, { recipe_uuid: row.uuid, ingredient_uuid: ingredient.uuid })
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
      ...(init.body instanceof FormData && { files: await readFiles(init.body) }),
    })
    if (result.binary) {
      const bytes = Uint8Array.from(atob(result.binary.base64), (c) => c.charCodeAt(0))
      return new Response(bytes, {
        status: result.status,
        headers: { 'Content-Type': result.binary.type },
      })
    }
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

  private insert<T extends Row>(table: T[], values: Omit<T, 'uuid'>): T {
    const uuid = `00000000-0000-4000-8000-${(this.nextId++).toString(16).padStart(12, '0')}`
    const row = { uuid, ...values } as T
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

  //the signed in user's uuid, which recipes, comments and reactions are linked to
  private requireUserUuid(): string {
    return this.requireAccount().uuid
  }

  private visibleRecipe(recipeId: string): Recipe {
    const recipe = this.recipes.find((r) => r.uuid === recipeId)
    const viewer = this.account()?.uuid ?? null
    if (!recipe || (!recipe.is_public && recipe.author_uuid !== viewer)) {
      reject(404, 'Recipe not found')
    }
    return recipe as Recipe
  }

  //for author-only writes: 404 if the caller can't see it, 403 if they can but it isn't theirs
  private ownRecipe(recipeId: string): Recipe {
    const callerUuid = this.requireUserUuid()
    const recipe = this.visibleRecipe(recipeId)
    if (recipe.author_uuid !== callerUuid) reject(403, 'Not the recipe author')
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

  private recipeReactionView(row: RecipeReaction) {
    const reaction = this.reactions.find((r) => r.uuid === row.reaction_uuid)
    return { ...row, name: reaction?.name ?? '', weighting: reaction?.weighting ?? 0 }
  }

  private route(request: FakeRequest): FakeResponse {
    const { method, path, headers = {}, body } = request
    const pathname = new URL(path, 'http://localhost').pathname
    if (pathname.startsWith('/api/v1/')) return this.routeApiV1(request)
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

    //path parameters are uuids. Anything else is a 400, as Spring fails to convert it to a UUID
    const match = (pattern: string) => {
      const regex = new RegExp(`^${pattern.replace(/:\w+/g, '([^/]+)')}$`)
      const found = regex.exec(route)
      if (!found) return null
      const params = found.slice(1)
      if (params.some((param) => !UUID_PATTERN.test(param))) reject(400, 'Invalid UUID')
      return params
    }
    let params: string[] | null

    //sign up, sign in and the user are served by routeApiV1, like the real controller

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
      const ingredient = this.ingredients.find((i) => i.uuid === params![0])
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
        if (this.links.some((l) => l.ingredient_uuid === ingredient.uuid)) {
          return fail(409, 'Ingredient is used by a recipe')
        }
        this.remove(this.ingredients, ingredient)
        return noContent()
      }
    }

    //---- recipes ----
    if (route === '/recipes') {
      if (verb === 'GET') {
        const viewer = this.account()?.uuid ?? null
        return ok(this.recipes.filter((r) => r.is_public || r.author_uuid === viewer))
      }
      if (verb === 'POST') {
        const callerUuid = this.requireUserUuid()
        return created(
          this.insert(this.recipes, {
            author_uuid: callerUuid,
            ...this.recipeFields(data),
            created_at: this.now(),
          }),
        )
      }
    }
    if ((params = match('/recipes/:id'))) {
      const [recipeId] = params as [string]
      if (verb === 'GET') return ok(this.visibleRecipe(recipeId))
      const recipe = this.ownRecipe(recipeId)
      if (verb === 'PUT') return ok(Object.assign(recipe, this.recipeFields(data)))
      if (verb === 'DELETE') {
        const ofRecipe = <T extends { recipe_uuid: string }>(rows: T[]) =>
          rows.filter((row) => row.recipe_uuid !== recipeId)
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
      const [recipeId] = params as [string]
      if (verb === 'GET') {
        this.visibleRecipe(recipeId)
        return ok(
          this.links
            .filter((l) => l.recipe_uuid === recipeId)
            .map((link) => {
              const ingredient = this.ingredients.find((i) => i.uuid === link.ingredient_uuid)!
              return {
                uuid: link.uuid,
                ingredient_uuid: ingredient.uuid,
                name: ingredient.name,
                description: ingredient.description,
              }
            }),
        )
      }
      if (verb === 'POST') {
        this.ownRecipe(recipeId)
        const ingredientId = uuidField(data.ingredientUuid, 'ingredientUuid')
        if (!this.ingredients.some((i) => i.uuid === ingredientId)) {
          return fail(404, 'Ingredient not found')
        }
        if (
          this.links.some((l) => l.recipe_uuid === recipeId && l.ingredient_uuid === ingredientId)
        ) {
          return fail(409, 'Ingredient already linked')
        }
        return created(
          this.insert(this.links, { recipe_uuid: recipeId, ingredient_uuid: ingredientId }),
        )
      }
    }
    if ((params = match('/recipes/:id/ingredients/:ingredientId')) && verb === 'DELETE') {
      const [recipeId, ingredientId] = params as [string, string]
      this.ownRecipe(recipeId)
      const link = this.links.find(
        (l) => l.recipe_uuid === recipeId && l.ingredient_uuid === ingredientId,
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
      const clash = (recipeId: string, orderId: number, except?: Row) =>
        rows.some((r) => r.recipe_uuid === recipeId && r.order_id === orderId && r !== except)

      if ((params = match(`/recipes/:id/${segment}`))) {
        const [recipeId] = params as [string]
        if (verb === 'GET') {
          this.visibleRecipe(recipeId)
          return ok(
            rows.filter((r) => r.recipe_uuid === recipeId).sort((a, b) => a.order_id - b.order_id),
          )
        }
        if (verb === 'POST') {
          this.ownRecipe(recipeId)
          const values = fields()
          if (clash(recipeId, values.order_id)) return fail(409, 'Order already used')
          const extra = segment === 'photos' ? { created_at: this.now() } : {}
          return created(
            this.insert(rows as Row[], { recipe_uuid: recipeId, ...values, ...extra } as never),
          )
        }
      }
      if ((params = match(`/recipes/:id/${segment}/:rowId`))) {
        const [recipeId, rowId] = params as [string, string]
        this.ownRecipe(recipeId)
        const row = rows.find((r) => r.uuid === rowId && r.recipe_uuid === recipeId)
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
      const [recipeId] = params as [string]
      if (verb === 'GET') {
        this.visibleRecipe(recipeId)
        return ok(this.comments.filter((c) => c.recipe_uuid === recipeId))
      }
      if (verb === 'POST') {
        const callerUuid = this.requireUserUuid()
        this.visibleRecipe(recipeId)
        const now = this.now()
        return created(
          this.insert(this.comments, {
            recipe_uuid: recipeId,
            author_uuid: callerUuid,
            value: text(data.value, 'value', 10_000) as string,
            is_pinned: false,
            created_at: now,
            last_modified: now,
          }),
        )
      }
    }
    if ((params = match('/recipes/:id/comments/:commentId'))) {
      const [recipeId, commentId] = params as [string, string]
      const callerUuid = this.requireUserUuid()
      const recipe = this.visibleRecipe(recipeId)
      const comment = this.comments.find((c) => c.uuid === commentId && c.recipe_uuid === recipeId)
      if (!comment) return fail(404, 'Comment not found')
      const isAuthor = comment.author_uuid === callerUuid
      if (verb === 'PUT') {
        if (!isAuthor) return fail(403, 'Not the comment author')
        comment.value = text(data.value, 'value', 10_000) as string
        comment.last_modified = this.now()
        return ok(comment)
      }
      if (verb === 'DELETE') {
        if (!isAuthor && recipe.author_uuid !== callerUuid) {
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
      const [recipeId] = params as [string]
      if (verb === 'GET') {
        this.visibleRecipe(recipeId)
        return ok(
          this.recipeReactions
            .filter((r) => r.recipe_uuid === recipeId)
            .map((r) => this.recipeReactionView(r)),
        )
      }
      const callerUuid = this.requireUserUuid()
      this.visibleRecipe(recipeId)
      const existing = this.recipeReactions.find(
        (r) => r.recipe_uuid === recipeId && r.user_uuid === callerUuid,
      )
      if (verb === 'DELETE') {
        if (!existing) return fail(404, 'No reaction')
        this.remove(this.recipeReactions, existing)
        return noContent()
      }
      const reactionId = uuidField(data.reactionUuid, 'reactionUuid')
      if (!this.reactions.some((r) => r.uuid === reactionId)) return fail(404, 'Unknown reaction')
      if (verb === 'POST') {
        if (existing) return fail(409, 'Already reacted')
        return created(
          this.insert(this.recipeReactions, {
            recipe_uuid: recipeId,
            user_uuid: callerUuid,
            reaction_uuid: reactionId,
          }),
        )
      }
      if (verb === 'PUT') {
        if (!existing) return fail(404, 'No reaction')
        existing.reaction_uuid = reactionId
        return ok(existing)
      }
    }

    return fail(404, 'Not found')
  }

  //---- /api/v1, shaped like the real controller ----

  private routeApiV1({ method, path, headers = {}, body, files }: FakeRequest): FakeResponse {
    const route = new URL(path, 'http://localhost').pathname
      .slice('/api/v1'.length)
      .replace(/\/$/, '')
    const verb = method.toUpperCase()
    const header = (name: string) =>
      Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1]

    //the real backend's error body is a ProblemDetail
    const problem = (status: number, detail: string, description?: string): FakeResponse => ({
      status,
      body: {
        type: 'about:blank',
        status,
        detail,
        instance: '/api/v1' + route,
        ...(description && { Description: description }),
      },
    })

    if (route === '/auth/csrf' && verb === 'GET') return ok({ token: this.csrfToken })
    if (verb !== 'GET' && header('x-csrf-token') !== this.csrfToken) {
      return problem(403, 'Invalid CSRF token')
    }

    //like JwtAuthFilter: a bad token is rejected even on a public endpoint
    const authorization = header('authorization')
    let caller: Account | null = null
    if (authorization?.startsWith('Bearer ')) {
      const token = authorization.slice('Bearer '.length)
      caller = this.accounts.find((a) => this.tokenFor(a.username) === token) ?? null
      if (!caller)
        return problem(403, 'JWT signature does not match', 'The JWT signature is invalid')
    }

    let data: Record<string, unknown> = {}
    if (body && !files) {
      try {
        data = JSON.parse(body) as Record<string, unknown>
      } catch {
        return problem(400, 'Failed to read request')
      }
    }

    if (route === '/auth/signup' && verb === 'POST') {
      if (data.agreedToPrivacyPolicy !== true) {
        return problem(400, 'You must agree to the privacy policy to sign up')
      }
      if (data.agreedToTermsOfService !== true) {
        return problem(400, 'You must agree to the terms of service to sign up')
      }
      const email = typeof data.emailAddress === 'string' ? data.emailAddress : ''
      const password = typeof data.password === 'string' ? data.password : ''
      //the real backend has no checks here and fails the insert on a null or taken email
      if (!email || !password || this.accounts.some((a) => a.email === email)) {
        return problem(500, 'could not execute statement', 'Unknown internal server error.')
      }
      //names are optional, blanks are stored as null
      const name = (value: unknown) => (typeof value === 'string' && value.trim()) || null
      const account = this.addAccount({
        username: email,
        email,
        password,
        firstName: name(data.firstName),
        surname: name(data.surname),
      })
      return ok(this.userDto(account))
    }

    if (route === '/auth/login' && verb === 'POST') {
      const account = this.accounts.find(
        (a) => a.email === data.emailAddress && a.password === data.password,
      )
      if (!account) return problem(401, 'Bad credentials', 'The username or password is incorrect')
      this.signedIn = account.username
      return ok({ token: this.tokenFor(account.username), expiresIn: this.tokenLifetime })
    }

    if (route === '/auth/me' && verb === 'GET') {
      //Spring answers an anonymous request to a protected endpoint with an empty 403
      if (!caller) return { status: 403 }
      return ok(this.userDto(caller))
    }

    const picture = (account: Account | null | undefined): FakeResponse =>
      account?.profilePicture
        ? { status: 200, binary: { type: 'image/png', base64: account.profilePicture } }
        : problem(404, 'Profile picture not found')

    if (route === '/user/me/profile-picture' && verb === 'GET') {
      if (!caller) return { status: 403 }
      return picture(caller)
    }
    const otherPicture = /^\/user\/([^/]+)\/profile-picture$/.exec(route)
    if (otherPicture && otherPicture[1] !== 'me' && verb === 'GET') {
      if (!caller) return { status: 403 }
      if (!UUID_PATTERN.test(otherPicture[1]!))
        return problem(400, 'Failed to convert value to UUID')
      return picture(this.accounts.find((a) => a.uuid === otherPicture[1]))
    }

    if (route === '/user/me/profile-picture' && (verb === 'PUT' || verb === 'DELETE')) {
      if (!caller) return { status: 403 }
      if (verb === 'DELETE') {
        caller.profilePicture = null
        return noContent()
      }
      const upload = files?.picture
      if (!upload) return problem(400, "Required part 'picture' is not present.")
      //the real backend checks the bytes, the fake trusts the type
      if (upload.type !== 'image/png' && upload.type !== 'image/jpeg') {
        return problem(400, 'Profile picture must be a PNG or JPEG image')
      }
      caller.profilePicture = upload.base64
      return noContent()
    }

    const policy = /^\/policies\/([a-z-]+)$/.exec(route)
    if (policy && verb === 'GET') {
      const content = this.policies[policy[1]!]
      if (content === undefined) return problem(404, 'No static resource')
      if (!content.trim()) {
        return problem(404, `Policy document '${policy[1]}' has not been published yet`)
      }
      return ok({ name: policy[1], content })
    }

    return problem(404, 'No static resource')
  }

  //UserDetailDto: the uuid only, never a numeric id, the password or the picture bytes
  userDto(account: Account) {
    return {
      uuid: account.uuid,
      email: account.email,
      firstName: account.firstName,
      surname: account.surname,
      privacyPolicyAcceptedAt: null,
      termsOfServiceAcceptedAt: null,
      createdAt: account.createdAt,
    }
  }
}
