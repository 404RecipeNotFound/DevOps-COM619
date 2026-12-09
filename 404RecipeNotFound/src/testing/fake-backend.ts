//An in-memory stand-in for the Spring backend, following docs/BACKEND_API.md, so tests can run without it.
//Unit tests swap it in for fetch (see use-fake-backend.ts), and the Playwright tests serve it through page.route
//(see e2e/fixtures.ts). Imports are relative so both can load it, and it's never part of the app bundle.
import { INGREDIENTS } from '../data/ingredients'

export interface FakeRequest {
  method: string
  //path and query, e.g. /recipe/me/stats?days=15
  path: string
  headers?: Record<string, string>
  body?: string | null
  //the uploaded file as Base64, for photo and profile picture uploads
  file?: string
}

export interface FakeResponse {
  status: number
  body?: unknown
}

export interface FakeAccount {
  uuid: string
  email: string
  password: string
  firstName: string
  surname: string
  picture: string | null
  createdAt: string
}

interface Photo {
  uuid: string
  imageData: string
  orderId: number
  createdAt: string
}

export interface FakeRecipe {
  uuid: string
  authorUuid: string
  title: string
  description: string | null
  timeToCook: number | null
  preparationTime: number | null
  yield: number | null
  isPublic: boolean
  isDraft: boolean
  createdAt: string
  updatedAt: string
  steps: { uuid: string; instruction: string; orderId: number }[]
  ingredients: {
    uuid: string
    ingredientUuid: string
    ingredientName: string
    measurement: string
    description: string | null
  }[]
  photos: Photo[]
}

interface Comment {
  uuid: string
  recipeUuid: string
  authorUuid: string
  parentCommentUuid: string | null
  value: string
  isPinned: boolean
  createdAt: string
  lastModified: string
}

interface Reaction {
  recipeUuid: string
  userUuid: string
  type: 'like' | 'favourite'
  //YYYY-MM-DD
  date: string
}

export interface SeedRecipe {
  title: string
  description?: string
  isPublic?: boolean
  isDraft?: boolean
  steps?: string[]
  //names from src/data/ingredients.ts
  ingredients?: string[]
}

type Json = Record<string, unknown>

const MAX_PHOTOS = 10

const ok = (body?: unknown): FakeResponse => ({ status: 200, body })
const created = (body: unknown): FakeResponse => ({ status: 201, body })
const noContent = (): FakeResponse => ({ status: 204 })
const fail = (status: number, detail: string): FakeResponse => ({
  status,
  body: { status, detail },
})
//what Spring Security sends when nobody is signed in
const forbidden = (): FakeResponse => ({ status: 403 })

//thrown inside a handler to send an error response straight back
class Reject {
  constructor(public readonly response: FakeResponse) {}
}

const reject = (status: number, detail: string): never => {
  throw new Reject(fail(status, detail))
}

const check = (condition: unknown, detail: string) => {
  if (!condition) reject(400, detail)
}

const isText = (value: unknown): value is string => typeof value === 'string' && !!value.trim()

export class FakeBackend {
  //every request received, for tests that want to check what was sent
  readonly requests: FakeRequest[] = []

  accounts: FakeAccount[] = []
  recipes: FakeRecipe[] = []
  comments: Comment[] = []
  reactions: Reaction[] = []
  //the real backend only lets signed in users see recipes at the moment
  guestsCanRead = false

  private nextId = 1
  private tick = 0

  //---- seeding helpers for tests ----

  //chef becomes chef@example.com / Password1
  addAccount(name: string, details: Partial<FakeAccount> = {}): FakeAccount {
    const account: FakeAccount = {
      uuid: this.newUuid(),
      email: `${name}@example.com`,
      password: 'Password1',
      firstName: name,
      surname: 'Cook',
      picture: null,
      createdAt: this.now(),
      ...details,
    }
    this.accounts.push(account)
    return account
  }

  tokenFor(account: FakeAccount) {
    return `token-${account.uuid}`
  }

