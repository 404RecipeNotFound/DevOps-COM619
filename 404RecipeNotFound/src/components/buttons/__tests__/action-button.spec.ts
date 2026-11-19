import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ActionButton from '@/components/buttons/action-button.vue'

describe('ActionButton component', () => {
  it('renders the label correctly', () => {
    const wrapper = mount(ActionButton, {
      props: { label: 'Click Me' },
    })

    expect(wrapper.text()).toBe('Click Me')
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('invokes the action function passed via props on click', async () => {
    const actionSpy = vi.fn<() => void>()
    const wrapper = mount(ActionButton, {
      props: {
        label: 'Do Action',
        action: actionSpy,
      },
    })

    await wrapper.find('button').trigger('click')
    expect(actionSpy).toHaveBeenCalledTimes(1)
  })

  it('emits click event on click', async () => {
    const wrapper = mount(ActionButton, {
      props: { label: 'Emit Action' },
    })

    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
