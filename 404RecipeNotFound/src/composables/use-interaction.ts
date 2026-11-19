// composables/useInteraction.ts
import { ref } from 'vue'

export function useInteraction(initialCount: number) {
  const count = ref(initialCount)
  const isActive = ref(false)

  function toggle() {
    if (isActive.value) {
      count.value -= 1
      isActive.value = false
    } else {
      count.value += 1
      isActive.value = true
    }
  }

  return {
    count,
    isActive,
    toggle,
  }
}
