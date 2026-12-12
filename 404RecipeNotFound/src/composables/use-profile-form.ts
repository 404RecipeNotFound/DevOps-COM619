import { ref, computed, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'

//the backend stores PNG and turns JPEG into PNG. Anything else is refused
export const AVATAR_TYPES = ['image/jpeg', 'image/png']
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024

//All the state and logic behind the account page, so the component only has to worry about the template.
//Only the profile picture can be changed here: the name is shown as it is, because the backend has no endpoint
//for changing it yet.
export const useProfileForm = () => {
  const auth = useAuthStore()

  const avatarFile = ref<File | null>(null)
  const avatarPreview = ref('')
  const error = ref('')
  const success = ref('')
  const loading = ref(false)

  //show the newly picked picture first, then the saved one, otherwise the avatar falls back to initials
  const avatarSrc = computed(() => avatarPreview.value || auth.user?.avatarUrl || '')
  const displayName = computed(() => auth.user?.name || auth.user?.username || '?')
  //empty when they haven't given a name
  const fullName = computed(() => auth.user?.name ?? '')

  //e.g. "October 2024"
  const memberSince = computed(() =>
    auth.user?.createdAt
      ? new Date(auth.user.createdAt).toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric',
        })
      : '',
  )

  const hasChanges = computed(() => !!avatarFile.value)

  //object URLs hold onto memory until revoked, so clear the old one whenever it's replaced
  const clearPreview = () => {
    if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value)
    avatarPreview.value = ''
    avatarFile.value = null
  }
  onBeforeUnmount(clearPreview)

  const selectAvatar = (file: File | undefined) => {
    error.value = ''
    success.value = ''
    if (!file) return

    if (!AVATAR_TYPES.includes(file.type)) {
      error.value = 'Please choose a JPG or PNG image.'
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      error.value = 'Please choose an image smaller than 2MB.'
      return
    }

    clearPreview()
    avatarFile.value = file
    avatarPreview.value = URL.createObjectURL(file)
  }

  //throws away anything that hasn't been saved yet
  const reset = () => {
    clearPreview()
    error.value = ''
    success.value = ''
  }

  const submit = async () => {
    success.value = ''
    error.value = ''
    if (!avatarFile.value) return

    loading.value = true
    try {
      await auth.updateProfilePicture(avatarFile.value)
      clearPreview()
      success.value = 'Your profile picture has been updated.'
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  return {
    error,
    success,
    loading,
    avatarSrc,
    displayName,
    fullName,
    memberSince,
    hasChanges,
    selectAvatar,
    reset,
    submit,
  }
}
