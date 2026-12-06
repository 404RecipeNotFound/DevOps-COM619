//Values within a preference category, e.g. "vegetarian" in "diet"
//  GET    /recipe/preference-types/{typeId}/values             public              getPreferenceValues(typeId)
//  POST   /recipe/preference-types/{typeId}/values             ROLE_ADMIN + CSRF   addPreferenceValue(typeId, value)
//  PUT    /recipe/preference-types/{typeId}/values/{valueId}   ROLE_ADMIN + CSRF   updatePreferenceValue(typeId, valueId, value)
//  DELETE /recipe/preference-types/{typeId}/values/{valueId}   ROLE_ADMIN + CSRF   deletePreferenceValue(typeId, valueId)
//Accounts only get ROLE_USER for now, so the writes will be refused until admin roles exist.
import { request, type ApiRow } from './client'

export interface ApiPreferenceValue extends ApiRow {
  type_id: number
  value: string
}

export const getPreferenceValues = (typeId: number): Promise<ApiPreferenceValue[]> =>
  request('GET', `/preference-types/${typeId}/values`)

//value is up to 200 characters
export const addPreferenceValue = (typeId: number, value: string): Promise<ApiPreferenceValue> =>
  request('POST', `/preference-types/${typeId}/values`, { value })

export const updatePreferenceValue = (
  typeId: number,
  valueId: number,
  value: string,
): Promise<ApiPreferenceValue> =>
  request('PUT', `/preference-types/${typeId}/values/${valueId}`, { value })

//only while nothing uses it
export const deletePreferenceValue = (typeId: number, valueId: number): Promise<void> =>
  request('DELETE', `/preference-types/${typeId}/values/${valueId}`)
