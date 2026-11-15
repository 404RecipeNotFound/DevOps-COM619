import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LabelledInput from '@/components/forms/inputs/labelled-input.vue'
import EmailInput from '@/components/forms/inputs/email-input.vue'
import LabelledPasswordInput from '@/components/forms/inputs/labelled-password-input.vue'
import FormSubmitButton from '@/components/forms/buttons/form-submit-button.vue'
import FormError from '@/components/forms/alerts/form-error.vue'
import FormSwitchPrompt from '@/components/forms/navigation/form-switch-prompt.vue'

describe('Reusable form components', () => {
  it('LabelledInput renders label, placeholder, and updates modelValue', async () => {
    const wrapper = mount(LabelledInput, {
      props: {
        label: 'Username',
        placeholder: 'Enter username',
        modelValue: 'Initial',
        'onUpdate:modelValue': (val: string) => wrapper.setProps({ modelValue: val }),
      },
    })

    expect(wrapper.text()).toContain('Username')
    const input = wrapper.find('input')
    expect(input.attributes('placeholder')).toBe('Enter username')
    expect(input.element.value).toBe('Initial')

    await input.setValue('NewUser')
    expect(wrapper.props('modelValue')).toBe('NewUser')
  })

  it('EmailInput renders with default email attributes and supports v-model', async () => {
    const wrapper = mount(EmailInput, {
      props: {
        modelValue: '',
        'onUpdate:modelValue': (val: string) => wrapper.setProps({ modelValue: val }),
      },
    })

    expect(wrapper.text()).toContain('Email address')
    const input = wrapper.find('input')
    expect(input.attributes('type')).toBe('email')
    expect(input.attributes('placeholder')).toBe('you@example.com')

    await input.setValue('chef@example.com')
    expect(wrapper.props('modelValue')).toBe('chef@example.com')
  })

  it('LabelledPasswordInput renders label, password-input toggle and hint', async () => {
    const wrapper = mount(LabelledPasswordInput, {
      props: {
        label: 'Secret Password',
        hint: 'Must be strong',
        placeholder: 'Type password',
        modelValue: 'pass123',
      },
    })

    expect(wrapper.text()).toContain('Secret Password')
    expect(wrapper.text()).toContain('Must be strong')
    const input = wrapper.find('input')
    expect(input.attributes('type')).toBe('password')

    const toggleBtn = wrapper.find('button[aria-label="Show password"]')
    expect(toggleBtn.exists()).toBe(true)
    await toggleBtn.trigger('click')
    expect(input.attributes('type')).toBe('text')
  })

  it('FormSubmitButton renders label and handles loading state', () => {
    const wrapper = mount(FormSubmitButton, {
      props: {
        label: 'Submit Form',
        loading: false,
      },
    })

    expect(wrapper.text()).toBe('Submit Form')
    expect(wrapper.find('button').attributes('disabled')).toBeUndefined()

    const loadingWrapper = mount(FormSubmitButton, {
      props: {
        label: 'Submit Form',
        loading: true,
      },
    })

    expect(loadingWrapper.text()).toBe('Please wait...')
    expect(loadingWrapper.find('button').attributes('disabled')).toBeDefined()
  })

  it('FormError renders role="alert" when error is present', () => {
    const wrapper = mount(FormError, {
      props: { error: 'Invalid field' },
    })

    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toBe('Invalid field')
  })

  it('FormSwitchPrompt emits switch event when action button is clicked', async () => {
    const wrapper = mount(FormSwitchPrompt, {
      props: {
        prompt: 'No account?',
        actionText: 'Register here',
      },
    })

    expect(wrapper.text()).toContain('No account?')
    expect(wrapper.text()).toContain('Register here')

    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('switch')).toHaveLength(1)
  })
})
