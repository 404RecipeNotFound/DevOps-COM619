//  GET /api/v1/guest/tiles   public   getTiles(page, size)   public, published recipes, newest first
//GuestController. Public, so the JWT is never sent: an expired one would get a 403 even here.
import { ApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { PageDto } from '../types/page'
import type { RecipeTileDto } from '../types/recipe'

export class GuestApiHandler extends ApiHandler {
  constructor(tokens?: TokenStore) {
    super('/guest', tokens)
  }

  getTiles(page = 0, size = 100): Promise<PageDto<RecipeTileDto>> {
    return this.get<PageDto<RecipeTileDto>>('/tiles', { query: { page, size } })
  }
}
