//An in-memory stand-in for the Spring backend (COM619-Controller), so tests can run without it.
//Unit tests swap it in for fetch (see use-fake-backend.ts), and the Playwright tests serve it through page.route
//(see e2e/fixtures.ts). Its only import is the ingredient catalogue (relative, so both can load it), and it's never
//part of the app bundle.
//Everything is under /api/v1 and follows the real controllers: email login, a JWT sent as a Bearer token,
//X-CSRF-TOKEN on writes, ProblemDetail error bodies, and the same paths, DTO shapes and validation rules
//(RecipePolicy, RecipeCommentPolicy, RecipePhotoPolicy).
//Every record is identified by a uuid only, like the real backend: no numeric id is ever stored, sent or accepted.
import { INGREDIENT_CATALOGUE } from '../data/ingredients'

export interface FakeRequest {
  method: string
  //path and query, e.g. /api/v1/recipe/00000000-0000-4000-8000-000000000001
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

interface Recipe extends Row {
  authorUuid: string
  title: string
  description: string | null
  timeToCook: number | null
  preparationTime: number | null
  portion: number | null
  isPublic: boolean
  isDraft: boolean
  createdAt: string
}

interface RecipeIngredientRow extends Row {
  recipeUuid: string
  ingredientUuid: string
  measurement: string
  description: string | null
}

interface Step extends Row {
  recipeUuid: string
  instruction: string
  orderId: number
}

interface Photo extends Row {
  recipeUuid: string
  //Base64
  imageData: string
  imageType: string
  orderId: number
  createdAt: string
}

interface Comment extends Row {
  recipeUuid: string
  authorUuid: string
  parentUuid: string | null
  value: string
  isPinned: boolean
  createdAt: string
  lastModified: string
}

export type ReactionKind = 'like' | 'favourite'

interface Reaction extends Row {
  recipeUuid: string
  userUuid: string
  kind: ReactionKind
  createdAt: string
}

export interface SeedRecipe {
  title: string
  description?: string
  timeToCook?: number
  preparationTime?: number
  portion?: number
  //published and public unless said otherwise
  isPublic?: boolean
  isDraft?: boolean
  steps?: string[]
  //catalogue names (any case), or a name with its measurement
  ingredients?: (string | { name: string; measurement: string })[]
}

const ok = (body?: unknown): FakeResponse => ({ status: 200, body })
const created = (body: unknown): FakeResponse => ({ status: 201, body })
const noContent = (): FakeResponse => ({ status: 204 })

//the real backend's error body is a ProblemDetail
const problem = (status: number, detail: string, description?: string): FakeResponse => ({
  status,
  body: {
    type: 'about:blank',
    status,
    detail,
    ...(description && { Description: description }),
  },
})

//Spring answers an anonymous request to a protected endpoint with an empty 403
const anonymous = (): FakeResponse => ({ status: 403 })

//thrown inside a handler to send an error response straight back
class Reject {
  constructor(public readonly response: FakeResponse) {}
}

const reject = (status: number, detail: string): never => {
  throw new Reject(problem(status, detail))
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

//the catalogue entry for a name, for seeding. Unknown names fail loudly, as the real backend would refuse them
export const catalogueIngredient = (name: string) => {
  const found = INGREDIENT_CATALOGUE.find((i) => i.name.toLowerCase() === name.toLowerCase())
  if (!found)
    throw new Error(`"${name}" is not in the ingredient catalogue (src/data/ingredients.ts)`)
  return found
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

//the backend's limits
const MAX_MINUTES = 24 * 60
const MAX_PHOTOS = 10
const MAX_PINNED = 3
const MAX_MEASUREMENT = 100

export class FakeBackend {
  readonly csrfToken = 'fake-csrf-token'
  //how long issued JWTs last, in milliseconds
  tokenLifetime = 3_600_000
  policies: Record<string, string> = { ...DEFAULT_POLICIES }
  //every request received, for tests that want to check what was sent
  readonly requests: FakeRequest[] = []

  accounts: Account[] = []
  recipes: Recipe[] = []
  recipeIngredients: RecipeIngredientRow[] = []
  steps: Step[] = []
  photos: Photo[] = []
  comments: Comment[] = []
  reactions: Reaction[] = []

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
      createdAt: this.localNow(),
    }
    this.accounts.push(row)
    return row
  }

  //the JWT /api/v1/auth/login would have issued for this account
  signIn(username: string): string {
    return this.tokenFor(username)
  }

  tokenFor(username: string): string {
    return `fake-jwt.${username}`
  }

  //a published, public recipe unless the seed says otherwise
  addRecipe(authorUuid: string, recipe: SeedRecipe): Recipe {
    const row = this.insert(this.recipes, {
      authorUuid,
      title: recipe.title,
      description: recipe.description ?? null,
      timeToCook: recipe.timeToCook ?? 20,
      preparationTime: recipe.preparationTime ?? 10,
      portion: recipe.portion ?? 4,
      isPublic: recipe.isPublic ?? true,
      isDraft: recipe.isDraft ?? false,
      createdAt: this.localNow(),
    })
    recipe.steps?.forEach((instruction, index) =>
      this.insert(this.steps, { recipeUuid: row.uuid, instruction, orderId: index + 1 }),
    )
    recipe.ingredients?.forEach((entry) => {
      const { name, measurement } =
        typeof entry === 'string' ? { name: entry, measurement: '1' } : entry
      this.insert(this.recipeIngredients, {
        recipeUuid: row.uuid,
        ingredientUuid: catalogueIngredient(name).uuid,
        measurement,
        description: null,
      })
    })
    return row
  }

  addComment(
    recipeUuid: string,
    authorUuid: string,
    value: string,
    {
      parentUuid = null,
      isPinned = false,
    }: { parentUuid?: string | null; isPinned?: boolean } = {},
  ): Comment {
    const now = this.instantNow()
    return this.insert(this.comments, {
      recipeUuid,
      authorUuid,
      parentUuid,
      value,
      isPinned,
      createdAt: now,
      lastModified: now,
    })
  }

  //createdAt can be set so stats tests can put likes on particular days
  addReaction(
    recipeUuid: string,
    userUuid: string,
    kind: ReactionKind,
    createdAt?: Date,
  ): Reaction {
    return this.insert(this.reactions, {
      recipeUuid,
      userUuid,
      kind,
      createdAt: (createdAt ?? new Date()).toISOString(),
    })
  }

  addPhoto(recipeUuid: string, base64: string, imageType = 'image/png'): Photo {
    return this.insert(this.photos, {
      recipeUuid,
      imageData: base64,
      imageType,
      orderId: this.nextPhotoOrder(recipeUuid),
      createdAt: this.localNow(),
    })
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

  //always moving forward, so an edit is always later than what it edited.
  //LocalDateTime fields have no zone, Instant fields (comments) end in Z, like the real JSON
  private nextTime() {
    return new Date(Date.UTC(2026, 0, 1) + this.tick++ * 1000).toISOString()
  }
  private localNow() {
    return this.nextTime().replace('Z', '')
  }
  private instantNow() {
    return this.nextTime()
  }

  private insert<T extends Row>(table: T[], values: Omit<T, 'uuid'>): T {
    const uuid = `00000000-0000-4000-8000-${(this.nextId++).toString(16).padStart(12, '0')}`
    const row = { uuid, ...values } as T
    table.push(row)
    return row
  }

  private nextPhotoOrder(recipeUuid: string) {
    return (
      Math.max(0, ...this.photos.filter((p) => p.recipeUuid === recipeUuid).map((p) => p.orderId)) +
      1
    )
  }

  private route({ method, path, headers = {}, body, files }: FakeRequest): FakeResponse {
    const url = new URL(path, 'http://localhost')
    if (!url.pathname.startsWith('/api/v1/')) return problem(404, 'No static resource')
    const route = url.pathname.slice('/api/v1'.length).replace(/\/$/, '')
    const query = url.searchParams
    const verb = method.toUpperCase()
    const header = (name: string) =>
      Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1]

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

    //path parameters are uuids. Anything else is a 400, as Spring fails to convert it to a UUID
    const match = (pattern: string) => {
      const regex = new RegExp(`^${pattern.replace(/:\w+/g, '([^/]+)')}$`)
      const found = regex.exec(route)
      if (!found) return null
      const params = found.slice(1)
      if (params.some((param) => !UUID_PATTERN.test(param))) {
        reject(400, 'Failed to convert value to UUID')
      }
      return params
    }

    //---- AuthenticationController ----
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
      return ok({ token: this.tokenFor(account.username), expiresIn: this.tokenLifetime })
    }

    if (route === '/auth/me' && verb === 'GET') {
      if (!caller) return anonymous()
      return ok(this.userDto(caller))
    }

    //---- PolicyController ----
    const policy = /^\/policies\/([a-z-]+)$/.exec(route)
    if (policy && verb === 'GET') {
      const content = this.policies[policy[1]!]
      if (content === undefined) return problem(404, 'No static resource')
      if (!content.trim()) {
        return problem(404, `Policy document '${policy[1]}' has not been published yet`)
      }
      return ok({ name: policy[1], content })
    }

    //---- GuestController ----
    if (route === '/guest/tiles' && verb === 'GET') {
      const visible = this.recipes
        .filter((r) => r.isPublic && !r.isDraft)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      return this.page(
        visible.map((r) => this.tileDto(r)),
        query,
      )
    }

    //everything below needs a signed in user
    if (!caller) return anonymous()

    //---- ProfilePictureController ----
    const picture = (account: Account | null | undefined): FakeResponse =>
      account?.profilePicture
        ? { status: 200, binary: { type: 'image/png', base64: account.profilePicture } }
        : problem(404, 'No profile picture')

    if (route === '/user/me/profile-picture') {
      if (verb === 'GET') return picture(caller)
      if (verb === 'DELETE') {
        caller.profilePicture = null
        return noContent()
      }
      if (verb === 'PUT') {
        const upload = files?.picture
        if (!upload) return problem(400, "Required part 'picture' is not present.")
        //the real backend checks the bytes, the fake trusts the type
        if (upload.type !== 'image/png' && upload.type !== 'image/jpeg') {
          return problem(400, 'Profile picture must be a PNG or JPEG image')
        }
        caller.profilePicture = upload.base64
        return noContent()
      }
    }
    let params: string[] | null
    if ((params = match('/user/:uuid/profile-picture')) && verb === 'GET') {
      return picture(this.accounts.find((a) => a.uuid === params![0]))
    }

    //---- UserProfileController ----
    //like UserProfileService.deleteAccount: their recipes and everything on them, their comments and the
    //replies to them, their likes and favourites, then the account itself
    if (route === '/account/profile' && verb === 'DELETE') {
      const leaving = caller.uuid
      const ownRecipes = new Set(
        this.recipes.filter((r) => r.authorUuid === leaving).map((r) => r.uuid),
      )
      const notOnOwnRecipe = <T extends { recipeUuid: string }>(rows: T[]) =>
        rows.filter((row) => !ownRecipes.has(row.recipeUuid))
      const deletedComments = new Set(
        this.comments
          .filter((c) => c.authorUuid === leaving || ownRecipes.has(c.recipeUuid))
          .map((c) => c.uuid),
      )
      this.comments = this.comments.filter(
        (c) => !deletedComments.has(c.uuid) && !(c.parentUuid && deletedComments.has(c.parentUuid)),
      )
      this.reactions = notOnOwnRecipe(this.reactions).filter((r) => r.userUuid !== leaving)
      this.recipeIngredients = notOnOwnRecipe(this.recipeIngredients)
      this.steps = notOnOwnRecipe(this.steps)
      this.photos = notOnOwnRecipe(this.photos)
      this.recipes = this.recipes.filter((r) => !ownRecipes.has(r.uuid))
      this.accounts = this.accounts.filter((a) => a !== caller)
      return noContent()
    }
    if (route === '/account/profile' && verb === 'PUT') {
      const name = (value: unknown, field: string) => {
        if (typeof value !== 'string') return reject(400, `${field} is required`)
        if (/\p{Extended_Pictographic}/u.test(value)) {
          return reject(
            400,
            `${field} must contain only letters, combining marks, spaces, and punctuation; emoji are not allowed`,
          )
        }
        if (!value.trim()) return reject(400, `${field} must not be blank`)
        if (value.trim().length > 255) return reject(400, `${field} must be at most 255 characters`)
        return value.trim()
      }
      caller.firstName = name(data.firstName, 'firstName')
      caller.surname = name(data.surname, 'surname')
      const { uuid, email, firstName, surname, createdAt } = caller
      return ok({ uuid, email, firstName, surname, createdAt })
    }

    //---- UserStatsController ----
    if (route === '/recipe/me/stats' && verb === 'GET') {
      return ok(this.stats(caller, Number(query.get('days') ?? 15)))
    }

    //---- RecipeEditorController ----
    if (route === '/recipe/me' && verb === 'GET') {
      const own = this.recipes
        .filter((r) => r.authorUuid === caller.uuid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(({ uuid, title, description, isPublic, isDraft, createdAt }) => ({
          uuid,
          title,
          description,
          isPublic,
          isDraft,
          createdAt,
        }))
      return this.page(own, query)
    }

    if (route === '/recipe' && verb === 'POST') {
      const title =
        typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Untitled Recipe'
      const recipe = this.insert(this.recipes, {
        authorUuid: caller.uuid,
        title,
        description: typeof data.description === 'string' ? data.description : null,
        timeToCook: null,
        preparationTime: null,
        portion: null,
        isPublic: false,
        isDraft: true,
        createdAt: this.localNow(),
      })
      return created(this.detailDto(recipe))
    }

    if ((params = match('/recipe/:uuid'))) {
      const recipeUuid = params[0]!
      if (verb === 'GET') return ok(this.detailDto(this.visibleRecipe(recipeUuid, caller)))
      const recipe = this.ownRecipe(recipeUuid, caller)
      if (verb === 'PUT') return ok(this.detailDto(this.updateRecipe(recipe, data)))
      if (verb === 'DELETE') {
        const others = <T extends { recipeUuid: string }>(rows: T[]) =>
          rows.filter((row) => row.recipeUuid !== recipeUuid)
        this.recipeIngredients = others(this.recipeIngredients)
        this.steps = others(this.steps)
        this.photos = others(this.photos)
        this.comments = others(this.comments)
        this.reactions = others(this.reactions)
        this.recipes = this.recipes.filter((r) => r !== recipe)
        return noContent()
      }
    }

    //---- RecipePhotoController ----
    if ((params = match('/recipe/:uuid/photos')) && verb === 'POST') {
      const recipe = this.ownRecipe(params[0]!, caller)
      const upload = files?.photo
      if (!upload) return problem(400, "Required part 'photo' is not present.")
      if (upload.type !== 'image/png' && upload.type !== 'image/jpeg') {
        return problem(400, 'Photo must be a JPEG or PNG image')
      }
      if (this.photos.filter((p) => p.recipeUuid === recipe.uuid).length >= MAX_PHOTOS) {
        return problem(409, `A recipe can have at most ${MAX_PHOTOS} photos`)
      }
      return created(this.photoDto(this.addPhoto(recipe.uuid, upload.base64, upload.type)))
    }
    if ((params = match('/recipe/:uuid/photos/:photoUuid')) && verb === 'DELETE') {
      const recipe = this.ownRecipe(params[0]!, caller)
      const photo = this.photos.find((p) => p.uuid === params![1] && p.recipeUuid === recipe.uuid)
      if (!photo) return problem(404, 'Photo not found')
      this.photos = this.photos.filter((p) => p !== photo)
      return noContent()
    }

    //---- RecipeCommentController ----
    if ((params = match('/recipe/:uuid/comments'))) {
      const recipe = this.visibleRecipe(params[0]!, caller)
      if (verb === 'GET') {
        const topLevel = this.comments
          .filter((c) => c.recipeUuid === recipe.uuid && !c.parentUuid)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        return ok(topLevel.map((c) => this.commentDto(c, true)))
      }
      if (verb === 'POST') {
        if (typeof data.value !== 'string' || !data.value.trim()) {
          return problem(400, 'Comment value is required')
        }
        let parentUuid: string | null = null
        if (data.parentCommentUuid) {
          const parent = this.comments.find((c) => c.uuid === data.parentCommentUuid)
          if (!parent) return problem(404, 'Parent comment not found')
          if (parent.recipeUuid !== recipe.uuid) {
            return problem(400, 'Parent comment is on a different recipe')
          }
          if (parent.parentUuid) return problem(400, 'Only top-level comments can be replied to')
          parentUuid = parent.uuid
        }
        const comment = this.addComment(recipe.uuid, caller.uuid, data.value.trim(), { parentUuid })
        return created(this.commentDto(comment, false))
      }
    }
    if ((params = match('/recipe/:uuid/comments/:commentUuid'))) {
      const recipe = this.recipes.find((r) => r.uuid === params![0])
      if (!recipe) return problem(404, 'Recipe not found')
      const comment = this.comments.find(
        (c) => c.uuid === params![1] && c.recipeUuid === recipe.uuid,
      )
      if (!comment) return problem(404, 'Comment not found')
      if (verb === 'PATCH') {
        const value = data.value
        const isPinned = data.isPinned
        if (value === undefined && isPinned === undefined) return problem(400, 'Nothing to update')
        if (value !== undefined && (typeof value !== 'string' || !value.trim())) {
          return problem(400, 'Comment value cannot be blank')
        }
        if (value !== undefined && comment.authorUuid !== caller.uuid) {
          return problem(403, 'Only the comment author can edit its text')
        }
        if (isPinned !== undefined && recipe.authorUuid !== caller.uuid) {
          return problem(403, 'Only the recipe author can pin comments')
        }
        if (isPinned === true) {
          if (comment.parentUuid) return problem(400, 'Only top-level comments can be pinned')
          const otherPinned = this.comments.filter(
            (c) => c.recipeUuid === recipe.uuid && c.isPinned && c !== comment,
          ).length
          if (otherPinned >= MAX_PINNED) {
            return problem(409, `A recipe can have at most ${MAX_PINNED} pinned comments`)
          }
        }
        if (typeof value === 'string') comment.value = value.trim()
        if (typeof isPinned === 'boolean') comment.isPinned = isPinned
        comment.lastModified = this.instantNow()
        return ok(this.commentDto(comment, true))
      }
      if (verb === 'DELETE') {
        if (comment.authorUuid !== caller.uuid && recipe.authorUuid !== caller.uuid) {
          return problem(403, 'Only the comment author or recipe author can delete this comment')
        }
        this.comments = this.comments.filter((c) => c !== comment && c.parentUuid !== comment.uuid)
        return noContent()
      }
    }

    //---- RecipeReactionController ----
    if ((params = match('/recipe/:uuid/reactions')) && verb === 'GET') {
      return ok(this.reactionsDto(this.visibleRecipe(params[0]!, caller), caller))
    }
    const reactionRoute = /^\/recipe\/([^/]+)\/reactions\/(like|favourite)$/.exec(route)
    if (reactionRoute && (verb === 'PUT' || verb === 'DELETE')) {
      const [, recipeUuid, kind] = reactionRoute as unknown as [string, string, ReactionKind]
      if (!UUID_PATTERN.test(recipeUuid)) return problem(400, 'Failed to convert value to UUID')
      const mine = (r: Reaction) =>
        r.recipeUuid === recipeUuid && r.userUuid === caller.uuid && r.kind === kind
      if (verb === 'DELETE') {
        if (!this.recipes.some((r) => r.uuid === recipeUuid))
          return problem(404, 'Recipe not found')
        this.reactions = this.reactions.filter((r) => !mine(r))
        return noContent()
      }
      const recipe = this.visibleRecipe(recipeUuid, caller)
      if (!this.reactions.some(mine)) this.addReaction(recipe.uuid, caller.uuid, kind)
      return ok(this.reactionsDto(recipe, caller))
    }

    return problem(404, 'No static resource')
  }

  //a draft or private recipe is a 403 to anyone but its author
  private visibleRecipe(recipeUuid: string, caller: Account): Recipe {
    const recipe =
      this.recipes.find((r) => r.uuid === recipeUuid) ?? reject(404, 'Recipe not found')
    if ((recipe.isDraft || !recipe.isPublic) && recipe.authorUuid !== caller.uuid) {
      reject(403, 'Recipe is not accessible')
    }
    return recipe
  }

  private ownRecipe(recipeUuid: string, caller: Account): Recipe {
    const recipe =
      this.recipes.find((r) => r.uuid === recipeUuid) ?? reject(404, 'Recipe not found')
    if (recipe.authorUuid !== caller.uuid) {
      reject(403, 'Only the recipe author can change this recipe')
    }
    return recipe
  }

  //PUT /recipe/{uuid}, with RecipePolicy's checks
  private updateRecipe(recipe: Recipe, data: Record<string, unknown>): Recipe {
    const require = (condition: boolean, message: string) => {
      if (!condition) reject(400, message)
    }
    const minutes = (value: unknown, label: string) => {
      if (value === null || value === undefined) return null
      require(typeof value === 'number' &&
        value >= 0 &&
        value <= MAX_MINUTES, `${label} must be between 0 and ${MAX_MINUTES} minutes`)
      return value as number
    }
    require(typeof data.isDraft === 'boolean' &&
      typeof data.isPublic === 'boolean', 'isDraft and isPublic are required')
    require(Array.isArray(data.steps) &&
      Array.isArray(data.ingredients), 'steps and ingredients are required')
    const preparationTime = minutes(data.preparationTime, 'Preparation time')
    const timeToCook = minutes(data.timeToCook, 'Cooking time')
    const portion =
      data.portion === null || data.portion === undefined ? null : (data.portion as number)
    require(portion === null ||
      (Number.isInteger(portion) && portion >= 1), 'Yield must be at least 1')

    const steps = data.steps as { uuid?: string | null; instruction?: unknown; orderId?: unknown }[]
    const ingredients = data.ingredients as {
      uuid?: string | null
      ingredientUuid?: unknown
      measurement?: unknown
      description?: unknown
    }[]
    const orders = new Set<unknown>()
    for (const step of steps) {
      require(typeof step.instruction === 'string' &&
        !!step.instruction.trim(), 'Every step needs an instruction')
      require(step.orderId !== null && step.orderId !== undefined, 'Every step needs an orderId')
      require(!orders.has(step.orderId), 'Two steps cannot have the same orderId')
      orders.add(step.orderId)
    }
    const picked = new Set<unknown>()
    for (const ingredient of ingredients) {
      require(typeof ingredient.ingredientUuid ===
        'string', 'Every ingredient needs an ingredientUuid')
      require(typeof ingredient.measurement === 'string' &&
        !!ingredient.measurement.trim(), 'Every ingredient needs a measurement')
      require((ingredient.measurement as string).trim().length <=
        MAX_MEASUREMENT, `Measurements cannot be longer than ${MAX_MEASUREMENT} characters`)
      require(!picked.has(
        ingredient.ingredientUuid,
      ), 'An ingredient can only be added to a recipe once')
      picked.add(ingredient.ingredientUuid)
    }
    if (data.isDraft === false) {
      require(steps.length > 0, 'A published recipe needs at least one step')
      require(ingredients.length > 0, 'A published recipe needs at least one ingredient')
      require(portion !== null, 'A published recipe needs a yield')
      require(preparationTime !== null, 'A published recipe needs a preparation time')
      require(timeToCook !== null, 'A published recipe needs a cooking time')
    }

    //uuids sent back must belong to this recipe, as in RecipeService.existingOrNewUuid
    const keepUuid = (uuid: string | null | undefined, existing: Row[], message: string) => {
      if (!uuid) return null
      if (!existing.some((row) => row.uuid === uuid)) reject(400, message)
      return uuid
    }
    const oldSteps = this.steps.filter((s) => s.recipeUuid === recipe.uuid)
    const oldIngredients = this.recipeIngredients.filter((i) => i.recipeUuid === recipe.uuid)
    const newSteps = steps.map((step) => ({
      uuid: keepUuid(step.uuid, oldSteps, 'Step does not belong to this recipe'),
      recipeUuid: recipe.uuid,
      instruction: (step.instruction as string).trim(),
      orderId: step.orderId as number,
    }))
    const newIngredients = ingredients.map((ingredient) => {
      if (!INGREDIENT_CATALOGUE.some((i) => i.uuid === ingredient.ingredientUuid)) {
        reject(400, 'Unknown ingredient')
      }
      return {
        uuid: keepUuid(
          ingredient.uuid,
          oldIngredients,
          'Recipe ingredient does not belong to this recipe',
        ),
        recipeUuid: recipe.uuid,
        ingredientUuid: ingredient.ingredientUuid as string,
        measurement: (ingredient.measurement as string).trim(),
        description: typeof ingredient.description === 'string' ? ingredient.description : null,
      }
    })

    Object.assign(recipe, {
      title:
        typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Untitled Recipe',
      description: typeof data.description === 'string' ? data.description : null,
      timeToCook,
      preparationTime,
      portion,
      isPublic: data.isPublic,
      isDraft: data.isDraft,
    })
    this.steps = this.steps.filter((s) => s.recipeUuid !== recipe.uuid)
    this.recipeIngredients = this.recipeIngredients.filter((i) => i.recipeUuid !== recipe.uuid)
    newSteps.forEach(({ uuid, ...step }) =>
      uuid ? this.steps.push({ uuid, ...step }) : this.insert(this.steps, step),
    )
    newIngredients.forEach(({ uuid, ...row }) =>
      uuid
        ? this.recipeIngredients.push({ uuid, ...row })
        : this.insert(this.recipeIngredients, row),
    )
    return recipe
  }

  //a Spring Data page, in the flat PageImpl shape
  private page<T>(rows: T[], query: URLSearchParams) {
    const page = Number(query.get('page') ?? 0)
    const size = Number(query.get('size') ?? 100)
    if (page < 0 || size < 1) reject(400, 'Page must be non-negative and size must be positive')
    const content = rows.slice(page * size, page * size + size)
    const totalPages = Math.ceil(rows.length / size)
    return ok({
      content,
      number: page,
      size,
      totalElements: rows.length,
      totalPages,
      first: page === 0,
      last: page + 1 >= totalPages,
      numberOfElements: content.length,
      empty: content.length === 0,
    })
  }

  private photoDto(photo: Photo) {
    const { uuid, imageData, imageType, orderId, createdAt } = photo
    return { uuid, imageData, imageType, orderId, createdAt }
  }

  private detailDto(recipe: Recipe) {
    const byOrder = <T extends { orderId: number }>(rows: T[]) =>
      rows
        .filter((r) => (r as unknown as { recipeUuid: string }).recipeUuid === recipe.uuid)
        .sort((a, b) => a.orderId - b.orderId)
    return {
      uuid: recipe.uuid,
      authorUuid: recipe.authorUuid,
      title: recipe.title,
      description: recipe.description,
      timeToCook: recipe.timeToCook,
      preparationTime: recipe.preparationTime,
      portion: recipe.portion,
      isPublic: recipe.isPublic,
      isDraft: recipe.isDraft,
      createdAt: recipe.createdAt,
      ingredients: this.recipeIngredients
        .filter((i) => i.recipeUuid === recipe.uuid)
        .map((row) => ({
          uuid: row.uuid,
          ingredientUuid: row.ingredientUuid,
          ingredientName:
            INGREDIENT_CATALOGUE.find((i) => i.uuid === row.ingredientUuid)?.name ?? '',
          measurement: row.measurement,
          description: row.description,
        })),
      photos: byOrder(this.photos).map((photo) => this.photoDto(photo)),
      steps: byOrder(this.steps).map(({ uuid, instruction, orderId }) => ({
        uuid,
        instruction,
        orderId,
      })),
    }
  }

  private count(recipeUuid: string, kind: ReactionKind) {
    return this.reactions.filter((r) => r.recipeUuid === recipeUuid && r.kind === kind).length
  }

  private tileDto(recipe: Recipe) {
    const photo = this.photos
      .filter((p) => p.recipeUuid === recipe.uuid)
      .sort((a, b) => a.orderId - b.orderId)[0]
    return {
      uuid: recipe.uuid,
      title: recipe.title,
      description: recipe.description,
      authorUuid: recipe.authorUuid,
      photo: photo?.imageData ?? null,
      photoType: photo?.imageType ?? null,
      likesCount: this.count(recipe.uuid, 'like'),
      favouritesCount: this.count(recipe.uuid, 'favourite'),
    }
  }

  private reactionsDto(recipe: Recipe, caller: Account) {
    const has = (kind: ReactionKind) =>
      this.reactions.some(
        (r) => r.recipeUuid === recipe.uuid && r.userUuid === caller.uuid && r.kind === kind,
      )
    return {
      likesCount: this.count(recipe.uuid, 'like'),
      favouritesCount: this.count(recipe.uuid, 'favourite'),
      isLiked: has('like'),
      isFavourited: has('favourite'),
    }
  }

  //"Anonymous" when the author gave no name, as in RecipeCommentService
  private displayName(authorUuid: string) {
    const author = this.accounts.find((a) => a.uuid === authorUuid)
    const name = [author?.firstName, author?.surname]
      .filter((part) => part && part.trim())
      .join(' ')
    return name || 'Anonymous'
  }

  private commentDto(comment: Comment, withReplies: boolean): unknown {
    return {
      uuid: comment.uuid,
      recipeUuid: comment.recipeUuid,
      authorUuid: comment.authorUuid,
      authorDisplayName: this.displayName(comment.authorUuid),
      parentCommentUuid: comment.parentUuid,
      value: comment.value,
      isPinned: comment.isPinned,
      createdAt: comment.createdAt,
      lastModified: comment.lastModified,
      replies: withReplies
        ? this.comments
            .filter((c) => c.parentUuid === comment.uuid)
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
            .map((reply) => this.commentDto(reply, false))
        : [],
    }
  }

  //UserStatsDto. Days are worked out in UTC, which is all the tests need
  private stats(caller: Account, days: number) {
    if (!Number.isInteger(days) || days < 1 || days > 365)
      reject(400, 'Days must be between 1 and 365')
    const shared = this.recipes.filter(
      (r) => r.authorUuid === caller.uuid && r.isPublic && !r.isDraft,
    )
    const dayKey = (date: Date) => date.toISOString().slice(0, 10)
    const today = new Date()
    const dayBefore = (n: number) =>
      dayKey(
        new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - n)),
      )
    const recent = Array.from({ length: days }, (_, i) => dayBefore(days - 1 - i))
    const previous = Array.from({ length: days }, (_, i) => dayBefore(2 * days - 1 - i))
    const likesOn = (date: string) =>
      this.reactions.filter(
        (r) =>
          r.kind === 'like' &&
          shared.some((s) => s.uuid === r.recipeUuid) &&
          r.createdAt.slice(0, 10) === date,
      ).length
    const recipes = shared
      .map((recipe) => ({
        recipeUuid: recipe.uuid,
        title: recipe.title,
        likes: this.count(recipe.uuid, 'like'),
        favourites: this.count(recipe.uuid, 'favourite'),
        comments: this.comments.filter((c) => c.recipeUuid === recipe.uuid).length,
      }))
      .sort((a, b) => b.likes - a.likes || a.title.localeCompare(b.title))
    const sum = (pick: (r: (typeof recipes)[number]) => number) =>
      recipes.reduce((n, r) => n + pick(r), 0)
    return {
      sharedRecipes: shared.length,
      totalLikes: sum((r) => r.likes),
      totalFavourites: sum((r) => r.favourites),
      totalComments: sum((r) => r.comments),
      dailyLikes: recent.map((date) => ({ date, likes: likesOn(date) })),
      likesPreviousPeriod: previous.reduce((n, date) => n + likesOn(date), 0),
      recipes,
    }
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
