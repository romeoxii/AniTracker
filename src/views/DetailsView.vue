<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import CategoryDropdown from '../components/CategoryDropdown.vue'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import { useWatchlistStore, WATCH_STATUSES } from '../stores/watchlist'
import {
  fetchAnimePage,
  animeDetails,
  detailsLoading,
  detailsError,
  recommendations,
  recommendationsLoading,
  recommendationsError,
} from '../services/detailsServices'

const route = useRoute()
const auth = useAuthStore()
const toast = useToastStore()
const watchlistStore = useWatchlistStore()
const statuses = WATCH_STATUSES

const isShown = ref(false)
const selectedStatus = ref('')
const addingToWatchlist = ref(false)
const updatingStatus = ref(false)

const normalizeTitle = (value) =>
  (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const existingEntry = computed(() => {
  const anilistId = Number(animeDetails.value.id)
  if (!Number.isInteger(anilistId) || anilistId <= 0) return null

  const byAnilistId = watchlistStore.items.find(
    (item) => Number(item.anilist_id) === anilistId,
  )
  if (byAnilistId) return byAnilistId

  // Best-effort fallback for rows saved before `anilist_id` existed.
  const titles = [animeDetails.value.titleEnglish, animeDetails.value.title]
    .map(normalizeTitle)
    .filter(Boolean)

  return (
    watchlistStore.items.find(
      (item) => item.anilist_id == null && titles.includes(normalizeTitle(item.title)),
    ) || null
  )
})

const isSummary = () => {
  isShown.value = !isShown.value
}

const loadDetails = () => {
  selectedStatus.value = ''
  fetchAnimePage(route.params.id)

  if (auth.isAuthenticated && !watchlistStore.loaded) {
    watchlistStore.fetchWatchlist()
  }
}

watch(() => route.params.id, loadDetails, { immediate: true })

const handleAddToWatchlist = async () => {
  if (!selectedStatus.value) {
    toast.error('Choose a category first.')
    return
  }

  addingToWatchlist.value = true

  try {
    const added = await watchlistStore.addToWatchlist(animeDetails.value, selectedStatus.value)
    if (added) selectedStatus.value = ''
  } finally {
    addingToWatchlist.value = false
  }
}

const handleUpdateStatus = async () => {
  if (!existingEntry.value || !selectedStatus.value) return

  updatingStatus.value = true

  try {
    const updated = await watchlistStore.updateStatus(existingEntry.value.id, selectedStatus.value)
    if (updated) selectedStatus.value = ''
  } finally {
    updatingStatus.value = false
  }
}
</script>

<template>
  <div class="w-full min-h-screen bg-black/90 text-[#EEEEEE]">
    <div class="flex flex-col justify-center">
      <template v-if="detailsLoading">
        <div class="md:h-[320px] h-[270px] w-full">
          <div class="h-full w-full animate-pulse bg-white/10"></div>
        </div>
        <div class="w-full min-h-[300px] flex justify-center">
          <div class="relative w-[25%] lg:flex items-center justify-center hidden">
            <div
              class="md:h-[300px] md:w-[200px] h-[200px] w-[150px] absolute lg:left-0 xl:left-[24%] 2xl:left-[27%] md:-top-[70px] hidden md:inline-block rounded-lg animate-pulse bg-white/10"
            ></div>
          </div>
          <div class="h-full md:w-[80%] w-full flex flex-col">
            <div class="lg:ml-10 flex items-center justify-center gap-3 py-5 md:justify-start">
              <div class="h-10 w-40 rounded animate-pulse bg-white/10"></div>
              <div class="h-10 w-40 rounded animate-pulse bg-white/10"></div>
            </div>
            <div
              class="flex flex-wrap items-center justify-center gap-2 px-4 pb-4 lg:justify-start lg:pl-10"
            >
              <div class="h-9 w-44 rounded-full animate-pulse bg-white/10"></div>
              <div class="h-9 w-32 rounded-full animate-pulse bg-white/10"></div>
            </div>
            <div class="xl:pl-10 md:flex w-full p-3 gap-10">
              <div class="md:w-[60%] w-full px-2 space-y-3">
                <div
                  v-for="index in 6"
                  :key="index"
                  class="h-3 rounded animate-pulse bg-white/10"
                  :class="index === 6 ? 'w-2/3' : 'w-full'"
                ></div>
              </div>
              <div class="flex flex-col lg:w-[20%] px-2 space-y-3">
                <div
                  v-for="index in 8"
                  :key="index"
                  class="h-3 rounded animate-pulse bg-white/10"
                  :class="index % 3 === 0 ? 'w-2/3' : 'w-full'"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <div
        v-else-if="detailsError"
        class="mx-4 mt-4 flex flex-col items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-8 text-center text-sm text-red-200"
      >
        <p>{{ detailsError }}</p>
        <button
          type="button"
          class="rounded-full border border-red-300/30 px-3 py-1 hover:bg-red-500/20"
          @click="loadDetails"
        >
          Retry
        </button>
      </div>

      <template v-else>
        <div class="md:h-[320px] h-[270px] w-full relative">
          <div class="h-full w-full bg-black/50 inset-0 absolute"></div>
          <img
            v-if="animeDetails.poster"
            :src="animeDetails.poster"
            alt="anime poster"
            class="h-full w-full"
          />
          <div v-else class="h-full w-full flex items-center justify-center bg-white/10">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="40"
              height="40"
              viewBox="0 0 24 24"
              class="text-white/40"
              aria-hidden="true"
            >
              <path
                fill="none"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
                d="M4 5h16v14H4zM4 15l4.5-4.5L13 15l2.5-2.5L20 17M15.5 9.5h.01"
              />
            </svg>
          </div>

          <div
            class="absolute inset-0 left-1 top-1/5 lg:hidden flex flex-col justify-center items-center space-y-1 h-[170px] z-20"
          >
            <img
              v-if="animeDetails.poster"
              :src="animeDetails.poster"
              alt=""
              class="h-full w-[130px]"
            />
            <div v-else class="h-full w-[130px] flex items-center justify-center bg-white/10">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                class="text-white/40"
                aria-hidden="true"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                  d="M4 5h16v14H4zM4 15l4.5-4.5L13 15l2.5-2.5L20 17M15.5 9.5h.01"
                />
              </svg>
            </div>
            <p class="text-xl">{{ animeDetails.title_english }}</p>
            <p>{{ animeDetails.title }}</p>
          </div>
          <div class="w-full">
            <div
              class="absolute lg:bottom-[30px] lg:left-[25%] md:left-[30%] xl:pl-10 md:bottom-[30px] hidden lg:block"
            >
              <p class="text-2xl">{{ animeDetails.title_english }}</p>
              <p>{{ animeDetails.title }}</p>
            </div>
          </div>
        </div>
        <div class="w-full min-h-[300px] flex justify-center">
          <div class="relative w-[25%] lg:flex items-center justify-center hidden">
            <img
              v-if="animeDetails.poster"
              :src="animeDetails.poster"
              alt="anime poster"
              class="md:h-[300px] md:w-[200px] h-[200px] w-[150px] absolute lg:left-0 xl:left-[24%] 2xl:left-[27%] md:-top-[70px] hidden md:inline-block rounded-lg"
            />
            <div
              v-else
              class="md:h-[300px] md:w-[200px] h-[200px] w-[150px] absolute lg:left-0 xl:left-[24%] 2xl:left-[27%] md:-top-[70px] hidden md:flex items-center justify-center rounded-lg bg-white/10"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                class="text-white/40"
                aria-hidden="true"
              >
                <path
                  fill="none"
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="1.5"
                  d="M4 5h16v14H4zM4 15l4.5-4.5L13 15l2.5-2.5L20 17M15.5 9.5h.01"
                />
              </svg>
            </div>
          </div>
          <div class="h-full md:w-[80%] w-full flex flex-col">
            <ul class="lg:ml-10 flex items-center justify-center md:justify-start">
              <li
                class="px-3 py-5 min-w-40 text-center md:text-lg text-sm leading-8"
                @click="isSummary"
                :class="isShown == false ? 'border-b border-white' : 'border-0'"
              >
                Summary
              </li>
              <li
                class="px-3 py-5 min-w-40 text-center md:text-lg text-sm leading-8"
                @click="isSummary"
                :class="isShown == true ? 'border-b border-white' : 'border-0'"
              >
                Recommendations
              </li>
            </ul>

            <div
              class="flex flex-wrap items-center justify-center gap-2 px-4 pb-4 lg:justify-start lg:pl-10"
            >
              <RouterLink
                v-if="!auth.isAuthenticated"
                :to="{ name: 'Auth', query: { redirect: route.fullPath } }"
                class="rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
              >
                Sign in to add to watchlist
              </RouterLink>

              <template v-else-if="existingEntry">
                <span
                  class="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-sm text-emerald-200"
                >
                  In your watchlist · {{ existingEntry.status || 'Uncategorized' }}
                </span>
                <CategoryDropdown
                  v-model="selectedStatus"
                  :options="statuses"
                  placeholder="Change status"
                />
                <button
                  type="button"
                  class="rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                  :disabled="updatingStatus || !selectedStatus"
                  @click="handleUpdateStatus"
                >
                  {{ updatingStatus ? 'Updating...' : 'Update status' }}
                </button>
                <RouterLink
                  :to="{ name: 'Watchlist' }"
                  class="rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
                >
                  View watchlist
                </RouterLink>
              </template>

              <template v-else>
                <CategoryDropdown
                  v-model="selectedStatus"
                  :options="statuses"
                  placeholder="Select category"
                />
                <button
                  type="button"
                  class="rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                  :disabled="addingToWatchlist || !selectedStatus || !animeDetails.id"
                  @click="handleAddToWatchlist"
                >
                  {{ addingToWatchlist ? 'Adding...' : 'Add to watchlist' }}
                </button>
              </template>
            </div>

            <div class="xl:pl-10 md:flex w-full p-3 space-x-10" v-show="isShown == false">
              <div class="md:w-[60%] w-full leading-7 px-2">
                <p class="w-full">{{ animeDetails.synopsis }}</p>
              </div>
              <div class="flex flex-col lg:w-[20%]">
                <hr class="mb-5 text-white/10" />
                <p id="details">
                  Japanese: <span>{{ animeDetails.title_japanese }}</span>
                </p>
                <p id="details">
                  Type: <span>{{ animeDetails.type }}</span>
                </p>
                <p id="details">
                  Episodes: <span>{{ animeDetails.episodes }}</span>
                </p>
                <p id="details">
                  Status: <span>{{ animeDetails.status }}</span>
                </p>
                <p id="details">
                  Duration <span>{{ animeDetails.duration }}</span>
                </p>
                <p id="details">
                  Aired: <span>{{ animeDetails.aired }}</span>
                </p>
                <p id="details">
                  Season: <span>{{ animeDetails.season }}</span>
                </p>
                <p id="details" v-for="(studio, index) in animeDetails.studios" :key="index">
                  studio: <span>{{ studio }}</span>
                </p>
                <p id="details">
                  Themes: <span>{{ animeDetails.themes.join(', ') || 'none' }}</span>
                </p>
                <p id="details">
                  Demogaphic: <span>{{ animeDetails.demographics.join(', ') || 'none' }}</span>
                </p>
                <hr class="mt-5 text-white/10" />
                <ul class="flex flex-wrap items-center space-x-3">
                  <li
                    v-for="item in animeDetails.genres"
                    :key="item.name"
                    class="py-1 px-4 text-sm mt-3 bg-[#333]"
                  >
                    <a :href="item.url || '#'" target="_blank" rel="noreferrer">{{ item.name }}</a>
                  </li>
                </ul>
              </div>
            </div>

            <section id="recommendations" v-show="isShown == true" class="flex px-2 justify-center">
              <div class="mt-4 mb-8">
                <div class="p-2 mb-4 w-52 text-center">
                  <h3 class="p-2">Anime you might like</h3>
                  <hr />
                </div>
                <div
                  v-if="recommendationsLoading"
                  class="grid lg:grid-cols-5 md:grid-cols-3 grid-cols-2 gap-3"
                >
                  <div
                    v-for="index in 5"
                    :key="index"
                    class="flex flex-col items-center justify-center cards md:w-[140px] p-2 animate-pulse"
                  >
                    <div class="h-[200px] w-full rounded-3xl bg-white/10"></div>
                    <div class="mt-3 h-3 w-3/4 rounded bg-white/10"></div>
                  </div>
                </div>
                <div
                  v-else-if="recommendationsError"
                  class="flex flex-col items-center gap-3 py-6 text-sm text-red-200"
                >
                  <p>{{ recommendationsError }}</p>
                  <button
                    type="button"
                    class="rounded-full border border-red-300/30 px-3 py-1 hover:bg-red-500/20"
                    @click="loadDetails"
                  >
                    Retry
                  </button>
                </div>
                <div
                  v-else-if="recommendations.length"
                  class="grid lg:grid-cols-5 md:grid-cols-3 grid-cols-2 gap-3"
                >
                  <RouterLink
                    v-for="rec in recommendations"
                    :key="rec.id"
                    :to="{ name: 'Details', params: { id: rec.id } }"
                    class="flex flex-col items-center justify-center cards md:w-[140px] p-2 transition-transform duration-300 hover:-translate-y-1"
                  >
                    <img
                      v-if="rec.image"
                      :src="rec.image"
                      :alt="rec.title"
                      class="rounded-3xl h-[200px] w-full object-cover"
                    />
                    <div
                      v-else
                      class="rounded-3xl h-[200px] w-full flex items-center justify-center bg-white/10"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="28"
                        height="28"
                        viewBox="0 0 24 24"
                        class="text-white/40"
                        aria-hidden="true"
                      >
                        <path
                          fill="none"
                          stroke="currentColor"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="1.5"
                          d="M4 5h16v14H4zM4 15l4.5-4.5L13 15l2.5-2.5L20 17M15.5 9.5h.01"
                        />
                      </svg>
                    </div>
                    <p class="text-sm p-2">
                      {{
                        rec.title && rec.title.length > 30
                          ? rec.title.slice(0, 30) + '...'
                          : rec.title || 'No title'
                      }}
                    </p>
                  </RouterLink>
                </div>
                <p v-else>No recommendations available.</p>
              </div>
            </section>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
li:hover {
  cursor: pointer;
}

span {
  font-size: x-small;
  font-weight: 300;
}

.cards {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
}
</style>
