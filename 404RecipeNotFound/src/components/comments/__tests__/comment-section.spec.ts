import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import CommentSection from '@/components/comments/comment-section.vue'
import { setSession, clearSession } from '@/auth'
import { testUser } from '@/testing/use-fake-backend'
import { userUuid } from '@/testing/fake-backend'

const RECIPE = '00000000-0000-4000-8000-000000000001'
import * as commentService from '@/services/comment-service'
import type { RecipeComment } from '@/services/comment-service'

//the service is replaced so these tests don't wait on the mock's fake network delay
vi.mock('@/services/comment-service')

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'guest.home', component: { template: '<div>Home</div>' } },
    { path: '/auth', name: 'guest.auth', component: { template: '<div>Auth</div>' } },
    { path: '/recipes/:recipeId', name: 'guest.recipe', component: { template: '<div />' } },
    //the commenting rules link here
    {
      path: '/policies/terms-of-use',
      name: 'guest.terms-of-use',
      component: { template: '<div />' },
    },
  ],
})

const comment = (overrides: Partial<RecipeComment> = {}): RecipeComment => ({
  id: 'c1',
  recipeId: RECIPE,
  //the uuid of testUser()
  authorId: userUuid('chef'),
  authorName: 'Chef John',
  body: 'Lovely bake',
  createdAt: '2026-11-19T10:00:00Z',
  ...overrides,
})

const mountSection = async () => {
  const wrapper = mount(CommentSection, {
    props: { recipeId: RECIPE },
    global: { plugins: [router] },
  })
  await flushPromises()
  return wrapper
}

//the comment buttons are icons, so find them by their aria-label
const buttonByText = (wrapper: Awaited<ReturnType<typeof mountSection>>, text: string) =>
  wrapper.find(`button[aria-label="${text}"]`)

