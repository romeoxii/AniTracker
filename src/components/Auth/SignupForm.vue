<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import LoadingIcon from '/public/icons/LoadingIcon.vue'

const emit = defineEmits(['switchForm'])

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const loading = ref(false)

const handleSignUp = async () => {
  if (loading.value) return

  loading.value = true

  try {
    const result = await auth.signUp(email.value.trim(), password.value)
    password.value = ''

    if (result.needsEmailConfirmation) {
      toast.success('Account created. Check your email to confirm your account.')
      emit('switchForm')
      return
    }

    toast.success(`Welcome ${email.value}`)
    await router.replace('/profile')
  } catch (err) {
    toast.error(err.message || 'Signup failed')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div
    class="min-h-screen w-full flex items-center justify-center p-4 background-auth text-white/80"
  >
    <div class="min-h-90 md:w-xl w-full rounded-3xl shadow-xl p-3 cards">
      <div class="min-h-90 w-full flex flex-col items-center space-y-10 rounded-3xl md:p-5 p-3">
        <h1 class="text-2xl font-stretch-100% font-[800] header p-2">Join AniTracker</h1>
        <div class="flex flex-col justify-center w-full space-y-8">
          <div class="flex flex-col space-y-3">
            <label for="signup_email" class="px-4">Email</label>
            <input
              id="signup_email"
              type="email"
              v-model="email"
              autocomplete="email"
              placeholder="enter your email..."
              class="w-full outline-gray-500 py-3 px-5 rounded-3xl outline"
            />
          </div>

          <div class="flex flex-col space-y-3">
            <label for="signup_password" class="px-4">Password</label>
            <input
              id="signup_password"
              type="password"
              v-model="password"
              autocomplete="new-password"
              placeholder="enter your password..."
              class="w-full outline-gray-500 py-3 px-5 rounded-3xl outline"
            />
          </div>

          <button
            type="button"
            @click="handleSignUp"
            v-if="loading == false"
            class="w-full px-5 p-3 bg-[#ffffff0d] border border-[#ffffff1a] rounded-3xl hover:bg-black/20"
          >
            Create account
          </button>
          <button
            type="button"
            v-else
            disabled
            class="flex items-center justify-center w-full px-5 p-3 bg-[#ffffff0d] border border-[#ffffff1a] rounded-3xl hover:bg-black/20"
          >
            <LoadingIcon />
          </button>
          <button type="button" class="text-[#5a96f5] text-center" @click="emit('switchForm')">
            Already a user? Login here
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.header {
  background: linear-gradient(45deg, #ff6b6b, #4ecdc4, #45b7d1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1.2;
}

.background-auth {
  background: linear-gradient(135deg, #0f172a, #1e293b, #0f172a);
  background-size: cover;
  background-position: center;
  min-height: 100vh;
}

.cards {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
}
</style>
