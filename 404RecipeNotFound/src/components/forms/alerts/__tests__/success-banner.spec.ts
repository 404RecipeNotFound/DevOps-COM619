import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SuccessBanner from '@/components/forms/alerts/success-banner.vue'

describe('SuccessBanner component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountBanner = (modelValue: string) => {
    const wrapper = mount(SuccessBanner, {
      props: {
        modelValue,
        duration: 1000,
        'onUpdate:modelValue': (value: string) => wrapper.setProps({ modelValue: value }),
      },
    })
    return wrapper
  }

  it('shows the message, then clears it', async () => {
    const wrapper = mountBanner('Saved')
    expect(wrapper.text()).toBe('Saved')

    await vi.advanceTimersByTimeAsync(999)
    expect(wrapper.text()).toBe('Saved')
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.text()).toBe('')
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
  })

  it('gives a new message its full time', async () => {
    const wrapper = mountBanner('Saved')
    await vi.advanceTimersByTimeAsync(900)
    await wrapper.setProps({ modelValue: 'Published' })

    await vi.advanceTimersByTimeAsync(900)
    expect(wrapper.text()).toBe('Published')
    await vi.advanceTimersByTimeAsync(100)
    expect(wrapper.text()).toBe('')
  })
})
