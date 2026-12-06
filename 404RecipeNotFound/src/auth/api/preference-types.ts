//Preference categories, e.g. "diet" (values go in preference-values.ts)
//  GET    /recipe/preference-types            public              getPreferenceTypes()
//  POST   /recipe/preference-types            ROLE_ADMIN + CSRF   addPreferenceType(preferenceType)
//  PUT    /recipe/preference-types/{typeId}   ROLE_ADMIN + CSRF   updatePreferenceType(typeId, preferenceType)
//  DELETE /recipe/preference-types/{typeId}   ROLE_ADMIN + CSRF   deletePreferenceType(typeId)
//Accounts only get ROLE_USER for now, so the writes will be refused until admin roles exist.
import { request, type ApiRow } from './client'

export interface PreferenceTypeInput {
  //unique, up to 200 characters
  name: string
  //up to 10,000 characters
  description?: string
}

export interface ApiPreferenceType extends ApiRow {
  name: string
  description: string | null
}

export const getPreferenceTypes = (): Promise<ApiPreferenceType[]> =>
  request('GET', '/preference-types')

export const addPreferenceType = (
  preferenceType: PreferenceTypeInput,
): Promise<ApiPreferenceType> => request('POST', '/preference-types', preferenceType)

export const updatePreferenceType = (
  typeId: number,
  preferenceType: PreferenceTypeInput,
): Promise<ApiPreferenceType> => request('PUT', `/preference-types/${typeId}`, preferenceType)

//only while nothing uses it
export const deletePreferenceType = (typeId: number): Promise<void> =>
  request('DELETE', `/preference-types/${typeId}`)
