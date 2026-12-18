import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import router from '@/router'
import RecipeTile from '@/components/tiles/recipes/recipe-tile.vue'

describe('RecipeTile', () => {
  it('links the title, arrow icon and comment count to the recipe page', () => {
    const wrapper = mount(RecipeTile, {
      props: {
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
    expect(links).toHaveLength(3)
    expect(links[0]?.text()).toContain('Banana bread')
    expect(links[0]?.attributes('href')).toBe('/recipes/recipe-1')
    expect(links[1]?.attributes('aria-label')).toBe('Comments on Banana bread')
    expect(links[1]?.attributes('href')).toBe('/recipes/recipe-1#comments')
    expect(links[2]?.attributes('aria-label')).toBe('View the Banana bread recipe')
    expect(links[2]?.attributes('href')).toBe('/recipes/recipe-1')
  })

  it('shows the uploaded photo, or a plain block of colour without one', () => {
    const tile = (imageUrl?: string) =>
      mount(RecipeTile, {
        props: {
          recipeId: 'recipe-1',
          title: 'Banana bread',
          description: 'Moist and sweet.',
          creator: 'Chef John',
          likes: 0,
          favourites: 0,
          ...(imageUrl && { imageUrl }),
        },
        global: { plugins: [router, createPinia()] },
      })

    const withPhoto = tile('data:image/png;base64,iVBORw0KGgo=')
    expect(withPhoto.find('img').attributes('src')).toBe('data:image/png;base64,iVBORw0KGgo=')
    expect(withPhoto.find('img').attributes('alt')).toBe('Banana bread')

    const withoutPhoto = tile()
    expect(withoutPhoto.find('img').exists()).toBe(false)
    expect(withoutPhoto.find('div[aria-hidden="true"]').classes()).toContain(
      'bg-(--colour-header-border)',
    )
  })
})