  addRecipe(author: FakeAccount, recipe: SeedRecipe): FakeRecipe {
    const steps = recipe.steps ?? ['Mix it all together.']
    const ingredients = recipe.ingredients ?? ['Caster Sugar']
    const now = this.now()
    const row: FakeRecipe = {
      uuid: this.newUuid(),
      authorUuid: author.uuid,
      title: recipe.title,
      description: recipe.description ?? null,
      timeToCook: 10,
      preparationTime: 5,
      yield: 4,
      isPublic: recipe.isPublic ?? true,
      isDraft: recipe.isDraft ?? false,
      createdAt: now,
      updatedAt: now,
      steps: this.toSteps(steps.map((instruction, i) => ({ instruction, orderId: i + 1 }))),
      ingredients: this.toIngredients(
        ingredients.map((name) => ({
          ingredientUuid: INGREDIENTS.find((ingredient) => ingredient.name === name)?.uuid,
          measurement: '100g',
        })),
      ),
      photos: [],
    }
    this.recipes.push(row)
    return row
  }

  addComment(recipe: FakeRecipe, author: FakeAccount, value: string, parent?: Comment): Comment {
    const now = this.now()
    const comment: Comment = {
      uuid: this.newUuid(),
      recipeUuid: recipe.uuid,
      authorUuid: author.uuid,
      parentCommentUuid: parent?.uuid ?? null,
      value,
      isPinned: false,
      createdAt: now,
      lastModified: now,
    }
    this.comments.push(comment)
    return comment
  }

  addReaction(recipe: FakeRecipe, user: FakeAccount, type: Reaction['type']) {
    this.reactions.push({
      recipeUuid: recipe.uuid,
      userUuid: user.uuid,
      type,
      date: this.daysAgo(0),
    })
  }

  //---- transports ----

