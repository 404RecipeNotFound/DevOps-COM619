import { ref, computed, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
//kept small so the mock can store the picture in localStorage, raise this once the API is storing them
export const AVATAR_MAX_BYTES = 1024 * 1024

//all the state and logic behind the profile form, so the component only has to worry about the template
export const useProfileForm = () => {
  const auth = useAuthStore()

  const name = ref(auth.user?.name ?? '')
  const avatarFile = ref<File | null>(null)
  const avatarPreview = ref('')
  const error = ref('')
  const success = ref('')
  const loading = ref(false)

  //show the newly picked picture first, then the saved one, otherwise the avatar falls back to initials
  const avatarSrc = computed(() => avatarPreview.value || auth.user?.avatarUrl || '')
  const displayName = computed(() => auth.user?.name || auth.user?.email || '?')

  //e.g. "October 2024", or empty if the API didn't send a date
  const memberSince = computed(() =>
    auth.user?.createdAt
      ? new Date(auth.user.createdAt).toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric',
        })
      : '',
  )

  const nameChanged = computed(() => name.value.trim() !== (auth.user?.name ?? ''))
  const hasChanges = computed(() => !!avatarFile.value || nameChanged.value)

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
      error.value = 'Please choose a JPG, PNG or WebP image.'
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      error.value = 'Please choose an image smaller than 1MB.'
      return
    }

    clearPreview()
    avatarFile.value = file
    avatarPreview.value = URL.createObjectURL(file)
  }

  //throws away anything that hasn't been saved yet
  const reset = () => {
    clearPreview()
    name.value = auth.user?.name ?? ''
    error.value = ''
    success.value = ''
  }

  //returns an error message if the form is invalid, otherwise an empty string
  //the name is only checked when it's being changed, so a user without one can still just update their picture
  const validate = () => {
    if (!nameChanged.value) return ''
    if (!name.value.trim()) return 'Please enter your name.'
    if (name.value.trim().length > 50) return 'Your name must be 50 characters or fewer.'
    return ''
  }

  const submit = async () => {
    success.value = ''
    error.value = validate()
    if (error.value) return

    loading.value = true
    try {
      await auth.updateProfile({
        ...(nameChanged.value && { name: name.value.trim() }),
        ...(avatarFile.value && { avatar: avatarFile.value }),
      })
      clearPreview()
      name.value = auth.user?.name ?? ''
      success.value = 'Your profile has been updated.'
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  return {
    name,
    error,
    success,
    loading,
    avatarSrc,
    displayName,
    memberSince,
    hasChanges,
    selectAvatar,
    reset,
    submit,
  }
}