describe('CommentSection component', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    clearSession()
    sessionStorage.clear()
    vi.resetAllMocks()
    vi.mocked(commentService.getComments).mockResolvedValue([])
    await router.push(`/recipes/${RECIPE}`)
  })

  it('links to the Terms of Use and lets readers report a comment by email', async () => {
    const wrapper = await mountSection()
    const rules = wrapper.find('[aria-label="Commenting rules"]')

    expect(rules.find('a[href="/policies/terms-of-use"]').text()).toBe('Terms of Use')
    const report = rules.find('a[href^="mailto:"]')
    expect(report.text()).toBe('404.recipe.not.found@spudsstuff.uk')
    expect(report.attributes('href')).toBe(
      `mailto:404.recipe.not.found@spudsstuff.uk?subject=${encodeURIComponent(`Report a comment (recipe ${RECIPE})`)}`,
    )
  })

  it("puts a flag on someone else's comment that reports it with the comment's id", async () => {
    const id = '00000000-0000-4000-8000-0000000000c1'
    vi.mocked(commentService.getComments).mockResolvedValue([comment({ id })])
    const wrapper = await mountSection()

    expect(wrapper.find('a[aria-label="Report comment"]').attributes('href')).toBe(
      `mailto:404.recipe.not.found@spudsstuff.uk?subject=${encodeURIComponent(`Report a comment (comment ${id}, recipe ${RECIPE})`)}`,
    )
  })

  it('has no report flag on your own comment', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.getComments).mockResolvedValue([comment()])
    const wrapper = await mountSection()

    expect(buttonByText(wrapper, 'Edit').exists()).toBe(true)
    expect(wrapper.find('a[aria-label="Report comment"]').exists()).toBe(false)
  })

  it('shows guests the comments and an empty state', async () => {
    const wrapper = await mountSection()

    expect(commentService.getComments).toHaveBeenCalledWith(RECIPE, null)
    expect(wrapper.text()).toContain('No comments yet.')
    expect(wrapper.find('textarea').exists()).toBe(true)
  })

  it('sends guests to sign in when they post, and keeps their comment for when they come back', async () => {
    const wrapper = await mountSection()

    await wrapper.find('textarea').setValue('Can I freeze this?')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(commentService.createComment).not.toHaveBeenCalled()
    expect(router.currentRoute.value.name).toBe('guest.auth')
    expect(router.currentRoute.value.query.redirect).toBe(`/recipes/${RECIPE}#comments`)

    await router.push(`/recipes/${RECIPE}`)
    const returned = await mountSection()
    expect(returned.find('textarea').element.value).toBe('Can I freeze this?')
    //only restored once, so it doesn't keep coming back
    expect(sessionStorage.getItem('comments.draft.1')).toBeNull()
  })

  it('lets a signed in user post a comment', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.createComment).mockResolvedValue(comment({ body: 'So good' }))
    const wrapper = await mountSection()

    await wrapper.find('textarea').setValue('  So good  ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(commentService.createComment).toHaveBeenCalledWith(
      RECIPE,
      'So good',
      expect.objectContaining({ id: userUuid('chef') }),
    )
    expect(wrapper.text()).toContain('Comments (1)')
    expect(wrapper.find('article').text()).toContain('So good')
    expect(wrapper.find('textarea').element.value).toBe('')
  })

  it('shows an error instead of posting an empty comment', async () => {
    setSession(testUser({ name: 'Chef John' }))
    const wrapper = await mountSection()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('Please write a comment first.')
    expect(commentService.createComment).not.toHaveBeenCalled()
  })

  it('only shows edit and delete on the signed in user’s own comments', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.getComments).mockResolvedValue([
      comment(),
      comment({ id: 'c2', authorId: 'someone-else', authorName: 'Someone Else' }),
    ])
    const wrapper = await mountSection()

    const [own, other] = wrapper.findAll('article')
    expect(own!.find('button[aria-label="Edit"]').exists()).toBe(true)
    expect(own!.find('button[aria-label="Delete"]').exists()).toBe(true)
    expect(other!.find('button').exists()).toBe(false)
  })

  it('edits a comment using the same comment form', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.getComments).mockResolvedValue([comment()])
    vi.mocked(commentService.updateComment).mockResolvedValue(
      comment({ body: 'Even better the next day', updatedAt: '2026-11-20T10:00:00Z' }),
    )
    const wrapper = await mountSection()

    await buttonByText(wrapper, 'Edit').trigger('click')
    const editBox = wrapper.find('article textarea')
    expect((editBox.element as HTMLTextAreaElement).value).toBe('Lovely bake')

    await editBox.setValue('Even better the next day')
    await wrapper.find('article form').trigger('submit')
    await flushPromises()

    expect(commentService.updateComment).toHaveBeenCalledWith(
      RECIPE,
      'c1',
      'Even better the next day',
      expect.objectContaining({ id: userUuid('chef') }),
    )
    expect(wrapper.find('article textarea').exists()).toBe(false)
    expect(wrapper.find('article').text()).toContain('Even better the next day')
    expect(wrapper.find('article').text()).toContain('edited')
  })

  it('cancelling an edit keeps the original comment', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.getComments).mockResolvedValue([comment()])
    const wrapper = await mountSection()

    await buttonByText(wrapper, 'Edit').trigger('click')
    await wrapper.find('article textarea').setValue('Changed my mind')
    await buttonByText(wrapper, 'Cancel').trigger('click')

    expect(commentService.updateComment).not.toHaveBeenCalled()
    expect(wrapper.find('article').text()).toContain('Lovely bake')
  })

  it('asks before deleting a comment', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.getComments).mockResolvedValue([comment()])
    vi.mocked(commentService.deleteComment).mockResolvedValue()
    const wrapper = await mountSection()

    await buttonByText(wrapper, 'Delete').trigger('click')
    expect(wrapper.text()).toContain('Delete?')

    await buttonByText(wrapper, 'Keep it').trigger('click')
    expect(commentService.deleteComment).not.toHaveBeenCalled()

    await buttonByText(wrapper, 'Delete').trigger('click')
    await buttonByText(wrapper, 'Yes, delete').trigger('click')
    await flushPromises()

    expect(commentService.deleteComment).toHaveBeenCalledWith(RECIPE, 'c1')
    expect(wrapper.find('article').exists()).toBe(false)
    expect(wrapper.text()).toContain('No comments yet.')
  })

  describe('with more than one batch of comments', () => {
    //jsdom doesn't have IntersectionObserver, so this stands in for the end of the list coming into view
    let reachEnd: () => void

    beforeEach(() => {
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
            reachEnd = () => callback([{ isIntersecting: true }])
          }
          observe() {}
          disconnect() {}
        },
      )
    })

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('shows 50 at a time as the reader gets to the end', async () => {
      vi.mocked(commentService.getComments).mockResolvedValue(
        Array.from({ length: 120 }, (_, i) => comment({ id: `c${i}` })),
      )
      const wrapper = await mountSection()
      expect(wrapper.text()).toContain('Comments (120)')
      expect(wrapper.findAll('article')).toHaveLength(50)

      reachEnd()
      await flushPromises()
      expect(wrapper.findAll('article')).toHaveLength(100)

      reachEnd()
      await flushPromises()
      expect(wrapper.findAll('article')).toHaveLength(120)
    })
  })

  it('shows the error if a comment cannot be deleted', async () => {
    setSession(testUser({ name: 'Chef John' }))
    vi.mocked(commentService.getComments).mockResolvedValue([comment()])
    vi.mocked(commentService.deleteComment).mockRejectedValue(new Error('Server says no.'))
    const wrapper = await mountSection()

    await buttonByText(wrapper, 'Delete').trigger('click')
    await buttonByText(wrapper, 'Yes, delete').trigger('click')
    await flushPromises()

    expect(wrapper.find('article').exists()).toBe(true)
    expect(wrapper.find('[role="alert"]').text()).toBe('Server says no.')
  })
})
