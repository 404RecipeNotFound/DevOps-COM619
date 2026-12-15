<script setup lang="ts">
import { ref, computed } from 'vue'
import userAvatar from '@/components/icons/user-avatar.vue'
import bodyText from '@/components/text/body-text.vue'
import metaText from '@/components/text/meta-text.vue'
import actionButton from '@/components/buttons/action-button.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import commentForm from '@/components/forms/comments/comment-form.vue'
import { useAsyncAction } from '@/composables/use-comments'
import type { RecipeComment } from '@/services/comment-service'

//one comment. A top-level comment shows its replies in the replies slot, underneath it
const props = defineProps<{
  comment: RecipeComment
  //the comment's author can change the text
  canEdit?: boolean
  //the comment's author or the recipe's author can delete it
  canDelete?: boolean
  //the recipe's author can pin top-level comments
  canPin?: boolean
  //signed in users can reply to top-level comments
  canReply?: boolean
  //everyone but the comment's author, the recipe's author included, can report it
  canReport?: boolean
  //mailto link for reporting this comment, with its id in the subject
  reportHref?: string
  save: (body: string) => Promise<void>
  remove: () => Promise<void>
  pin?: () => Promise<void>
  reply?: (body: string) => Promise<void>
}>()

const editing = ref(false)
const replying = ref(false)
const confirmingDelete = ref(false)
//on success the parent drops this comment from the list, so there's nothing else to do here
const { error: deleteError, loading: deleting, run: confirmDelete } = useAsyncAction(props.remove)
const {
  error: pinError,
  loading: pinning,
  run: togglePin,
} = useAsyncAction(() => props.pin?.() ?? Promise.resolve())

const isReply = computed(() => !!props.comment.parentId)

//e.g. "19 Nov 2026"
const postedOn = computed(() =>
  new Date(props.comment.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
)

const saveEdit = async (body: string) => {
  await props.save(body)
  editing.value = false
}

const sendReply = async (body: string) => {
  await props.reply?.(body)
  replying.value = false
}
</script>

<template>
  <article class="flex flex-row gap-x-3" :class="isReply ? 'py-3' : 'py-4'">
    <!-- the avatar's usual background is the same colour as the page, so it needs its own to show up -->
    <userAvatar
      :src="comment.authorAvatarUrl"
      :name="comment.authorName"
      class="text-xs bg-(--tile-colour)!"
      :class="isReply ? 'size-7' : 'size-9'"
    />

    <div class="flex flex-col flex-1 min-w-0 gap-y-1.5">
      <div class="flex flex-row items-center gap-x-2 min-h-7">
        <div class="flex flex-row flex-wrap items-baseline gap-x-2 min-w-0">
          <span class="font-body text-xs font-semibold text-(--colour-text)">
            {{ comment.authorName }}
          </span>
          <metaText
            :meta-text="comment.updatedAt ? `${postedOn} · edited` : postedOn"
            class="text-[0.65rem] text-(--colour-text-muted)"
          />
          <span
            v-if="comment.isPinned"
            class="flex flex-row items-center gap-x-1 font-body text-[0.65rem] text-(--colour-accents)"
          >
            <i-lucide-pin class="size-3" aria-hidden="true" />
            Pinned
          </span>
        </div>

        <!-- hidden while editing, as the form has its own buttons -->
        <div v-if="!editing" class="flex flex-row items-center gap-x-1 ml-auto shrink-0">
          <template v-if="confirmingDelete">
            <span class="font-body text-xs text-(--colour-text) mr-1">
              {{ comment.replies.length ? 'Delete with its replies?' : 'Delete?' }}
            </span>
            <actionButton
              variant="danger"
              :label="deleting ? 'Deleting...' : 'Yes, delete'"
              :disabled="deleting"
              :action="confirmDelete"
            >
              <i-lucide-loader-circle v-if="deleting" class="size-4 animate-spin" />
              <i-lucide-check v-else class="size-4" />
            </actionButton>
            <actionButton
              variant="link"
              label="Keep it"
              :disabled="deleting"
              @click="confirmingDelete = false"
            >
              <i-lucide-x class="size-4" />
            </actionButton>
          </template>
          <template v-else>
            <actionButton
              v-if="canPin"
              variant="link"
              :label="comment.isPinned ? 'Unpin' : 'Pin'"
              :disabled="pinning"
              :action="togglePin"
            >
              <i-lucide-pin-off v-if="comment.isPinned" class="size-4" />
              <i-lucide-pin v-else class="size-4" />
            </actionButton>
            <actionButton v-if="canEdit" variant="link" label="Edit" @click="editing = true">
              <i-lucide-pencil class="size-4" />
            </actionButton>
            <actionButton
              v-if="canDelete"
              variant="danger"
              label="Delete"
              @click="confirmingDelete = true"
            >
              <i-lucide-trash-2 class="size-4" />
            </actionButton>
            <!-- everyone but the author gets a flag that emails the team, the subject names this comment -->
            <a
              v-if="canReport && reportHref"
              :href="reportHref"
              aria-label="Report comment"
              title="Report comment"
              class="flex items-center justify-center p-1.5 rounded-lg font-body text-xs text-(--colour-text-muted) hover:text-(--colour-accents) hover:bg-(--colour-background)"
            >
              <i-lucide-flag class="size-4" aria-hidden="true" />
            </a>
          </template>
        </div>
      </div>

      <commentForm
        v-if="editing"
        label="Edit your comment"
        submit-label="Save"
        :initial-body="comment.body"
        :action="saveEdit"
        cancellable
        @cancel="editing = false"
      >
        <template #submit-icon>
          <i-lucide-check class="size-4" />
        </template>
      </commentForm>

      <template v-else>
        <bodyText
          :body-text="comment.body"
          class="text-xs sm:text-sm text-(--text-recipe-body) whitespace-pre-line wrap-break-word"
        />
        <formError :error="deleteError || pinError" />
        <button
          v-if="canReply && !replying"
          type="button"
          class="flex flex-row items-center gap-x-1 w-fit font-body text-xs text-(--colour-accents) hover:underline hover:cursor-pointer"
          @click="replying = true"
        >
          <i-lucide-reply class="size-3.5" aria-hidden="true" />
          Reply
        </button>
      </template>

      <slot name="replies" />

      <commentForm
        v-if="replying"
        :label="`Reply to ${comment.authorName}`"
        submit-label="Reply"
        placeholder="Write a reply..."
        :action="sendReply"
        cancellable
        @cancel="replying = false"
      />
    </div>
  </article>
</template>
