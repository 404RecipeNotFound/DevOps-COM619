import { describe, it, expect, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import recipeGallery from '@/components/recipes/recipe-gallery.vue'
import galleryCaption from '@/components/recipes/recipe-gallery-caption.vue'

describe('recipe gallery', () => {
  it('shows each photo with its caption, and none for a blank one', () => {
    const wrapper = mount(recipeGallery, {
      props: {
        images: [
          { id: '1', url: 'data:image/png;base64,AA==', caption: 'Golden on top' },
          { id: '2', url: 'data:image/png;base64,AA==', caption: '   ' },
        ],
      },
    })
    const figures = wrapper.findAll('figure')
    expect(figures[0]!.find('figcaption').text()).toContain('Golden on top')
    expect(figures[0]!.find('img').attributes('alt')).toBe('Golden on top')
    expect(figures[1]!.find('figcaption').exists()).toBe(false)
  })

  it('says when there are no photos', () => {
    const wrapper = mount(recipeGallery, { props: { images: [] } })
    expect(wrapper.text()).toContain('No photos have been added yet.')
  })
})

describe('gallery caption', () => {
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight')
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight')
  })

  //jsdom doesn't lay anything out, so the size the caption would take up is set by hand
  const mountWithHeights = (scrollHeight: number, clientHeight: number) => {
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
      configurable: true,
      get: () => scrollHeight,
    })
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get: () => clientHeight,
    })
    return mount(galleryCaption, { props: { caption: 'A caption' } })
  }

  it('just shows a short caption', async () => {
    const wrapper = mountWithHeights(40, 40)
    await flushPromises()
    expect(wrapper.find('p').classes()).toContain('line-clamp-3')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('cuts a long caption short until it is expanded', async () => {
    const wrapper = mountWithHeights(200, 60)
    //the measurement after mounting shows the button on the next render
    await flushPromises()
    const button = wrapper.get('button')
    expect(button.text()).toBe('Show more')
    expect(button.attributes('aria-expanded')).toBe('false')

    await button.trigger('click')
    expect(wrapper.find('p').classes()).not.toContain('line-clamp-3')
    expect(button.text()).toBe('Show less')
    expect(button.attributes('aria-expanded')).toBe('true')

    await button.trigger('click')
    expect(wrapper.find('p').classes()).toContain('line-clamp-3')
  })
})
