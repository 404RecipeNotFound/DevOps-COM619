import { useRouter, useRoute } from 'vue-router'
import { executeLogout } from '@/auth'

export const useLogout = () => {
  const router = useRouter()
  const route = useRoute()

  const logout = async () => {
    await executeLogout(router, route)
  }

  return { logout }
}
