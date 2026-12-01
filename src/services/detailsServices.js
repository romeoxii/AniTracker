import { ref } from 'vue'
import { useToastStore } from '../stores/toast'
import { getAnimePage } from './animeApi.js'

const createEmptyDetails = () => ({
	id: null,
	malId: null,
	title: '',
	title_english: '',
	title_japanese: '',
	titleEnglish: '',
	titleJapanese: '',
	image: '',
	poster: '',
	banner: '',
	synopsis: '',
	score: null,
	type: '',
	episodes: null,
	status: '',
	duration: '',
	aired: '',
	season: '',
	year: null,
	studios: [],
	themes: [],
	demographics: [],
	genres: [],
})

export const animeDetails = ref(createEmptyDetails())
export const detailsLoading = ref(false)
export const detailsError = ref('')

export const recommendations = ref([])
export const recommendationsLoading = ref(false)
export const recommendationsError = ref('')

let pageRequestId = 0

function getErrorMessage(error) {
	return error?.message || 'Something went wrong.'
}

export const fetchAnimePage = async (id) => {
	const requestId = ++pageRequestId

	detailsLoading.value = true
	detailsError.value = ''
	recommendationsLoading.value = true
	recommendationsError.value = ''
	animeDetails.value = createEmptyDetails()
	recommendations.value = []

	try {
		const page = await getAnimePage(id, { recommendationLimit: 12 })

		if (requestId !== pageRequestId) return

		animeDetails.value = page.details
		recommendations.value = page.recommendations
	} catch (error) {
		if (requestId !== pageRequestId) return

		const message = getErrorMessage(error)
		detailsError.value = message
		recommendationsError.value = message
		useToastStore().error(`Could not load anime details: ${message}`)
	} finally {
		if (requestId === pageRequestId) {
			detailsLoading.value = false
			recommendationsLoading.value = false
		}
	}
}
