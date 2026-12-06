<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import headingText from '@/components/text/heading-text.vue'
import bodyText from '@/components/text/body-text.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import commentForm from '@/components/forms/comments/comment-form.vue'
import commentItem from '@/components/comments/comment-item.vue'
import { useComments } from '@/composables/use-comments'
import { useAuthStore } from '@/stores/auth'

//drop this onto any recipe page, e.g. <comment-section :recipe-id="recipe.id" />
const props = defineProps<{
  recipeId: string
}>()

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const { comments, loading, error, load, addComment, editComment, removeComment, isOwnComment } =
  useComments(props.recipeId)

onMounted(load)

//anyone can read and write in the comment box, but posting while signed out sends them to sign in first
//the draft is kept for this tab, so it's back in the box when sign in brings them back here
const draftKey = `comments.draft.${props.recipeId}`
const draft = sessionStorage.getItem(draftKey) ?? ''
sessionStorage.removeItem(draftKey)

const postComment = async (body: string) => {
  if (auth.isLoggedIn) return addComment(body)

  sessionStorage.setItem(draftKey, body)
  await router.push({ name: 'guest.auth', query: { redirect: route.fullPath } })
}
</script>

<template>
  <!--the scroll margin keeps the heading clear of the sticky header when something links to #comments-->
  <section
    id="comments"
    class="flex flex-col gap-y-5 scroll-mt-24"
    aria-labelledby="comments-heading"
  >
    <headingText
      id="comments-heading"
      :heading-text="comments.length ? `Comments (${comments.length})` : 'Comments'"
      :heading-number="2"
      class="text-2xl text-(--colour-text)"
    />

    <commentForm
      label="Leave a comment"
      :initial-body="draft"
      :action="postComment"
      clear-on-submit
    />

    <p v-if="loading" role="status" class="font-body text-xs text-(--colour-text-muted)">
      Loading comments...
    </p>
    <formError v-else-if="error" :error="error" />
    <bodyText
      v-else-if="!comments.length"
      body-text="No comments yet. Be the first to share your thoughts."
      class="text-xs text-(--colour-text-muted)"
    />

    <ul v-if="comments.length" class="flex flex-col gap-y-3">
      <li v-for="comment in comments" :key="comment.id">
        <commentItem
          :comment="comment"
          :can-manage="isOwnComment(comment)"
          :save="(body: string) => editComment(comment.id, body)"
          :remove="() => removeComment(comment.id)"
        />
      </li>
    </ul>
  </section>
</template>
