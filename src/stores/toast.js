import { ref } from 'vue'
import { defineStore } from 'pinia'

let hideTimer = null

export const useToastStore = defineStore('toast', () => {
  const message = ref('')
  const type = ref('success')
  const visible = ref(false)

  const show = (text, toastType = 'success') => {
    clearTimeout(hideTimer)
    message.value = text
    type.value = toastType === 'failed' ? 'error' : toastType
    visible.value = true

    hideTimer = setTimeout(() => {
      visible.value = false
    }, 3000)
  }

  const success = (text) => show(text, 'success')
  const error = (text) => show(text, 'error')

  return { message, type, visible, show, success, error }
})
