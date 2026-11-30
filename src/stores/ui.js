import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', () => {
  const searchOpen = ref(false)

  const toggleSearch = () => {
    searchOpen.value = !searchOpen.value
  }

  const openSearch = () => {
    searchOpen.value = true
  }

  const closeSearch = () => {
    searchOpen.value = false
  }

  return { searchOpen, toggleSearch, openSearch, closeSearch }
})
