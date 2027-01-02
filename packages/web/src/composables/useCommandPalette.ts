import { shallowRef } from 'vue'

const isOpen = shallowRef(false)
const instant = shallowRef(false)

export function useCommandPalette() {
  function open(skipTransition = false) {
    instant.value = skipTransition
    isOpen.value = true
  }

  return { isOpen, instant, open }
}
