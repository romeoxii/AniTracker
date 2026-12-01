<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: 'Select category' },
  disabled: { type: Boolean, default: false },
  fullWidth: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const root = ref(null)
const trigger = ref(null)
const listbox = ref(null)
const isOpen = ref(false)
const activeIndex = ref(-1)

const label = computed(() => props.modelValue || props.placeholder)

const open = async () => {
  if (props.disabled || isOpen.value) return

  const selectedIndex = props.options.indexOf(props.modelValue)
  isOpen.value = true
  activeIndex.value = selectedIndex >= 0 ? selectedIndex : 0

  await nextTick()
  listbox.value?.focus({ preventScroll: true })
}

const close = (focusTrigger = false) => {
  if (!isOpen.value) return

  isOpen.value = false
  activeIndex.value = -1

  if (focusTrigger) trigger.value?.focus()
}

const select = (option) => {
  emit('update:modelValue', option)
  close(true)
}

const move = (delta) => {
  const total = props.options.length
  if (!total) return

  const next = activeIndex.value + delta
  activeIndex.value = next < 0 ? total - 1 : next >= total ? 0 : next
}

const onTriggerKeydown = (event) => {
  // Enter/Space already trigger the button's click handler.
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    open()
  }
}

const onListboxKeydown = (event) => {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      move(1)
      break
    case 'ArrowUp':
      event.preventDefault()
      move(-1)
      break
    case 'Home':
      event.preventDefault()
      activeIndex.value = 0
      break
    case 'End':
      event.preventDefault()
      activeIndex.value = props.options.length - 1
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      if (props.options[activeIndex.value]) select(props.options[activeIndex.value])
      break
    case 'Escape':
      event.preventDefault()
      event.stopPropagation()
      close(true)
      break
    case 'Tab':
      close()
      break
  }
}

const onDocumentPointerDown = (event) => {
  if (root.value && !root.value.contains(event.target)) close()
}

watch(isOpen, (openState) => {
  if (openState) document.addEventListener('mousedown', onDocumentPointerDown)
  else document.removeEventListener('mousedown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onDocumentPointerDown)
})
</script>

<template>
  <div ref="root" class="relative" :class="fullWidth ? 'block w-full' : 'inline-block'">
    <button
      ref="trigger"
      type="button"
      class="flex min-w-[11rem] items-center justify-between gap-3 rounded-full border border-white/20 bg-black/40 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
      :class="fullWidth ? 'w-full' : ''"
      :disabled="disabled"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      @click="isOpen ? close(true) : open()"
      @keydown="onTriggerKeydown"
    >
      <span :class="modelValue ? 'text-white' : 'text-gray-400'">{{ label }}</span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        class="shrink-0 transition-transform duration-200"
        :class="isOpen ? 'rotate-180' : ''"
        aria-hidden="true"
      >
        <path
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="m6 9l6 6l6-6"
        />
      </svg>
    </button>

    <Transition name="category-dropdown">
      <ul
        v-if="isOpen"
        ref="listbox"
        role="listbox"
        tabindex="-1"
        class="absolute left-0 top-full z-30 mt-2 max-h-60 w-full min-w-[11rem] overflow-y-auto rounded-2xl border border-white/15 bg-[#161616] p-1 text-left shadow-2xl outline-none"
        @keydown="onListboxKeydown"
      >
        <li
          v-for="(option, index) in options"
          :key="option"
          role="option"
          :aria-selected="option === modelValue"
          class="cursor-pointer rounded-xl px-3 py-2 text-sm transition-colors"
          :class="[
            index === activeIndex ? 'bg-white/15 text-white' : 'text-gray-300',
            option === modelValue ? 'font-semibold text-white' : '',
          ]"
          @mouseenter="activeIndex = index"
          @mousedown.prevent
          @click="select(option)"
        >
          {{ option }}
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.category-dropdown-enter-active,
.category-dropdown-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.category-dropdown-enter-from,
.category-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
