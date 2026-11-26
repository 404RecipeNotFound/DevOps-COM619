import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import router from '@/router'
import RecipeTile from '@/components/tiles/recipes/recipe-tile.vue'

describe('RecipeTile', () => {
  it('links the title and the arrow icon to the recipe page', () => {
    const wrapper = mount(RecipeTile, {
      props: {
        ownerId: 'user-1',
        recipeId: 'recipe-1',
        title: 'Banana bread',
        description: 'Moist and sweet.',
        creator: 'Chef John',
        likes: 1,
        favourites: 2,
        comments: 3,
      },
      global: { plugins: [router, createPinia()] },
    })

    const links = wrapper.findAll('a')
    expect(links).toHaveLength(2)
    links.forEach((link) =>
      expect(link.attributes('href')).toBe('/recipes/user/user-1/recipe/recipe-1/view'),
    )
    expect(links[0]?.text()).toContain('Banana bread')
    expect(links[1]?.attributes('aria-label')).toBe('View the Banana bread recipe')
  })
})
