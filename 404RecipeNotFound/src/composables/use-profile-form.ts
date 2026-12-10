import { ref, computed, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
//the backend takes profile pictures up to 2MB
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
export const NAME_MAX_LENGTH = 100

//all the state and logic behind the profile form, so the component only has to worry about the template
export const useProfileForm = () => {
  const auth = useAuthStore()

  const firstName = ref(auth.user?.firstName ?? '')
  const surname = ref(auth.user?.surname ?? '')
  const avatarFile = ref<File | null>(null)
  const avatarPreview = ref('')
  const error = ref('')
  const success = ref('')
  const loading = ref(false)

  //signup only makes the account, recipes and comments need a profile too
  const hasProfile = computed(() => auth.user?.profileId != null)

  //show the newly picked picture first, then the saved one, otherwise the avatar falls back to initials
  const avatarSrc = computed(() => avatarPreview.value || auth.user?.avatarUrl || '')
  const displayName = computed(() => auth.user?.name || auth.user?.username || '?')

  //e.g. "October 2024", or empty before they've made a profile
  const memberSince = computed(() =>
    auth.user?.createdAt
      ? new Date(auth.user.createdAt).toLocaleDateString('en-GB', {
          month: 'long',
          year: 'numeric',
        })
      : '',
  )

  const nameChanged = computed(
    () =>
      firstName.value.trim() !== (auth.user?.firstName ?? '') ||
      surname.value.trim() !== (auth.user?.surname ?? ''),
  )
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
    firstName.value = auth.user?.firstName ?? ''
    surname.value = auth.user?.surname ?? ''
    error.value = ''
    success.value = ''
  }

  //returns an error message if the form is invalid, otherwise an empty string.
  //the backend needs both names on every save, even when only the picture is changing
  const validate = () => {
    if (!firstName.value.trim()) return 'Please enter your first name.'
    if (!surname.value.trim()) return 'Please enter your surname.'
    if (
      firstName.value.trim().length > NAME_MAX_LENGTH ||
      surname.value.trim().length > NAME_MAX_LENGTH
    ) {
      return `Names must be ${NAME_MAX_LENGTH} characters or fewer.`
    }
    return ''
  }

  const submit = async () => {
    success.value = ''
    error.value = validate()
    if (error.value) return

    const created = !hasProfile.value
    loading.value = true
    try {
      await auth.updateProfile({
        firstName: firstName.value.trim(),
        surname: surname.value.trim(),
        ...(avatarFile.value && { avatar: avatarFile.value }),
      })
      clearPreview()
      firstName.value = auth.user?.firstName ?? ''
      surname.value = auth.user?.surname ?? ''
      success.value = created ? 'Your profile has been created.' : 'Your profile has been updated.'
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      loading.value = false
    }
  }

  return {
    firstName,
    surname,
    error,
    success,
    loading,
    hasProfile,
    avatarSrc,
    displayName,
    memberSince,
    hasChanges,
    selectAvatar,
    reset,
    submit,
  }
}
