import { computed, onMounted, ref } from 'vue'
import { ApiError, policyApi, type PolicyName } from '@/api'
import type { RenderedMarkdown } from '@/utils/markdown/render-markdown'

//Loads a policy document from GET /api/v1/policies/{name} and renders its Markdown.
//The document's leading # heading becomes the page title, so it isn't shown twice.
export const usePolicy = (name: PolicyName, fallbackTitle: string) => {
  const document = ref<RenderedMarkdown | null>(null)
  const loading = ref(true)
  const error = ref('')

  const title = computed(() => document.value?.title || fallbackTitle)
  //HTML from markdown-it, safe for v-html (see utils/markdown/render-markdown.ts)
  const html = computed(() => document.value?.html ?? '')

  const load = async () => {
    loading.value = true
    error.value = ''
    try {
      //markdown-it is loaded only when a policy page opens, so it stays out of the main bundle
      const [policy, { renderMarkdown }] = await Promise.all([
        policyApi.getPolicy(name),
        import('@/utils/markdown/render-markdown'),
      ])
      document.value = renderMarkdown(policy.content)
    } catch (e) {
      document.value = null
      error.value =
        e instanceof ApiError && e.status === 404
          ? `The ${fallbackTitle} hasn't been published yet. Please check back soon.`
          : `The ${fallbackTitle} couldn't be loaded. Please try again.`
    } finally {
      loading.value = false
    }
  }

  onMounted(load)

  return { title, html, loading, error, reload: load }
}
