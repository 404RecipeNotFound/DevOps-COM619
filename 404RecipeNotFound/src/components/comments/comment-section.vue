<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute, RouterLink } from 'vue-router'
import horizontalBorderDivider from '@/components/dividers/horizontal-border-divider.vue'
import headingText from '@/components/text/heading-text.vue'
import bodyText from '@/components/text/body-text.vue'
import formError from '@/components/forms/alerts/form-error.vue'
import commentForm from '@/components/forms/comments/comment-form.vue'
import commentItem from '@/components/comments/comment-item.vue'
import { useComments } from '@/composables/use-comments'
import { useAuthStore } from '@/stores/auth'
import { CONFIG, reportHref } from '@/config/app'

//drop this onto any recipe page, e.g. <comment-section :recipe-id="recipe.id" />
//recipeOwnerId lets the recipe's author pin comments and delete anyone's
const props = defineProps<{
  recipeId: string
  recipeOwnerId?: string
}>()

defineEmits<{
  (e: 'close'): void
}>()

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const {
  comments,
  visibleComments,
  total,
  hasMore,
  showMore,
  loading,
  error,
  load,
  addComment,
  addReply,
  editComment,
  togglePin,
  removeComment,
  canEdit,
  canReport,
  canDelete,
  canPin,
  canReply,
} = useComments(props.recipeId, () => props.recipeOwnerId ?? '')

onMounted(load)

//an empty element after the last comment. the next batch is added as it gets close to the screen, so the reader
//can keep scrolling without ever reaching a gap
const listEnd = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | undefined

//also runs after each batch, as a new observer reports straight away if the end is still close by
watch(
  [listEnd, () => visibleComments.value.length],
  () => {
    observer?.disconnect()
    if (!listEnd.value) return
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) showMore()
      },
      { rootMargin: '0px 0px 600px 0px' },
    )
    observer.observe(listEnd.value)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => observer?.disconnect())

//where rule-breaking comments get reported; the subject carries the recipe so the team can find the comment
const reportEmail = CONFIG.contactEmail
const reportCommentHref = reportHref(`Report a comment (recipe ${props.recipeId})`)
//the flag on each comment also names the comment, as its id isn't shown anywhere on the page
const reportThisCommentHref = (commentId: string) =>
  reportHref(`Report a comment (comment ${commentId}, recipe ${props.recipeId})`)

//anyone can read and write in the comment box, but posting while signed out sends them to sign in first
//the draft is kept for this tab, so it's back in the box when sign in brings them back here
const draftKey = `comments.draft.${props.recipeId}`
const draft = sessionStorage.getItem(draftKey) ?? ''
sessionStorage.removeItem(draftKey)

const postComment = async (body: string) => {
  if (auth.isLoggedIn) return addComment(body)

  sessionStorage.setItem(draftKey, body)
  //#comments opens the comments again when they come back
  const { path, query } = route
  const redirect = router.resolve({ path, query, hash: '#comments' }).fullPath
  await router.push({ name: 'guest.auth', query: { redirect } })
}
</script>

