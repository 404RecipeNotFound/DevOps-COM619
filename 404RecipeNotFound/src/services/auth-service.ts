// Legacy adapter: auth functionality is separated across dedicated files in src/auth
export type { AuthUser, AuthResponse, AuthCredentials, RegisterDetails } from '@/auth/types'
export { executeLogin as login } from '@/auth/login'
export { executeRegister as register } from '@/auth/register'
export { executeLogout as logout } from '@/auth/logout'
