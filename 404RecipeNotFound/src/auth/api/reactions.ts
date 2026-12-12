//Reaction types (the catalogue, react to a recipe with recipe-reactions.ts)
//  GET    /recipe/reactions                public              getReactions()
//  POST   /recipe/reactions                ROLE_ADMIN + CSRF   addReaction(reaction)
//  PUT    /recipe/reactions/{reactionUuid}   ROLE_ADMIN + CSRF   updateReaction(reactionUuid, reaction)
//  DELETE /recipe/reactions/{reactionUuid}   ROLE_ADMIN + CSRF   deleteReaction(reactionUuid)
//Accounts only get ROLE_USER for now, so the writes will be refused until admin roles exist.
import { request, type ApiRow } from './client'

export interface ReactionInput {
  //up to 100 characters
  name: string
  //up to 10,000 characters
  description?: string
  //defaults to 1, can't be negative
  weighting?: number
}

export interface ApiReaction extends ApiRow {
  name: string
  description: string | null
  weighting: number
}

export const getReactions = (): Promise<ApiReaction[]> => request('GET', '/reactions')

export const addReaction = (reaction: ReactionInput): Promise<ApiReaction> =>
  request('POST', '/reactions', reaction)

export const updateReaction = (
  reactionUuid: string,
  reaction: ReactionInput,
): Promise<ApiReaction> => request('PUT', `/reactions/${reactionUuid}`, reaction)

//only while no recipe uses it
export const deleteReaction = (reactionUuid: string): Promise<void> =>
  request('DELETE', `/reactions/${reactionUuid}`)
