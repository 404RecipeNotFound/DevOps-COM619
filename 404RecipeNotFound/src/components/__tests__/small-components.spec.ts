import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import DailyLikesChart from '@/components/stats/daily-likes-chart.vue'
import TopRecipesList from '@/components/stats/top-recipes-list.vue'
import StatTile from '@/components/stats/stat-tile.vue'
import MyRecipeRow from '@/components/recipes/my-recipe-row.vue'
import RecipeStatusBadges from '@/components/recipes/recipe-status-badges.vue'
import DescriptionContainer from '@/components/containers/custom-description-container.vue'
import UserProfileAvatar from '@/components/user/user-profile-avatar.vue'
import HamburgerBadge from '@/components/user/user-profile-hamburger-badge.vue'
import UserAvatar from '@/components/icons/user-avatar.vue'
import FavouriteCountIcon from '@/components/icons/interactions/favourite-count-icon.vue'
import InteractionBase from '@/components/icons/interactions/interaction-base.vue'
import HeaderBase from '@/components/headers/header-base.vue'
import { clearSession, setSession } from '@/auth'
import { testUser } from '@/testing/use-fake-backend'
import i18n from '@/lang/i18n'
import type { Recipe } from '@/services/recipe-service'

const stub = { template: '<div />' }
const makeRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'guest.home', component: stub },
      { path: '/auth', name: 'guest.auth', component: stub },
      { path: '/recipes/:recipeId', name: 'guest.recipe', component: stub },
      { path: '/recipes/:recipeId/edit', name: 'auth.recipe.edit', component: stub },
      { path: '/profile', name: 'user.profile', component: stub },
      { path: '/profile/recipes', name: 'user.recipes', component: stub },
      { path: '/profile/stats', name: 'user.stats', component: stub },
    ],
  })

//the last `n` days ending today, as YYYY-MM-DD
const lastDays = (likes: number[]) => {
  const today = new Date()
  return likes.map((count, i) => {
    const d = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (likes.length - 1 - i),
    )
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { date: key, likes: count }
  })
}

describe('daily likes chart', () => {
  const axis = (wrapper: ReturnType<typeof mount>) =>
    wrapper
      .find('[aria-hidden="true"]')
      .findAll('span')
      .map((s) => s.text())

  it.each([
    [
      [0, 1, 3],
      ['4', '2', '0'],
    ],
    [
      [5, 19],
      ['20', '10', '0'],
    ],
    [
      [12, 41],
      ['50', '25', '0'],
    ],
    [
      [70, 3],
      ['80', '40', '0'],
    ],
  ])('rounds the top of the scale up to a clean number for %j', (likes, ticks) => {
    const wrapper = mount(DailyLikesChart, { props: { days: lastDays(likes) } })
    expect(axis(wrapper)).toEqual(ticks)
  })

  it('labels each bar for screen readers, one like or many', () => {
    const days = lastDays([1, 2])
    const wrapper = mount(DailyLikesChart, { props: { days } })

    const labels = wrapper.findAll('ol li').map((li) => li.attributes('aria-label'))
    expect(labels[0]).toMatch(/: 1 like$/)
    expect(labels[1]).toMatch(/: 2 likes$/)
  })

  it('only draws a bar for days with likes, and labels the highlighted one', () => {
    const days = lastDays([0, 4, 2])
    const wrapper = mount(DailyLikesChart, { props: { days, highlight: days[1]!.date } })

    const bars = wrapper.findAll('ol li')
    expect(bars[0]!.find('span[style]').exists()).toBe(false)
    expect(bars[1]!.find('span[style]').attributes('style')).toContain('height: 100%')
    expect(bars[1]!.find('span[style] span').text()).toBe('4')
    expect(bars[2]!.find('span[style] span').exists()).toBe(false)
  })

  it('calls the last day Today, and has the same numbers as a table', () => {
    const wrapper = mount(DailyLikesChart, { props: { days: lastDays([3, 1]) } })

    expect(wrapper.text()).toContain('Today')
    const rows = wrapper.findAll('tbody tr').map((tr) => tr.findAll('td')[1]!.text())
    expect(rows).toEqual(['3', '1'])
  })
})

