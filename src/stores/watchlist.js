import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from './auth'
import { useToastStore } from './toast'

export const WATCH_STATUSES = ['Watched', 'Watching', 'Interested in']

export const useWatchlistStore = defineStore('watchlist', () => {
  const auth = useAuthStore()
  const toast = useToastStore()

  const items = ref([])
  const loading = ref(false)
  const loaded = ref(false)

  watch(
    () => auth.user?.id,
    (userId) => {
      if (!userId) {
        items.value = []
        loading.value = false
        loaded.value = false
      }
    },
  )

  const watched = computed(() => items.value.filter((item) => item.status === 'Watched'))
  const watching = computed(() => items.value.filter((item) => item.status === 'Watching'))
  const interested = computed(() =>
    items.value.filter((item) => item.status === 'Interested in'),
  )

  const stats = computed(() => ({
    Watched: watched.value.length,
    'Currently watching': watching.value.length,
    'Plan to watch': interested.value.length,
    Total: items.value.length,
  }))

  async function fetchWatchlist() {
    if (!auth.initialized) await auth.initialize()

    if (!auth.user) {
      items.value = []
      loaded.value = true
      return
    }

    loading.value = true

    try {
      const { data, error } = await supabase
        .from('anitracker_db')
        .select('*')
        .eq('user_id', auth.user.id)

      if (error) throw error

      items.value = data || []
    } catch (err) {
      toast.error(`Could not load your watchlist: ${err.message}`)
    } finally {
      loading.value = false
      loaded.value = true
    }
  }

  async function addToWatchlist(anime, status) {
    if (!auth.initialized) await auth.initialize()

    if (!auth.user) {
      toast.error('Please sign in to add anime to your watchlist.')
      return false
    }

    if (!WATCH_STATUSES.includes(status)) {
      toast.error('Please choose a category.')
      return false
    }

    const payload = {
      title: anime.titleEnglish || anime.title_english || anime.title,
      status,
      image_url: anime.image || anime.images?.jpg?.image_url || anime.image_url || '',
      rating: anime.score ?? null,
      episodes: anime.episodes ?? null,
      user_email: auth.user.email,
      user_id: auth.user.id,
    }

    const anilistId = Number(anime.id)
    if (Number.isInteger(anilistId) && anilistId > 0) {
      payload.anilist_id = anilistId
    }

    let result = await supabase.from('anitracker_db').insert([payload]).select('*')

    // Keep the app usable until the hardening migration has been applied.
    if (
      result.error &&
      (result.error.code === 'PGRST204' || result.error.code === '42703') &&
      /anilist_id/i.test(result.error.message || '')
    ) {
      const legacyPayload = { ...payload }
      delete legacyPayload.anilist_id
      result = await supabase.from('anitracker_db').insert([legacyPayload]).select('*')
    }

    if (result.error) {
      if (result.error.code === '23505') {
        toast.error('This anime is already in your watchlist.')
      } else {
        toast.error(`Could not add anime: ${result.error.message}`)
      }
      return false
    }

    toast.success('Anime added successfully!')
    await fetchWatchlist()
    return true
  }

  async function removeFromWatchlist(id) {
    const { error } = await supabase.from('anitracker_db').delete().eq('id', id)

    if (error) {
      toast.error(`Could not remove anime: ${error.message}`)
      return false
    }

    items.value = items.value.filter((item) => item.id !== id)
    toast.success('Removed from watchlist')
    return true
  }

  async function updateStatus(id, status) {
    if (!WATCH_STATUSES.includes(status)) {
      toast.error('Please choose a valid category.')
      return false
    }

    const { error } = await supabase
      .from('anitracker_db')
      .update({ status })
      .eq('id', id)
      .select('*')

    if (error) {
      toast.error(`Could not update status: ${error.message}`)
      return false
    }

    const item = items.value.find((entry) => entry.id === id)
    if (item) item.status = status

    toast.success('Status updated successfully!')
    return true
  }

  return {
    items,
    loading,
    loaded,
    watched,
    watching,
    interested,
    stats,
    fetchWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    updateStatus,
  }
})
