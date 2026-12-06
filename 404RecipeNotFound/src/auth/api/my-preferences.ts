//The signed in user's preferences (pick from preference-types.ts and preference-values.ts)
//  GET    /recipe/me/preferences                  authenticated + profile          getMyPreferences()
//  POST   /recipe/me/preferences                  authenticated + profile + CSRF   addMyPreference(preferenceTypeId, preferenceValueId)
//  PUT    /recipe/me/preferences/{preferenceId}   authenticated + profile + CSRF   updateMyPreference(preferenceId, preferenceTypeId, preferenceValueId)
//  DELETE /recipe/me/preferences/{preferenceId}   authenticated + profile + CSRF   deleteMyPreference(preferenceId)
import { request, type ApiRow } from './client'

//what GET returns
export interface ApiMyPreference extends ApiRow {
  preference_type_id: number
  type_name: string
  preference_value_id: number
  value: string
}

//what POST and PUT return
export interface ApiMyPreferenceLink extends ApiRow {
  profile_id: number
  preference_type_id: number
  preference_value_id: number
}

export const getMyPreferences = (): Promise<ApiMyPreference[]> => request('GET', '/me/preferences')

//the value must belong to the type, and a profile gets one value per type (409 otherwise)
export const addMyPreference = (
  preferenceTypeId: number,
  preferenceValueId: number,
): Promise<ApiMyPreferenceLink> =>
  request('POST', '/me/preferences', { preferenceTypeId, preferenceValueId })

export const updateMyPreference = (
  preferenceId: number,
  preferenceTypeId: number,
  preferenceValueId: number,
): Promise<ApiMyPreferenceLink> =>
  request('PUT', `/me/preferences/${preferenceId}`, { preferenceTypeId, preferenceValueId })

export const deleteMyPreference = (preferenceId: number): Promise<void> =>
  request('DELETE', `/me/preferences/${preferenceId}`)
