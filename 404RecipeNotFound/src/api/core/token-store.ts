//Where the JWT from POST /api/v1/auth/login is kept between requests.
//It goes in sessionStorage: it survives a page reload but is gone when the tab closes, and nothing is put in
//localStorage or a cookie. The expiry the backend sends (expiresIn) is stored with it, so an expired token is
//dropped here instead of being sent and rejected.

export interface TokenStore {
  //the token, or null when there isn't one or it has expired
  get(): string | null
  //expiresInMs is the backend's expiresIn, in milliseconds
  set(token: string, expiresInMs: number): void
  clear(): void
}

const STORAGE_KEY = 'recipe.auth.token'

interface StoredToken {
  token: string
  //epoch milliseconds
  expiresAt: number
}

export class SessionTokenStore implements TokenStore {
  //sessionStorage can throw (private mode, storage disabled), so the token is also kept in memory
  private memory: StoredToken | null = null

  constructor(
    private readonly storage: Storage | null = typeof sessionStorage === 'undefined'
      ? null
      : sessionStorage,
    private readonly now: () => number = Date.now,
  ) {}

  get(): string | null {
    const stored = this.memory ?? this.read()
    if (!stored) return null
    if (stored.expiresAt <= this.now()) {
      this.clear()
      return null
    }
    this.memory = stored
    return stored.token
  }

  set(token: string, expiresInMs: number): void {
    this.memory = { token, expiresAt: this.now() + expiresInMs }
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.memory))
    } catch {
      //kept in memory only, so the user is signed out on reload
    }
  }

  clear(): void {
    this.memory = null
    try {
      this.storage?.removeItem(STORAGE_KEY)
    } catch {
      //nothing stored to remove
    }
  }

  private read(): StoredToken | null {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as Partial<StoredToken>
      return typeof parsed.token === 'string' && typeof parsed.expiresAt === 'number'
        ? { token: parsed.token, expiresAt: parsed.expiresAt }
        : null
    } catch {
      return null
    }
  }
}

//the store every handler shares
export const tokenStore: TokenStore = new SessionTokenStore()
