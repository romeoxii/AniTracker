<script setup>
import { RouterView } from 'vue-router'
import Toast from './components/Toast.vue'
</script>

<template>
  <Toast />
  <RouterView class="font-kanit" :key="$route.fullPath" />
</template>
