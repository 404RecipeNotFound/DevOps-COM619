import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ThemeToggle from '@/components/buttons/theme-toggle-button.vue'
import { useTheme, THEME_STORAGE_KEY } from '@/composables/use-theme'

describe('ThemeToggle component', () => {
  beforeEach(() => {
    //theme state is shared, so reset it before each test
    useTheme().setTheme('light')
    localStorage.clear()
  })

  it('switches to dark mode when clicked', async () => {
    const wrapper = mount(ThemeToggle)

    expect(wrapper.attributes('aria-label')).toBe('Switch to dark mode')

    await wrapper.trigger('click')

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(wrapper.attributes('aria-label')).toBe('Switch to light mode')
  })

  it('switches back to light mode when clicked again', async () => {
    const wrapper = mount(ThemeToggle)

    await wrapper.trigger('click')
    await wrapper.trigger('click')

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('keeps every toggle in sync', async () => {
    const first = mount(ThemeToggle)
    const second = mount(ThemeToggle)

    await first.trigger('click')

    expect(second.attributes('aria-label')).toBe('Switch to light mode')
  })
})
