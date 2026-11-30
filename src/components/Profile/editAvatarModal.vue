<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '../../stores/auth'
import { useToastStore } from '../../stores/toast'
import LoadingIcon from '../../../public/icons/LoadingIcon.vue'

const emit = defineEmits(['close'])

const auth = useAuthStore()
const toast = useToastStore()
const { profile } = storeToRefs(auth)

const selectedFile = ref(null)
const previewUrl = ref('')
const uploading = ref(false)
const deleting = ref(false)

const clearPreview = () => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
}

const handleFileChange = (event) => {
  const file = event.target.files?.[0]
  if (!file) return

  clearPreview()
  selectedFile.value = file
  previewUrl.value = URL.createObjectURL(file)
}

const uploadAvatarNow = async () => {
  if (!selectedFile.value) {
    toast.error('Please select a file first')
    return
  }

  uploading.value = true

  try {
    await auth.uploadAvatar(selectedFile.value)
    selectedFile.value = null
    clearPreview()
    toast.success('Avatar uploaded successfully!')
    emit('close')
  } catch (err) {
    toast.error(err.message || 'Could not upload avatar')
  } finally {
    uploading.value = false
  }
}

const handleDeleteAvatar = async () => {
  if (!profile.value?.avatar_url) return

  deleting.value = true

  try {
    await auth.deleteAvatar()
    toast.success('Avatar deleted successfully')
    emit('close')
  } catch (err) {
    toast.error(err.message || 'Could not delete avatar')
  } finally {
    deleting.value = false
  }
}

onBeforeUnmount(clearPreview)
</script>

<template>
  <div class="w-full h-screen bg-black/50 fixed z-100 p-4">
    <div
      class="h-full w-full p-3 flex items-center justify-center backdrop-blur-md"
      @click.self="emit('close')"
    >
      <div
        class="min-h-72 md:w-88 w-full rounded-3xl border p-4 cards flex flex-col items-center justify-between space-y-5"
      >
        <label class="relative block w-full cursor-pointer">
          <input type="file" accept="image/*" class="hidden" @change="handleFileChange" />
          <div class="border border-dashed p-4 rounded-lg text-center">
            Click to select an image
          </div>
        </label>

        <img
          v-if="previewUrl || profile?.avatar_url"
          :src="previewUrl || profile?.avatar_url"
          alt="Avatar preview"
          class="mt-4 h-32 w-32 rounded-full object-cover"
        />

        <button
          v-if="uploading"
          type="button"
          disabled
          class="mt-4 bg-blue-500/70 px-4 py-2 rounded-xl text-white hover:bg-blue-700"
        >
          <LoadingIcon />
        </button>
        <button
          v-else
          type="button"
          @click="uploadAvatarNow"
          class="mt-4 bg-blue-500/70 px-4 py-2 rounded-xl text-white hover:bg-blue-700"
        >
          Upload Avatar
        </button>
        <button
          v-if="profile?.avatar_url && !deleting"
          type="button"
          @click="handleDeleteAvatar"
          class="bg-red-500 text-white px-3 py-1 rounded"
        >
          Delete Avatar
        </button>
        <button
          v-else-if="deleting"
          type="button"
          disabled
          class="bg-red-500 text-white px-3 py-1 rounded"
        >
          <LoadingIcon />
        </button>
        <button
          type="button"
          @click="emit('close')"
          class="text-sm text-gray-300 hover:text-white"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cards {
  background: rgba(255, 255, 255, 0.05);
}
</style>
