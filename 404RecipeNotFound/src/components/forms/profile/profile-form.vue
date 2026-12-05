<script setup lang="ts">
import { ref } from 'vue'
import headingText from '@/components/text/heading-text.vue'
import userAvatar from '@/components/icons/user-avatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useProfileForm, AVATAR_TYPES, NAME_MAX_LENGTH } from '@/composables/use-profile-form'

const auth = useAuthStore()
const {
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
} = useProfileForm()

const fileInput = ref<HTMLInputElement | null>(null)

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  selectAvatar(input.files?.[0])
  //reset so picking the same file again still triggers a change
  input.value = ''
}
</script>

<template>
  <div class="flex flex-col w-full max-w-4xl">
    <heading-text heading-text="My profile" class="text-4xl text-(--colour-accents) mb-2" />
    <p class="font-body text-xs text-(--colour-text-muted) mb-6">
      A few details to make this space your own.
    </p>
    <p
      v-if="!hasProfile"
      class="rounded-lg border border-(--colour-header-border) px-4 py-3 mb-6 font-body text-xs text-(--colour-text)"
    >
      Add your name to finish setting up your profile. You'll need one to write recipes and
      comments.
    </p>

    <form class="flex flex-col gap-y-5" novalidate @submit.prevent="submit">
      <!-- profile picture, stacked on mobile and side by side on desktop -->
      <div class="flex flex-col items-start gap-3 md:flex-row md:items-center md:gap-5">
        <user-avatar
          :src="avatarSrc"
          :name="displayName"
          alt="Your profile picture"
          class="size-14 text-xl md:size-17 md:text-2xl"
        />
        <div class="flex flex-col gap-y-1">
          <span class="auth-label">Profile photo</span>
          <button
            type="button"
            class="flex flex-row items-center gap-x-1.5 font-body text-xs text-(--colour-accents) underline underline-offset-2 hover:cursor-pointer"
            @click="fileInput?.click()"
          >
            <i-lucide-camera class="size-3.5" />
            Change photo
          </button>
        </div>
        <input
          ref="fileInput"
          type="file"
          :accept="AVATAR_TYPES.join(',')"
          class="hidden"
          aria-label="Profile picture"
          @change="onFileChange"
        />
      </div>

      <hr class="md:hidden border-(--colour-header-border)" />

      <div class="flex flex-col gap-5 md:flex-row">
        <label class="flex flex-col gap-y-2 md:flex-1">
          <span class="auth-label">First name</span>
          <input
            v-model="firstName"
            type="text"
            autocomplete="given-name"
            placeholder="Your first name"
            :maxlength="NAME_MAX_LENGTH"
            class="auth-input md:py-3"
          />
        </label>
        <label class="flex flex-col gap-y-2 md:flex-1">
          <span class="auth-label">Surname</span>
          <input
            v-model="surname"
            type="text"
            autocomplete="family-name"
            placeholder="Your surname"
            :maxlength="NAME_MAX_LENGTH"
            class="auth-input md:py-3"
          />
        </label>
      </div>

      <dl class="flex flex-col gap-y-5">
        <div class="flex flex-col gap-y-2">
          <dt class="auth-label">Username</dt>
          <dd class="font-body text-xs text-(--colour-text)">{{ auth.user?.username }}</dd>
        </div>
        <div class="flex flex-col gap-y-2">
          <dt class="auth-label">Email address</dt>
          <dd class="font-body text-xs text-(--colour-text)">{{ auth.user?.email }}</dd>
        </div>
        <div v-if="memberSince" class="flex flex-col gap-y-2">
          <dt class="auth-label">Member since</dt>
          <dd class="font-body text-xs text-(--colour-text)">{{ memberSince }}</dd>
        </div>
      </dl>

      <p v-if="error" role="alert" class="font-body text-xs text-red-700 dark:text-red-400">
        {{ error }}
      </p>
      <output v-if="success" class="block font-body text-xs text-green-700 dark:text-green-400">
        {{ success }}
      </output>

      <!-- save sits on top on mobile, and to the right on desktop -->
      <div
        class="flex flex-col-reverse gap-3 pt-5 border-t border-(--colour-header-border) md:flex-row md:justify-end"
      >
        <button
          type="button"
          class="py-2.5 px-4 rounded-lg border border-(--colour-header-border) font-body text-xs text-(--colour-accents) hover:cursor-pointer"
          @click="reset"
        >
          Cancel
        </button>
        <button
          type="submit"
          :disabled="loading || !hasChanges"
          class="py-2.5 px-4 rounded-lg bg-(--colour-accents) text-(--accent-text-colour) font-body text-xs hover:cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {{ loading ? 'Please wait...' : hasProfile ? 'Save changes' : 'Create profile' }}
        </button>
      </div>
    </form>
  </div>
</template>
