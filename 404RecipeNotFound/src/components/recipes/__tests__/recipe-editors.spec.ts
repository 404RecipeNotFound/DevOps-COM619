import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { ref } from 'vue'
import IngredientsEditor from '@/components/recipes/edit/recipe-ingredients-editor.vue'
import InstructionsEditor from '@/components/recipes/edit/recipe-instructions-editor.vue'
import GalleryEditor from '@/components/recipes/edit/recipe-gallery-editor.vue'
import VisibilityToggle from '@/components/recipes/edit/recipe-visibility-toggle.vue'
import RecipeGallery from '@/components/recipes/recipe-gallery.vue'
import { GALLERY_MAX_BYTES } from '@/composables/use-recipe-form'
import type { NewRecipeImage, RecipeIngredient, RecipeInstruction } from '@/services/recipe-service'
import { catalogueIngredient } from '@/testing/fake-backend'

//mounts an editor with v-model wired up, so the list it edits can be checked afterwards
const mountEditor = <T>(component: unknown, initial: T[]) => {
  const model = ref(initial) as { value: T[] }
  const wrapper = mount(component as never, {
    props: {
      modelValue: model.value,
      'onUpdate:modelValue': (value: T[]) => {
        model.value = value
        wrapper.setProps({ modelValue: value } as never)
      },
    } as never,
  })
  return { wrapper, model }
}

const button = (wrapper: VueWrapper, label: string) => wrapper.find(`button[aria-label="${label}"]`)
const buttonByText = (wrapper: VueWrapper, text: string) =>
  wrapper.findAll('button').find((b) => b.text().includes(text))!

describe('recipe ingredients editor', () => {
  const ingredient = (id: string, name: string, quantity: string): RecipeIngredient => ({
    id,
    ingredientId: catalogueIngredient(name).uuid,
    quantity,
    name,
  })
  const flour = ingredient('a', 'All-Purpose Flour', '200g')
  const sugar = ingredient('b', 'Caster Sugar', '50g')

  //the picker modal lists the catalogue
  //a native <dialog>, so screen readers get its role and name without ARIA attributes
  const picker = (wrapper: VueWrapper) => wrapper.find('dialog')
  const pickerOption = (wrapper: VueWrapper, name: string) =>
    picker(wrapper)
      .findAll('button')
      .find((b) => b.text().startsWith(name))!

  it('says when there are no ingredients, and adds one picked from the catalogue', async () => {
    const { wrapper, model } = mountEditor<RecipeIngredient>(IngredientsEditor, [])
    expect(wrapper.text()).toContain('No ingredients yet.')
    expect(picker(wrapper).exists()).toBe(false)

    await buttonByText(wrapper, '+ Add ingredient').trigger('click')
    expect(picker(wrapper).exists()).toBe(true)
    await pickerOption(wrapper, 'Caster Sugar').trigger('click')

    expect(model.value).toHaveLength(1)
    expect(model.value[0]).toMatchObject({
      ingredientId: catalogueIngredient('Caster Sugar').uuid,
      name: 'Caster Sugar',
      quantity: '',
    })
    expect(picker(wrapper).exists()).toBe(false)
    expect(button(wrapper, 'Delete Caster Sugar').exists()).toBe(true)
  })

  it('searches the catalogue, and only offers what is in it', async () => {
    const { wrapper, model } = mountEditor(IngredientsEditor, [flour])
    await buttonByText(wrapper, '+ Add ingredient').trigger('click')
    const search = picker(wrapper).find('input[type="search"]')

    await search.setValue('flour')
    const names = picker(wrapper)
      .findAll('button:not([aria-label="Close"])')
      .map((b) => b.text())
    expect(names.length).toBeGreaterThan(1)
    expect(names.every((name) => name.toLowerCase().includes('flour'))).toBe(true)
    //already in the recipe, so it can't be added twice
    expect(pickerOption(wrapper, 'All-Purpose Flour').attributes('disabled')).toBeDefined()

    await search.setValue('dragon fruit')
    expect(picker(wrapper).text()).toContain('Only ingredients from this list can be added.')
    await search.trigger('keydown', { key: 'Enter' })
    expect(model.value).toHaveLength(1)
  })

  it('picks the first match with Enter, and closes with Escape', async () => {
    const { wrapper, model } = mountEditor<RecipeIngredient>(IngredientsEditor, [])
    await buttonByText(wrapper, '+ Add ingredient').trigger('click')

    await picker(wrapper).find('input[type="search"]').setValue('caster')
    await picker(wrapper).find('input[type="search"]').trigger('keydown', { key: 'Enter' })
    expect(model.value.map((i) => i.name)).toEqual(['Caster Sugar'])

    await buttonByText(wrapper, '+ Add ingredient').trigger('click')
    //pressed in the search box, it reaches the dialog the way a real key press would
    await picker(wrapper).find('input[type="search"]').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(picker(wrapper).exists()).toBe(false)
  })

  it('is a labelled dialog that closes from the backdrop, but not from a click inside it', async () => {
    const { wrapper } = mountEditor<RecipeIngredient>(IngredientsEditor, [])
    await buttonByText(wrapper, '+ Add ingredient').trigger('click')
    const dialog = picker(wrapper)
    const title = dialog.find(`#${dialog.attributes('aria-labelledby')}`)
    expect(title.text()).toBe('Add an ingredient')

    await dialog.find('input[type="search"]').trigger('click')
    expect(picker(wrapper).exists()).toBe(true)

    //a click on the dialog element itself is a click on its backdrop
    await dialog.trigger('click')
    expect(picker(wrapper).exists()).toBe(false)
  })

  it('edits quantities, reorders and removes ingredients', async () => {
    const { wrapper, model } = mountEditor(IngredientsEditor, [flour, sugar])

    await wrapper.find('input[placeholder="e.g. 200g"]').setValue('250g')
    expect(model.value[0]).toMatchObject({ quantity: '250g', name: 'All-Purpose Flour' })

    await button(wrapper, 'Move Caster Sugar up').trigger('click')
    expect(model.value.map((i) => i.name)).toEqual(['Caster Sugar', 'All-Purpose Flour'])

    await button(wrapper, 'Move Caster Sugar down').trigger('click')
    expect(model.value.map((i) => i.name)).toEqual(['All-Purpose Flour', 'Caster Sugar'])

    await button(wrapper, 'Delete Caster Sugar').trigger('click')
    expect(model.value.map((i) => i.name)).toEqual(['All-Purpose Flour'])
  })

  it('cannot move the first item up or the last one down', () => {
    const { wrapper } = mountEditor(IngredientsEditor, [flour, sugar])

    expect(button(wrapper, 'Move All-Purpose Flour up').attributes('disabled')).toBeDefined()
    expect(button(wrapper, 'Move Caster Sugar down').attributes('disabled')).toBeDefined()
    expect(button(wrapper, 'Move All-Purpose Flour down').attributes('disabled')).toBeUndefined()
  })
})

