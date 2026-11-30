import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '../lib/supabaseClient'

let authSubscription = null
let initPromise = null
let profilePromise = null

export const useAuthStore = defineStore('auth', () => {
	const user = ref(null)
	const profile = ref(null)
	const initialized = ref(false)
	const loading = ref(false)
	const error = ref(null)

	const isAuthenticated = computed(() => Boolean(user.value))
	const userId = computed(() => user.value?.id ?? null)
	const displayName = computed(() => profile.value?.name || user.value?.email || '')
	const avatarUrl = computed(() => profile.value?.avatar_url || '')

	async function fetchProfile() {
		if (!user.value) {
			profile.value = null
			return null
		}

		if (profilePromise) return profilePromise

		profilePromise = (async () => {
			const { data, error: profileError } = await supabase
				.from('profiles')
				.select('*')
				.eq('id', user.value.id)
				.maybeSingle()

			if (profileError) throw profileError

			profile.value = data
			return data
		})()

		try {
			return await profilePromise
		} finally {
			profilePromise = null
		}
	}

	function attachAuthListener() {
		if (authSubscription) return

		const { data } = supabase.auth.onAuthStateChange((_event, session) => {
			user.value = session?.user ?? null

			if (!user.value) {
				profile.value = null
				return
			}

			// Supabase warns against awaiting other Supabase calls inside this
			// callback, so defer the profile lookup to the next tick.
			setTimeout(() => {
				fetchProfile().catch((err) => {
					error.value = err.message
				})
			}, 0)
		})

		authSubscription = data.subscription
	}

	async function initialize() {
		if (initialized.value) return
		if (initPromise) return initPromise

		initPromise = (async () => {
			loading.value = true
			error.value = null

			try {
				attachAuthListener()

				const { data, error: sessionError } = await supabase.auth.getSession()
				if (sessionError) throw sessionError

				user.value = data?.session?.user ?? null
				if (user.value) {
					await fetchProfile().catch((err) => {
						error.value = err.message
					})
				}
			} catch (err) {
				error.value = err.message
			} finally {
				initialized.value = true
				loading.value = false
			}
		})()

		try {
			await initPromise
		} finally {
			initPromise = null
		}
	}

	async function signIn(email, password) {
		loading.value = true
		error.value = null

		try {
			const { data, error: authError } = await supabase.auth.signInWithPassword({
				email,
				password,
			})

			if (authError) throw authError

			user.value = data.user ?? null
			if (user.value) {
				await fetchProfile().catch((err) => {
					error.value = err.message
				})
			}

			return data
		} catch (err) {
			error.value = err.message
			throw err
		} finally {
			loading.value = false
		}
	}

	async function signUp(email, password) {
		loading.value = true
		error.value = null

		try {
			const { data, error: authError } = await supabase.auth.signUp({
				email,
				password,
			})

			if (authError) throw authError

			if (data.session) {
				user.value = data.user ?? null
				if (user.value) {
					await fetchProfile().catch((err) => {
						error.value = err.message
					})
				}
			}

			return {
				...data,
				needsEmailConfirmation: !data.session,
			}
		} catch (err) {
			error.value = err.message
			throw err
		} finally {
			loading.value = false
		}
	}

	async function signOut() {
		loading.value = true
		error.value = null

		try {
			const { error: signOutError } = await supabase.auth.signOut()
			if (signOutError) throw signOutError

			user.value = null
			profile.value = null
		} catch (err) {
			error.value = err.message
			throw err
		} finally {
			loading.value = false
		}
	}

	async function updateProfile(updates) {
		if (!user.value) throw new Error('You must be signed in to update your profile.')

		const { data, error: updateError } = await supabase
			.from('profiles')
			.update(updates)
			.eq('id', user.value.id)
			.select()
			.single()

		if (updateError) throw updateError

		profile.value = data
		return data
	}

	async function uploadAvatar(file) {
		if (!user.value) throw new Error('You must be signed in to upload an avatar.')

		const fileExt = file.name.split('.').pop()
		const filePath = `profiles/${user.value.id}.${fileExt}`

		await supabase.storage.from('avatars').remove([filePath])

		const { error: uploadError } = await supabase.storage
			.from('avatars')
			.upload(filePath, file, { contentType: file.type, upsert: true })

		if (uploadError) throw uploadError

		const { data, error: signedUrlError } = await supabase.storage
			.from('avatars')
			.createSignedUrl(filePath, 60 * 60 * 24 * 365)

		if (signedUrlError) throw signedUrlError

		await updateProfile({ avatar_url: data.signedUrl })
		return data.signedUrl
	}

	async function deleteAvatar() {
		const currentUrl = profile.value?.avatar_url
		if (!currentUrl || !user.value) return false

		const filePath = currentUrl.split('/avatars/')[1]?.split('?')[0]

		if (filePath) {
			const { error: storageError } = await supabase.storage
				.from('avatars')
				.remove([filePath])
			if (storageError) throw storageError
		}

		await updateProfile({ avatar_url: null })
		return true
	}

	return {
		user,
		profile,
		initialized,
		loading,
		error,
		isAuthenticated,
		userId,
		displayName,
		avatarUrl,
		initialize,
		fetchProfile,
		signIn,
		signUp,
		signOut,
		updateProfile,
		uploadAvatar,
		deleteAvatar,
	}
})