<template>
  <!--laid out like the recipe's own sections (recipe-section-details-container), so it reads as the next part of
  the article. the scroll margin keeps the top clear of the sticky header, and the height while loading leaves
  enough page to scroll it up there. tabindex lets the page move focus here when it's opened-->
  <section
    id="comments"
    tabindex="-1"
    class="flex flex-col scroll-mt-24 outline-none"
    :class="loading && 'min-h-screen'"
    aria-labelledby="comments-heading"
  >
    <horizontalBorderDivider />
    <div class="flex flex-col w-full gap-y-4 py-6 md:flex-row md:gap-x-5 md:py-8">
      <!--follows the reader down the list on desktop, so hide is always to hand-->
      <div
        class="flex flex-col w-full gap-y-2 md:sticky md:top-28 md:self-start md:w-64 md:shrink-0 md:gap-y-3"
      >
        <headingText
          id="comments-heading"
          :heading-text="total ? `Comments (${total})` : 'Comments'"
          :heading-number="2"
          class="text-(--colour-accents) text-2xl md:text-3xl"
        />
        <p class="font-body text-(--colour-text-muted) text-sm">
          Share a tip, or how yours turned out.
        </p>
        <button
          type="button"
          aria-controls="comments"
          aria-expanded="true"
          class="flex flex-row items-center gap-x-1.5 w-fit font-body text-xs text-(--colour-accents) hover:underline hover:cursor-pointer"
          @click="$emit('close')"
        >
          <i-lucide-chevron-up class="size-4" aria-hidden="true" />
          Hide comments
        </button>
      </div>

      <div class="flex flex-col w-full min-w-0 gap-y-5">
        <!-- Terms of Use banner: summarises s.3 (acceptable use) and s.4 (your content) -->
        <aside
          role="note"
          aria-label="Commenting rules"
          class="flex flex-col gap-y-1 rounded-md border border-(--colour-text-muted) px-4 py-3"
        >
          <p class="font-body text-xs text-(--colour-text-muted)">
            This comment section is subject to our
            <RouterLink :to="{ name: 'guest.terms-of-use' }" class="underline"
              >Terms of Use</RouterLink
            >. Breaking them may result in your comments being removed and your account being
            suspended or terminated without notice.
          </p>
          <p class="font-body text-xs text-(--colour-text-muted)">
            Please don't share personal details.
          </p>
          <p class="font-body text-xs text-(--colour-text-muted)">
            See a comment that breaks the rules? Use the flag on the comment, or report it to
            <a :href="reportCommentHref" class="underline">{{ reportEmail }}</a
            >.
          </p>
        </aside>

        <commentForm
          label="Leave a comment"
          :initial-body="draft"
          :action="postComment"
          clear-on-submit
        />

        <output v-if="loading" class="block font-body text-xs text-(--colour-text-muted)">
          Loading comments...
        </output>
        <formError v-else-if="error" :error="error" />
        <bodyText
          v-else-if="!comments.length"
          body-text="No comments yet. Be the first to share your thoughts."
          class="text-xs text-(--colour-text-muted)"
        />

        <ul
          v-if="comments.length"
          class="flex flex-col divide-y divide-(--colour-header-border) border-t border-(--colour-header-border)"
        >
          <li v-for="comment in visibleComments" :key="comment.id">
            <commentItem
              :comment="comment"
              :can-edit="canEdit(comment)"
              :can-report="canReport(comment)"
              :can-delete="canDelete(comment)"
              :can-pin="canPin(comment)"
              :can-reply="canReply(comment)"
              :report-href="reportThisCommentHref(comment.id)"
              :save="(body: string) => editComment(comment.id, body)"
              :remove="() => removeComment(comment.id)"
              :pin="() => togglePin(comment)"
              :reply="(body: string) => addReply(comment.id, body)"
            >
              <template v-if="comment.replies.length" #replies>
                <ul
                  :aria-label="`Replies to ${comment.authorName}`"
                  class="flex flex-col divide-y divide-(--colour-header-border) border-l-2 border-(--colour-header-border) pl-3"
                >
                  <li v-for="reply in comment.replies" :key="reply.id">
                    <commentItem
                      :comment="reply"
                      :can-edit="canEdit(reply)"
                      :can-report="canReport(reply)"
                      :can-delete="canDelete(reply)"
                      :report-href="reportThisCommentHref(reply.id)"
                      :save="(body: string) => editComment(reply.id, body)"
                      :remove="() => removeComment(reply.id)"
                    />
                  </li>
                </ul>
              </template>
            </commentItem>
          </li>
        </ul>
        <div v-if="hasMore" ref="listEnd" class="h-px" aria-hidden="true" />
      </div>
    </div>
  </section>
</template>