describe('top recipes list', () => {
  it('ranks the recipes, sizing bars against the most liked', () => {
    const wrapper = mount(TopRecipesList, {
      props: {
        recipes: [
          { recipeId: '1', title: 'Toast', likes: 4, favourites: 0, comments: 0 },
          { recipeId: '2', title: '', likes: 1, favourites: 0, comments: 0 },
        ],
      },
      global: { plugins: [makeRouter()] },
    })

    const rows = wrapper.findAll('ol > li')
    expect(rows[0]!.text()).toContain('1')
    expect(rows[0]!.text()).toContain('Toast')
    expect(rows[0]!.text()).toContain('likes')
    expect(rows[1]!.text()).toContain('Untitled recipe')
    expect(rows[1]!.text()).toMatch(/1\s*like\b/)
    const widths = wrapper.findAll('span[style]').map((s) => s.attributes('style'))
    expect(widths).toEqual(['width: 100%;', 'width: 25%;'])
  })

  it('copes with recipes that have no likes at all', () => {
    const wrapper = mount(TopRecipesList, {
      props: { recipes: [{ recipeId: '1', title: 'New', likes: 0, favourites: 0, comments: 0 }] },
      global: { plugins: [makeRouter()] },
    })
    expect(wrapper.find('span[style]').attributes('style')).toBe('width: 0%;')
  })
})

describe('stat tile', () => {
  it('formats the number and shows the note when there is one', () => {
    const wrapper = mount(StatTile, { props: { label: 'Likes', value: 12345, note: 'All time' } })
    expect(wrapper.text()).toContain('12,345')
    expect(wrapper.text()).toContain('All time')
  })
})

describe('my recipe row and status badges', () => {
  const recipe = (overrides: Partial<Recipe>) =>
    ({ id: '7', title: 'Toast', isDraft: false, isPublic: true, ...overrides }) as Recipe

  it('links to the recipe and to edit it', () => {
    const wrapper = mount(MyRecipeRow, {
      props: { recipe: recipe({}) },
      global: { plugins: [makeRouter()] },
    })

    const links = wrapper.findAll('a')
    expect(links[0]!.attributes('href')).toBe('/recipes/7')
    expect(wrapper.find('a[aria-label="Edit Toast"]').text()).toBe('Edit')
    expect(wrapper.text()).toContain('Public')
    expect(wrapper.text()).not.toContain('Draft')
  })

  it('names an untitled draft and offers to carry on editing it', () => {
    const wrapper = mount(MyRecipeRow, {
      props: { recipe: recipe({ title: '', isDraft: true, isPublic: false }) },
      global: { plugins: [makeRouter()] },
    })

    expect(wrapper.text()).toContain('Untitled recipe')
    expect(wrapper.find('a[aria-label="Edit Untitled recipe"]').text()).toBe('Continue editing')
    expect(wrapper.text()).toContain('Draft')
    expect(wrapper.text()).toContain('Private')
  })

  it('badges show draft and visibility on their own too', () => {
    const wrapper = mount(RecipeStatusBadges, { props: { isDraft: true, isPublic: true } })
    expect(wrapper.text()).toContain('Draft')
    expect(wrapper.text()).toContain('Public')
  })
})

describe('description container', () => {
  it('starts clamped and expands from the chevron', async () => {
    const wrapper = mount(DescriptionContainer, { slots: { default: 'Long text' } })
    expect(wrapper.find('p').classes()).toContain('line-clamp-5')

    await wrapper.find('button').trigger('click')
    expect(wrapper.find('p').classes()).not.toContain('line-clamp-5')
  })

  it('can start open', () => {
    const wrapper = mount(DescriptionContainer, { props: { defaultOpen: true } })
    expect(wrapper.find('p').classes()).not.toContain('line-clamp-5')
  })
})

