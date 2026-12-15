import { ref } from 'vue'

//a count that can be toggled on and off, like a like button.
//onToggle saves the change (e.g. to the API): the count moves straight away, and goes back if saving fails.
//an undefined count (not known, e.g. signed out) stays undefined and only the active state changes
export function useInteraction(
  initialCount: number | undefined,
  {
    initiallyActive = false,
    onToggle,
  }: { initiallyActive?: boolean; onToggle?: (active: boolean) => Promise<void> } = {},
) {
  const count = ref(initialCount)
  const isActive = ref(initiallyActive)
  const busy = ref(false)
  const error = ref('')

  const flip = () => {
    if (count.value !== undefined) count.value += isActive.value ? -1 : 1
    isActive.value = !isActive.value
  }

  async function toggle() {
    if (busy.value) return
    error.value = ''
    flip()
    if (!onToggle) return

    busy.value = true
    try {
      await onToggle(isActive.value)
    } catch (e) {
      flip()
      error.value = e instanceof Error ? e.message : 'Something went wrong, please try again.'
    } finally {
      busy.value = false
    }
  }

  return {
    count,
    isActive,
    busy,
    error,
    toggle,
  }
}
