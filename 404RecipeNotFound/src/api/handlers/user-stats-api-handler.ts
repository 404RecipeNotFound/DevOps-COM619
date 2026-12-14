//  GET /api/v1/recipe/me/stats?days=15&timeZone=Europe/London   JWT   getStats(days, timeZone)
//UserStatsController. Counts only the user's published, public recipes. days is 1 to 365 (400 otherwise), and
//timeZone decides which day each like falls on.
import { AuthenticatedApiHandler } from '../core/api-handler'
import type { TokenStore } from '../core/token-store'
import type { UserStatsDto } from '../types/stats'

export class UserStatsApiHandler extends AuthenticatedApiHandler {
  constructor(tokens?: TokenStore) {
    super('/recipe/me/stats', tokens)
  }

  getStats(days: number, timeZone?: string): Promise<UserStatsDto> {
    return this.get<UserStatsDto>('', { query: { days, timeZone } })
  }
}