  //drop-in replacement for window.fetch
  fetch = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const parsed = new URL(url, 'http://localhost')
    const file =
      init.body instanceof FormData
        ? (init.body.get('photo') ?? init.body.get('profilePicture'))
        : null
    const result = this.handle({
      method: init.method ?? 'GET',
      path: parsed.pathname + parsed.search,
      headers: Object.fromEntries(new Headers(init.headers).entries()),
      body: typeof init.body === 'string' ? init.body : null,
      file: file instanceof Blob ? await this.toBase64(file) : undefined,
    })
    const hasBody = result.body !== undefined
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
    return new Date(Date.UTC(2026, 0, 1, 12) + this.tick++ * 1000).toISOString()
  }

  private daysAgo(days: number) {
    return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
  }

  private newUuid() {
    return `00000000-0000-4000-8000-${String(this.nextId++).padStart(12, '0')}`
  }

  private toBase64(file: Blob) {
    return new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '')
      reader.readAsDataURL(file)
    })
  }

  private toSteps(steps: Json[]): FakeRecipe['steps'] {
    return steps.map((step) => {
      check(isText(step.instruction), 'Every step needs an instruction')
      return {
        uuid: this.newUuid(),
        instruction: step.instruction as string,
        orderId: step.orderId as number,
      }
    })
  }

  private toIngredients(ingredients: Json[]): FakeRecipe['ingredients'] {
    const used = new Set(ingredients.map((ingredient) => ingredient.ingredientUuid))
    check(used.size === ingredients.length, 'An ingredient can only be added to a recipe once')
    return ingredients.map(({ ingredientUuid, measurement }) => {
      const ingredient =
        INGREDIENTS.find((i) => i.uuid === ingredientUuid) ?? reject(400, 'Unknown ingredient')
      check(isText(measurement), 'Every ingredient needs a measurement')
      return {
        uuid: this.newUuid(),
        ingredientUuid: ingredient.uuid,
        ingredientName: ingredient.name,
        measurement: measurement as string,
        description: null,
      }
    })
  }

  private updateRecipe(recipe: FakeRecipe, data: Json) {
    const flags = [data.isDraft, data.isPublic]
    check(
      flags.every((flag) => typeof flag === 'boolean'),
      'isDraft and isPublic are required',
    )
    check(data.steps && data.ingredients, 'steps and ingredients are required')
    check(data.yield === null || (data.yield as number) >= 1, 'Yield must be at least 1')
    const steps = data.steps as Json[]
    const ingredients = data.ingredients as Json[]
    if (!data.isDraft) {
      check(steps.length, 'A published recipe needs at least one step')
      check(ingredients.length, 'A published recipe needs at least one ingredient')
      check(data.yield !== null, 'A published recipe needs a yield')
    }
    Object.assign(recipe, {
      title: isText(data.title) ? data.title : 'Untitled Recipe',
      description: data.description ?? null,
      timeToCook: data.timeToCook ?? null,
      preparationTime: data.preparationTime ?? null,
      yield: data.yield,
      isPublic: data.isPublic,
      isDraft: data.isDraft,
      updatedAt: this.now(),
      steps: this.toSteps(steps),
      ingredients: this.toIngredients(ingredients),
    })
  }

  private accountView({ uuid, email, firstName, surname, picture, createdAt }: FakeAccount) {
    return { uuid, email, firstName, surname, createdAt, profilePictureThumbnail: picture }
  }

  private commentView(comment: Comment): Json {
    const author = this.accounts.find((account) => account.uuid === comment.authorUuid)
    return {
      ...comment,
      authorDisplayName: `${author?.firstName} ${author?.surname}`,
      replies: this.comments
        .filter((reply) => reply.parentCommentUuid === comment.uuid)
        .map((reply) => this.commentView(reply)),
    }
  }

  private reactionsTo(recipe: FakeRecipe, type: Reaction['type']) {
    return this.reactions.filter((r) => r.recipeUuid === recipe.uuid && r.type === type)
  }

  private reactionsView(recipe: FakeRecipe, user: FakeAccount) {
    const likes = this.reactionsTo(recipe, 'like')
    const favourites = this.reactionsTo(recipe, 'favourite')
    return {
      likesCount: likes.length,
      favouritesCount: favourites.length,
      isLiked: likes.some((r) => r.userUuid === user.uuid),
      isFavourited: favourites.some((r) => r.userUuid === user.uuid),
    }
  }

  private myRecipesView(user: FakeAccount, filters: URLSearchParams) {
    const matches = (name: string, value: boolean) =>
      !filters.has(name) || filters.get(name) === String(value)
    return this.recipes
      .map((recipe) => ({
        uuid: recipe.uuid,
        title: recipe.title,
        description: recipe.description,
        isDraft: recipe.isDraft,
        isPublic: recipe.isPublic,
        belongsToYou: recipe.authorUuid === user.uuid,
        isFavourited: this.reactionsView(recipe, user).isFavourited,
        createdAt: recipe.createdAt,
        updatedAt: recipe.updatedAt,
      }))
      .filter((r) => r.belongsToYou || (r.isFavourited && r.isPublic && !r.isDraft))
      .filter(
        (r) =>
          matches('isDraft', r.isDraft) &&
          matches('isPublic', r.isPublic) &&
          matches('belongsToYou', r.belongsToYou) &&
          matches('favourited', r.isFavourited),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  private statsView(user: FakeAccount, days: number) {
    const shared = this.recipes.filter(
      (recipe) => recipe.authorUuid === user.uuid && recipe.isPublic && !recipe.isDraft,
    )
    const likes = shared.flatMap((recipe) => this.reactionsTo(recipe, 'like'))
    const recipes = shared.map((recipe) => ({
      recipeUuid: recipe.uuid,
      title: recipe.title,
      likes: this.reactionsTo(recipe, 'like').length,
      favourites: this.reactionsTo(recipe, 'favourite').length,
      comments: this.comments.filter((c) => c.recipeUuid === recipe.uuid).length,
    }))
    return {
      sharedRecipes: shared.length,
      totalLikes: likes.length,
      totalFavourites: recipes.reduce((total, recipe) => total + recipe.favourites, 0),
      totalComments: recipes.reduce((total, recipe) => total + recipe.comments, 0),
      dailyLikes: Array.from({ length: days }, (_, index) => {
        const date = this.daysAgo(days - 1 - index)
        return { date, likes: likes.filter((like) => like.date === date).length }
      }),
      likesPreviousPeriod: 0,
      recipes: recipes.sort((a, b) => b.likes - a.likes || a.title.localeCompare(b.title)),
    }
  }

  private route(request: FakeRequest): FakeResponse {
    const { pathname, searchParams } = new URL(request.path, 'http://localhost')
    const route = `${request.method} ${pathname}`
    const data = (request.body ? JSON.parse(request.body) : {}) as Json
    const headers = new Headers(request.headers)
    const user = this.accounts.find(
      (account) => headers.get('Authorization') === `Bearer ${this.tokenFor(account)}`,
    )

    //---- public ----
    if (route === 'POST /api/v1/auth/signup') {
      //the real one doesn't say why either
      if (this.accounts.some((account) => account.email === data.emailAddress)) return forbidden()
      const account = this.addAccount('new', {
        email: data.emailAddress as string,
        password: data.password as string,
        firstName: data.firstName as string,
        surname: data.surname as string,
      })
      return ok(this.accountView(account))
    }
    if (route === 'POST /api/v1/auth/login') {
      const account = this.accounts.find(
        (a) => a.email === data.emailAddress && a.password === data.password,
      )
      return account ? ok({ token: this.tokenFor(account), expiresIn: 3_600_000 }) : forbidden()
    }
    if (route === 'GET /guest/tiles' && (user || this.guestsCanRead)) {
      const shared = this.recipes.filter((recipe) => recipe.isPublic && !recipe.isDraft)
      return ok({
        content: shared.reverse().map((recipe) => ({
          uuid: recipe.uuid,
          title: recipe.title,
          description: recipe.description,
          authorUuid: recipe.authorUuid,
          photo: recipe.photos[0]?.imageData ?? null,
          likesCount: this.reactionsTo(recipe, 'like').length,
          favouritesCount: this.reactionsTo(recipe, 'favourite').length,
        })),
      })
    }

    if (!user) {
      const isRead = /^GET \/recipe\/[\da-f-]{36}(\/comments)?$/.test(route)
      return this.guestsCanRead && isRead
        ? this.recipeRoute(request, pathname, data, null)
        : forbidden()
    }

    //---- signed in ----
    if (route === 'GET /api/v1/auth/me') return ok(this.accountView(user))
    if (route === 'PUT /account') {
      user.firstName = data.firstName as string
      user.surname = data.surname as string
      return ok(this.accountView(user))
    }
    if (route === 'PUT /account/profile-picture') {
      check(request.file, 'Profile picture file is required')
      user.picture = request.file!
      return ok(this.accountView(user))
    }
    if (route === 'GET /recipe/me/stats') {
      return ok(this.statsView(user, Number(searchParams.get('days') ?? 15)))
    }
    if (route === 'GET /recipe/me/recipes') return ok(this.myRecipesView(user, searchParams))
    if (route === 'POST /recipe') {
      const now = this.now()
      const recipe: FakeRecipe = {
        uuid: this.newUuid(),
        authorUuid: user.uuid,
        title: isText(data.title) ? data.title : 'Untitled Recipe',
        description: null,
        timeToCook: null,
        preparationTime: null,
        yield: null,
        isPublic: false,
        isDraft: true,
        createdAt: now,
        updatedAt: now,
        steps: [],
        ingredients: [],
        photos: [],
      }
      this.recipes.push(recipe)
      return created(recipe)
    }
    return this.recipeRoute(request, pathname, data, user)
  }

  //everything about one recipe: /recipe/{recipeUuid}/{section}/{item}
  private recipeRoute(
    { method, file: photo = '' }: FakeRequest,
    pathname: string,
    data: Json,
    viewer: FakeAccount | null,
  ): FakeResponse {
    const [, root, recipeUuid = '', section = '', item] = pathname.split('/')
    if (root !== 'recipe') return fail(404, 'Not found')
    check(/^[\da-f-]{36}$/.test(recipeUuid), "Failed to convert 'uuid'")
    const recipe =
      this.recipes.find((r) => r.uuid === recipeUuid) ?? reject(404, 'Recipe not found')
    const isRecipeAuthor = recipe.authorUuid === viewer?.uuid
    const requireVisible = () => {
      if ((recipe.isDraft || !recipe.isPublic) && !isRecipeAuthor) {
        reject(403, 'Recipe is not accessible')
      }
    }
    const requireRecipeAuthor = () => {
      if (!isRecipeAuthor) reject(403, 'Only the recipe author can change this recipe')
    }

    //---- what guests could read too ----
    if (method === 'GET' && !section) {
      requireVisible()
      return ok(recipe)
    }
    if (method === 'GET' && section === 'comments') {
      requireVisible()
      return ok(
        this.comments
          .filter((c) => c.recipeUuid === recipe.uuid && !c.parentCommentUuid)
          .reverse()
          .map((comment) => this.commentView(comment)),
      )
    }

    if (!viewer) return forbidden()
    const user = viewer
    const findComment = () =>
      this.comments.find((c) => c.uuid === item && c.recipeUuid === recipe.uuid) ??
      reject(404, 'Comment not found')
    const removeReaction = () => {
      if (item !== 'like' && item !== 'favourite') reject(404, 'Not found')
      const mine = this.reactionsTo(recipe, item as Reaction['type']).filter(
        (r) => r.userUuid === user.uuid,
      )
      this.reactions = this.reactions.filter((r) => !mine.includes(r))
    }

    switch (`${method} ${section}${item ? '/item' : ''}`) {
      case 'PUT ':
        requireRecipeAuthor()
        this.updateRecipe(recipe, data)
        return ok(recipe)

      case 'POST photos': {
        requireRecipeAuthor()
        check(/^(\/9j\/|iVBORw0KGgo)/.test(photo), 'Photo must be a JPEG or PNG image')
        if (recipe.photos.length >= MAX_PHOTOS) {
          return fail(409, `A recipe can have at most ${MAX_PHOTOS} photos`)
        }
        const added: Photo = {
          uuid: this.newUuid(),
          imageData: photo,
          orderId: Math.max(0, ...recipe.photos.map((p) => p.orderId)) + 1,
          createdAt: this.now(),
        }
        recipe.photos.push(added)
        return created(added)
      }
      case 'DELETE photos/item':
        requireRecipeAuthor()
        if (!recipe.photos.some((p) => p.uuid === item)) return fail(404, 'Photo not found')
        recipe.photos = recipe.photos.filter((p) => p.uuid !== item)
        return noContent()

      case 'POST comments':
        requireVisible()
        check(isText(data.value), 'Comment text is required')
        return created(this.commentView(this.addComment(recipe, user, data.value as string)))
      case 'PATCH comments/item': {
        const comment = findComment()
        if (comment.authorUuid !== user.uuid) {
          return fail(403, 'Only the comment author can edit its text')
        }
        comment.value = data.value as string
        comment.lastModified = this.now()
        return ok(this.commentView(comment))
      }
      case 'DELETE comments/item':
        if (findComment().authorUuid !== user.uuid && !isRecipeAuthor) {
          return fail(403, 'Only the comment author or recipe author can delete this comment')
        }
        this.comments = this.comments.filter((c) => c.uuid !== item && c.parentCommentUuid !== item)
        return noContent()

      case 'GET reactions':
        requireVisible()
        return ok(this.reactionsView(recipe, user))
      case 'PUT reactions/item':
        requireVisible()
        removeReaction()
        this.addReaction(recipe, user, item as Reaction['type'])
        return ok(this.reactionsView(recipe, user))
      case 'DELETE reactions/item':
        removeReaction()
        return noContent()
    }
    return fail(404, 'Not found')
  }
}
