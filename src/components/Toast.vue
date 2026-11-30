<!-- eslint-disable vue/multi-word-component-names -->
<script setup>
import { storeToRefs } from 'pinia'
import { useToastStore } from '../stores/toast'

const { message, type, visible } = storeToRefs(useToastStore())
</script>

<template>
  <Transition name="toast">
    <div
      v-if="visible"
      :class="[
        'fixed top-5 right-5 z-[9999] px-4 py-2 rounded text-white transition-all',
        type === 'success' ? 'bg-green-600' : 'bg-red-600',
      ]"
    >
      {{ message }}
    </div>
  </Transition>
</template>

<style scoped>
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-30px);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}
</style>