describe('recipe instructions editor', () => {
  const step: RecipeInstruction = { id: 'a', title: 'Mix', body: 'Stir it all' }

  it('says when there are no steps, and adds a blank one', async () => {
    const { wrapper, model } = mountEditor<RecipeInstruction>(InstructionsEditor, [])
    expect(wrapper.text()).toContain('No steps yet.')

    await buttonByText(wrapper, '+ Add step').trigger('click')

    expect(model.value).toHaveLength(1)
    expect(button(wrapper, 'Delete step 1').exists()).toBe(true)
  })

  it('edits the title and instructions of a step, and removes it', async () => {
    const { wrapper, model } = mountEditor(InstructionsEditor, [step])

    await wrapper.find('input[placeholder="e.g. Brown the butter"]').setValue('Whisk')
    await wrapper.find('textarea').setValue('Whisk until smooth')
    expect(model.value[0]).toMatchObject({ title: 'Whisk', body: 'Whisk until smooth' })

    await button(wrapper, 'Move Whisk down').trigger('click')
    await button(wrapper, 'Move Whisk up').trigger('click')
    await button(wrapper, 'Delete Whisk').trigger('click')
    expect(model.value).toEqual([])
  })
})

describe('recipe gallery editor', () => {
  const photo: NewRecipeImage = { id: 'p1', url: 'data:image/png;base64,AAA', caption: 'Done' }
  const png = (name = 'a.png', size?: number) =>
    size === undefined
      ? new File(['img'], name, { type: 'image/png' })
      : new File([new Uint8Array(size)], name, { type: 'image/png' })

  //what the browser does when files are picked
  const pick = async (wrapper: VueWrapper, files: File[]) => {
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: files, configurable: true })
    await input.trigger('change')
  }

  it('says when there are no photos', () => {
    const { wrapper } = mountEditor<NewRecipeImage>(GalleryEditor, [])
    expect(wrapper.text()).toContain('No photos yet.')
  })

  it('opens the file picker from the add button', async () => {
    const { wrapper } = mountEditor<NewRecipeImage>(GalleryEditor, [])
    const input = wrapper.find('input[type="file"]').element as HTMLInputElement
    const click = vi.spyOn(input, 'click').mockImplementation(() => {})

    await buttonByText(wrapper, '+ Add photos').trigger('click')

    expect(click).toHaveBeenCalled()
  })

  it('adds every picked photo in order, skipping ones it cannot use', async () => {
    const { wrapper, model } = mountEditor<NewRecipeImage>(GalleryEditor, [])
    await buttonByText(wrapper, '+ Add photos').trigger('click')

    await pick(wrapper, [
      png('one.png'),
      new File(['x'], 'doc.pdf', { type: 'application/pdf' }),
      png('two.png'),
    ])

    await vi.waitFor(() => expect(model.value).toHaveLength(2))
    expect(model.value.map((image) => image.file?.name)).toEqual(['one.png', 'two.png'])
    expect(model.value[0]!.url).toMatch(/^data:image\/png;base64,/)
    expect(wrapper.text()).toContain('Please choose JPG or PNG images.')
  })

  it('rejects photos over 5MB', async () => {
    const { wrapper, model } = mountEditor<NewRecipeImage>(GalleryEditor, [])
    await buttonByText(wrapper, '+ Add photos').trigger('click')

    await pick(wrapper, [png('big.png', GALLERY_MAX_BYTES + 1)])

    expect(wrapper.text()).toContain('Please choose images smaller than 5MB.')
    expect(model.value).toEqual([])
  })

  it('replaces a photo, keeping its id and caption', async () => {
    const { wrapper, model } = mountEditor(GalleryEditor, [photo])
    await buttonByText(wrapper, 'Replace photo').trigger('click')

    await pick(wrapper, [png('new.png')])

    await vi.waitFor(() => expect(model.value[0]!.file?.name).toBe('new.png'))
    expect(model.value[0]).toMatchObject({ id: 'p1', caption: 'Done' })
    expect(model.value[0]!.url).not.toBe(photo.url)
  })

  it('does not replace a photo with one it cannot use, or when nothing was picked', async () => {
    const { wrapper, model } = mountEditor(GalleryEditor, [photo])

    await buttonByText(wrapper, 'Replace photo').trigger('click')
    await pick(wrapper, [])
    await buttonByText(wrapper, 'Replace photo').trigger('click')
    await pick(wrapper, [new File(['x'], 'a.gif', { type: 'image/gif' })])

    expect(wrapper.text()).toContain('Please choose JPG or PNG images.')
    expect(model.value).toEqual([photo])
  })

  it('edits captions, and reorders and removes photos', async () => {
    const second = { ...photo, id: 'p2', caption: '' }
    const { wrapper, model } = mountEditor(GalleryEditor, [photo, second])

    await wrapper.findAll('input[placeholder="e.g. Fresh out of the oven"]')[1]!.setValue('Sliced')
    expect(model.value[1]!.caption).toBe('Sliced')

    await button(wrapper, 'Move Sliced up').trigger('click')
    expect(model.value.map((p) => p.id)).toEqual(['p2', 'p1'])
    await button(wrapper, 'Move Sliced down').trigger('click')
    await button(wrapper, 'Delete Done').trigger('click')
    expect(model.value.map((p) => p.id)).toEqual(['p2'])
  })

  it('uses the caption as the alt text, or the photo number without one', () => {
    const { wrapper } = mountEditor(GalleryEditor, [photo, { ...photo, id: 'p2', caption: '' }])
    const alts = wrapper.findAll('img').map((img) => img.attributes('alt'))
    expect(alts).toEqual(['Done', 'Photo 2'])
  })
})

describe('recipe visibility toggle', () => {
  it('switches between public and private', async () => {
    const { wrapper, model } = mountEditor(VisibilityToggle, true as never)
    const toggle = wrapper.find('button[role="switch"]')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(wrapper.text()).toContain('Anyone can see this recipe once it is published.')

    await toggle.trigger('click')

    expect(model.value).toBe(false)
    expect(wrapper.text()).toContain('Only you can see this recipe.')
  })
})

describe('recipe gallery', () => {
  it('says when there are no photos', () => {
    const wrapper = mount(RecipeGallery, { props: { images: [] } })
    expect(wrapper.text()).toContain('No photos have been added yet.')
  })

  it('shows each photo with its caption, numbering the ones without', () => {
    const wrapper = mount(RecipeGallery, {
      props: {
        images: [
          { id: '1', url: 'a.png', caption: 'Golden' },
          { id: '2', url: 'b.png', caption: '' },
        ],
      },
    })

    expect(wrapper.findAll('img').map((img) => img.attributes('alt'))).toEqual([
      'Golden',
      'Recipe photo 2',
    ])
    expect(wrapper.findAll('figcaption').map((c) => c.text())).toEqual(['Golden'])
  })
})
