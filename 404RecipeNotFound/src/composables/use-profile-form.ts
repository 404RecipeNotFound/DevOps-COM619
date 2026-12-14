import { ref, computed, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { NAME_MAX_LENGTH } from '@/services/user-service'

//the backend stores PNG and turns JPEG into PNG. Anything else is refused
export const AVATAR_TYPES = ['image/jpeg', 'image/png']
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024
export { NAME_MAX_LENGTH }

//returns an error message if the names can't be saved, otherwise an empty string.
//the backend needs both names together, and refuses emoji
export const validateName = (firstName: string, surname: string) => {
  if (!firstName.trim() || !surname.trim()) return 'Please enter both your first name and surname.'
  if (firstName.trim().length > NAME_MAX_LENGTH || surname.trim().length > NAME_MAX_LENGTH)
    return `Names must be ${NAME_MAX_LENGTH} characters or fewer.`
  if (/\p{Extended_Pictographic}/u.test(firstName + surname)) return 'Names cannot contain emoji.'
  return ''
}

//All the state and logic behind the account page, so the component only has to worry about the template.
//The name is saved through PUT /api/v1/account/profile and the picture through /api/v1/user/me/profile-picture.
export const useProfileForm = () => {
  const auth = useAuthStore()

  const avatarFile = ref<File | null>(null)
  const avatarPreview = ref('')
  const firstName = ref(auth.user?.firstName ?? '')
  const surname = ref(auth.user?.surname ?? '')
  const error = ref('')
  const success = ref('')
  const loading = ref(false)

  const nameChanged = computed(
    () =>
      firstName.value.trim() !== (auth.user?.firstName ?? '') ||
      surname.value.trim() !== (auth.user?.surname ?? ''),
  )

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
    firstName.value = auth.user?.firstName ?? ''
    surname.value = auth.user?.surname ?? ''
    error.value = ''
    success.value = ''
  }

  const submit = async () => {
    success.value = ''
    error.value = ''
    if (!hasChanges.value) return
    const savingName = nameChanged.value
    if (savingName) {
      error.value = validateName(firstName.value, surname.value)
      if (error.value) return
    }

    loading.value = true
    try {
      const saved: string[] = []
      if (savingName) {
        await auth.updateName(firstName.value.trim(), surname.value.trim())
        firstName.value = auth.user?.firstName ?? ''
        surname.value = auth.user?.surname ?? ''
        saved.push('name')
      }
      if (avatarFile.value) {
        await auth.updateProfilePicture(avatarFile.value)
        clearPreview()
        saved.push('profile picture')
      }
      success.value = `Your ${saved.join(' and ')} ${saved.length > 1 ? 'have' : 'has'} been updated.`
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