describe('avatars', () => {
  it.each([
    ['sm', 'w-8'],
    ['md', 'w-10'],
    ['lg', 'w-12'],
    ['huge', 'w-10'],
  ])('profile avatar size %s', (size, width) => {
    const wrapper = mount(UserProfileAvatar, { props: { name: 'Chef', size } })
    expect(wrapper.classes()).toContain(width)
  })

  it('profile avatar uses the picture when there is one, otherwise the default', () => {
    const own = mount(UserProfileAvatar, { props: { name: 'Chef', src: 'me.png' } })
    expect(own.find('img').attributes('src')).toBe('me.png')
    const fallback = mount(UserProfileAvatar, { props: { name: 'Chef' } })
    expect(fallback.find('img').attributes('src')).not.toBe('')
  })

  it('user avatar shows a picture, or up to two initials without one', () => {
    const picture = mount(UserAvatar, { props: { name: 'Chef John', src: 'me.png' } })
    expect(picture.find('img').attributes('alt')).toBe('Chef John')
    const custom = mount(UserAvatar, { props: { name: 'Chef John', src: 'me.png', alt: 'Me' } })
    expect(custom.find('img').attributes('alt')).toBe('Me')

    const initials = mount(UserAvatar, { props: { name: 'chef john smith' } })
    expect(initials.find('img').exists()).toBe(false)
    expect(initials.text()).toBe('CJ')
  })

  it('hamburger badge shows the email only when there is one', () => {
    expect(mount(HamburgerBadge, { props: { name: 'Chef', email: 'c@x.com' } }).text()).toContain(
      'c@x.com',
    )
    expect(mount(HamburgerBadge, { props: { name: 'Chef' } }).findAll('span')).toHaveLength(1)
  })
})

describe('interaction counts', () => {
  it('favourite toggles its count on the page', async () => {
    const wrapper = mount(FavouriteCountIcon, { props: { count: 2 } })
    await wrapper.find('button').trigger('click')
    expect(wrapper.text()).toContain('3')
    await wrapper.find('button').trigger('click')
    expect(wrapper.text()).toContain('2')
  })

  //e.g. the comment count for a signed out visitor, who can't read comments
  it('shows just the icon when the count is not known', () => {
    expect(mount(InteractionBase).text()).toBe('')
    expect(mount(InteractionBase, { props: { countOfInteractions: 0 } }).text()).toBe('0')
  })
})

describe('header base', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    clearSession()
  })

  afterEach(() => {
    clearSession()
  })

  const mountHeader = async (path = '/profile') => {
    const router = makeRouter()
    await router.push(path)
    const wrapper = mount(HeaderBase, {
      global: { plugins: [router, i18n] },
      attachTo: document.body,
    })
    return { wrapper, router }
  }

  it('opens the account menu from the badge, and closes it on a click elsewhere', async () => {
    setSession(testUser({ name: 'Chef John' }))
    const { wrapper } = await mountHeader()
    await wrapper.find('.relative > button').trigger('click')
    expect(wrapper.text()).toContain('My stats')

    //a click on the menu itself (not one of its links) bubbles up but leaves it open
    const menu = wrapper.find('.relative > div').element as HTMLElement
    menu.click()
    await flushPromises()
    expect(wrapper.text()).toContain('My stats')

    document.body.click()
    await flushPromises()
    expect(wrapper.text()).not.toContain('My stats')
    wrapper.unmount()
  })

  it('closes the account menu when one of its links is used', async () => {
    setSession(testUser())
    const { wrapper } = await mountHeader()
    await wrapper.find('.relative > button').trigger('click')

    const link = wrapper.findAll('a').find((a) => a.text() === 'My recipes')!
    await link.trigger('click')
    await flushPromises()

    expect(wrapper.findAll('a').some((a) => a.text() === 'My recipes')).toBe(false)
    wrapper.unmount()
  })

  it('signs out from the account menu', async () => {
    setSession(testUser())
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 })),
    )
    const { wrapper } = await mountHeader()
    await wrapper.find('.relative > button').trigger('click')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Sign out')!
      .trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Sign in')
    vi.unstubAllGlobals()
    wrapper.unmount()
  })

  it('shows the signed in user in the mobile menu, with their account links', async () => {
    setSession(testUser({ name: 'Chef John', email: 'chef@example.com' }))
    const { wrapper } = await mountHeader()

    await wrapper.find('button[aria-label="Toggle navigation menu"]').trigger('click')

    const menu = wrapper.text()
    expect(menu).toContain('chef@example.com')
    expect(menu).toContain('My profile')
    expect(menu).toContain('Back to Home')
    wrapper.unmount()
  })

  it('falls back to the username, then User, for the name', async () => {
    setSession(testUser({ name: undefined }))
    const { wrapper } = await mountHeader()
    expect(wrapper.text()).toContain('chef')

    setSession(testUser({ name: undefined, username: '' }))
    await flushPromises()
    expect(wrapper.text()).toContain('User')
    wrapper.unmount()
  })
})
