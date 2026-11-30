<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'

import LoadingIcon from '../../public/icons/LoadingIcon.vue'
import CancelIcon from '../../public/icons/cancelIcon.vue'

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()

const name = ref('')
const bio = ref('')
const loading = ref(false)

const handleUpdate = async () => {
  if (loading.value) return

  loading.value = true

  try {
    await auth.updateProfile({
      name: name.value.trim(),
      bio: bio.value.trim(),
    })
    toast.success('Profile updated')
    await router.push('/profile')
  } catch (err) {
    toast.error(err.message || 'Could not update profile')
  } finally {
    loading.value = false
  }
}

const cancelUpdate = () => {
  router.push('/profile')
}

onMounted(async () => {
  await auth.initialize()

  if (!auth.profile) {
    await auth.fetchProfile().catch(() => {})
  }

  name.value = auth.profile?.name ?? ''
  bio.value = auth.profile?.bio ?? ''
})
</script>

<template>
  <div class="min-h-screen w-full flex items-center justify-center background-auth text-gray-300">
    <div class="flex flex-col items-center justify-center h-full w-full p-2">
      <div class="min-w-96 flex items-center justify-end mb-3">
        <button class="p-2 rounded-full cards cursor-pointer" @click="cancelUpdate">
          <CancelIcon />
        </button>
      </div>
      <div class="min-h-70 min-w-96 flex flex-col items-center justify-center space-y-10 cards p-4">
        <h1 class="text-2xl font-medium header">Edit profile details</h1>
        <div class="flex flex-col items-start space-y-3 w-full">
          <label for="name">Name</label>
          <input
            id="name"
            type="text"
            v-model="name"
            maxlength="80"
            class="w-full rounded-xl p-2"
          />
        </div>
        <div class="flex flex-col items-start space-y-3 w-full">
          <label for="bio" class="p-1 text-md">Bio</label>
          <textarea
            id="bio"
            name="bio"
            v-model="bio"
            maxlength="500"
            class="min-h-30 w-full p-2 resize-none rounded-xl"
          ></textarea>
        </div>
        <button
          class="w-full card p-2 rounded-2xl hover:bg-black/30 bg-blue-500/10 cursor-pointer"
          @click="handleUpdate"
          v-if="loading == false"
        >
          Update details
        </button>
        <button
          class="flex items-center justify-center w-full cards p-2 rounded-2xl hover:bg-black/80 cursor-pointer"
          v-else
        >
          <LoadingIcon />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.background-auth {
  background: linear-gradient(135deg, #0f172a, #1e293b, #0f172a);
  background-size: cover;
  background-position: center;
  min-height: 100vh;
}

.card {
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
}
.cards {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
}
.header {
  background: linear-gradient(45deg, #ff6b6b, #4ecdc4, #45b7d1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1.2;
}
input,
textarea {
  border: 1px solid rgba(255, 255, 255, 0.1);
  outline: dotted 1px rgba(255, 255, 255, 0.1);
}
textarea::-webkit-scrollbar {
  scroll-snap-type: none;
}
</style>
