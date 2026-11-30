<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import { useToastStore } from '../stores/toast'

import ProfileIcon from '/public/icons/ProfileIcon.vue'
import LogoutIcon from '/public/icons/LogoutIcon.vue'

const props = defineProps({
	open: {
		type: Boolean,
		default: false,
	},
})

const emit = defineEmits(['close'])

const auth = useAuthStore()
const ui = useUiStore()
const toast = useToastStore()
const router = useRouter()

const { isAuthenticated, avatarUrl, displayName } = storeToRefs(auth)

const panelRef = ref(null)
const closeButtonRef = ref(null)
let previousOverflow = ''
let bodyLocked = false

const close = () => {
	emit('close')
}

const openSearch = () => {
	emit('close', { restoreFocus: false })
	ui.openSearch()
}

const handleLogout = async () => {
	emit('close')

	try {
		await auth.signOut()
		await router.push('/auth')
	} catch (err) {
		toast.error(err.message || 'Logout failed')
	}
}

const trapFocus = (event) => {
	if (event.key !== 'Tab' || !panelRef.value) return

	const focusable = Array.from(
		panelRef.value.querySelectorAll(
			'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
		),
	).filter((element) => element.offsetParent !== null)

	if (focusable.length === 0) return

	const first = focusable[0]
	const last = focusable[focusable.length - 1]

	if (event.shiftKey && document.activeElement === first) {
		event.preventDefault()
		last.focus()
	} else if (!event.shiftKey && document.activeElement === last) {
		event.preventDefault()
		first.focus()
	}
}

watch(
	() => props.open,
	async (open) => {
		if (open) {
			if (!bodyLocked) {
				previousOverflow = document.body.style.overflow
				document.body.style.overflow = 'hidden'
				bodyLocked = true
			}
			await nextTick()
			closeButtonRef.value?.focus()
		} else if (bodyLocked) {
			document.body.style.overflow = previousOverflow
			bodyLocked = false
		}
	},
	{ immediate: true },
)

onBeforeUnmount(() => {
	if (bodyLocked) {
		document.body.style.overflow = previousOverflow
		bodyLocked = false
	}
})
</script>

<template>
	<Teleport to="body">
		<Transition name="mobile-backdrop">
			<div
				v-if="open"
				class="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
				aria-hidden="true"
				@click="close"
			></div>
		</Transition>

		<Transition name="mobile-panel">
			<aside
				v-if="open"
				id="mobile-navigation"
				ref="panelRef"
				class="mobile-panel fixed top-0 right-0 z-50 h-dvh w-[min(20rem,85vw)] md:hidden flex flex-col p-6 text-gray-200 shadow-2xl"
				role="dialog"
				aria-modal="true"
				aria-labelledby="mobile-nav-title"
				@keydown="trapFocus"
			>
				<div class="flex items-center justify-between">
					<p id="mobile-nav-title" class="logo text-2xl font-bold">AniTracker</p>
					<button
						ref="closeButtonRef"
						type="button"
						class="p-2 rounded-full hover:bg-white/10"
						aria-label="Close navigation menu"
						@click="close"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="24"
							height="24"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path
								fill="none"
								stroke="currentColor"
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M18 6L6 18M6 6l12 12"
							/>
						</svg>
					</button>
				</div>

				<div
					v-if="isAuthenticated"
					class="mt-8 flex items-center gap-3 rounded-2xl bg-white/5 p-3"
				>
					<img
						v-if="avatarUrl"
						:src="avatarUrl"
						alt="User avatar"
						class="h-12 w-12 rounded-full object-cover"
					/>
					<div
						v-else
						class="h-12 w-12 rounded-full bg-white/10 flex items-center justify-center"
					>
						<ProfileIcon class="h-7 w-7" />
					</div>
					<div class="min-w-0">
						<p class="truncate font-medium">{{ displayName }}</p>
						<p class="truncate text-xs text-gray-400">{{ auth.user?.email }}</p>
					</div>
				</div>

				<nav class="mt-6 flex flex-col gap-1" aria-label="Mobile navigation">
					<RouterLink
						to="/"
						class="rounded-2xl px-4 py-3 hover:bg-white/10 transition-colors"
						active-class="bg-white/10"
						exact-active-class="bg-white/10"
						@click="close"
					>
						Home
					</RouterLink>
					<button
						type="button"
						class="rounded-2xl px-4 py-3 text-left hover:bg-white/10 transition-colors"
						@click="openSearch"
					>
						Search
					</button>
					<RouterLink
						to="/watchlist"
						class="rounded-2xl px-4 py-3 hover:bg-white/10 transition-colors"
						active-class="bg-white/10"
						@click="close"
					>
						Watchlist
					</RouterLink>
					<template v-if="isAuthenticated">
						<RouterLink
							to="/profile"
							class="rounded-2xl px-4 py-3 hover:bg-white/10 transition-colors"
							active-class="bg-white/10"
							@click="close"
						>
							Profile
						</RouterLink>
						<RouterLink
							to="/settings"
							class="rounded-2xl px-4 py-3 hover:bg-white/10 transition-colors"
							active-class="bg-white/10"
							@click="close"
						>
							Settings
						</RouterLink>
					</template>
				</nav>

				<div class="mt-auto border-t border-white/10 pt-6">
					<button
						v-if="isAuthenticated"
						type="button"
						class="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-red-300 hover:bg-red-500/10 transition-colors"
						@click="handleLogout"
					>
						<span>Logout</span>
						<LogoutIcon class="h-5 w-5" />
					</button>
					<RouterLink
						v-else
						to="/auth"
						class="flex items-center justify-between rounded-2xl px-4 py-3 hover:bg-white/10 transition-colors"
						@click="close"
					>
						<span>Login / Signup</span>
					</RouterLink>
				</div>
			</aside>
		</Transition>
	</Teleport>
</template>

<style scoped>
.mobile-panel {
	background: linear-gradient(135deg, #0a0e27 0%, #1a1d3a 50%, #2d1b4e 100%);
}

.logo {
	font-weight: 700;
	background: linear-gradient(45deg, #ff6b6b, #4ecdc4);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
	background-clip: text;
}

.mobile-backdrop-enter-active,
.mobile-backdrop-leave-active {
	transition: opacity 0.3s ease;
}

.mobile-backdrop-enter-from,
.mobile-backdrop-leave-to {
	opacity: 0;
}

.mobile-panel-enter-active,
.mobile-panel-leave-active {
	transition: transform 0.3s ease;
}

.mobile-panel-enter-from,
.mobile-panel-leave-to {
	transform: translateX(100%);
}
</style>
