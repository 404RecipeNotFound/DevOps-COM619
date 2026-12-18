<script setup lang="ts">
import { ref } from 'vue'
import confirmModal from '@/components/modals/confirm-modal.vue'
import { deleteAccount } from '@/services/user-service'
import { useLogout } from '@/composables/use-logout'

//the bottom of the profile page: a button that asks before deleting the account for good.
//once the backend has deleted it, the user is signed out, which sends them back to the home page as a guest
const { logout } = useLogout()

const open = ref(false)
const deleting = ref(false)
const error = ref('')

const show = () => {
  error.value = ''
  open.value = true
}

const confirm = async () => {
  deleting.value = true
  error.value = ''
  try {
    await deleteAccount()
    open.value = false
    await logout()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <section
    aria-labelledby="delete-account-heading"
    class="flex flex-col gap-3 mt-8 pt-5 border-t border-(--colour-header-border) md:flex-row md:items-center md:justify-between"
  >
    <div class="flex flex-col gap-y-1">
      <h2 id="delete-account-heading" class="font-heading text-lg text-(--colour-accents)">
        Delete account
      </h2>
      <p class="font-body text-xs text-(--colour-text-muted)">
        Removes your account and everything you've shared. This can't be undone.
      </p>
    </div>
    <button
      type="button"
      class="py-2.5 px-4 rounded-lg border border-red-700 font-body text-xs text-red-700 whitespace-nowrap hover:cursor-pointer hover:bg-red-700 hover:text-white dark:border-red-400 dark:text-red-400"
      @click="show"
    >
      Delete account
    </button>

    <confirm-modal
      :open="open"
      title="Delete your account?"
      confirm-label="Delete my account"
      busy-label="Deleting..."
      cancel-label="Keep my account"
      variant="danger"
      :busy="deleting"
      :error="error"
      @confirm="confirm"
      @cancel="open = false"
    >
      <p>
        Your account will be deleted for good, along with your recipes, photos, comments, likes and
        favourites.
      </p>
      <p class="mt-1.5 text-xs text-(--colour-text-muted)">
        This is permanent and can't be undone.
      </p>
    </confirm-modal>
  </section>
</template>
