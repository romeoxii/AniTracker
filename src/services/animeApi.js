const ANILIST_ENDPOINT = 'https://graphql.anilist.co'
const CACHE_TTL = 5 * 60 * 1000
const MAX_CACHE_ENTRIES = 100

const DEMOGRAPHIC_TAGS = new Set(['Shounen', 'Shoujo', 'Seinen', 'Josei', 'Kids'])

const TYPE_LABELS = {
	TV: 'TV',
	TV_SHORT: 'TV Short',
	MOVIE: 'Movie',
	SPECIAL: 'Special',
	OVA: 'OVA',
	ONA: 'ONA',
	MUSIC: 'Music',
}

const STATUS_LABELS = {
	RELEASING: 'Currently Airing',
	FINISHED: 'Finished Airing',
	NOT_YET_RELEASED: 'Not Yet Aired',
	CANCELLED: 'Cancelled',
	HIATUS: 'On Hiatus',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const ANIME_FIELDS = `
  id
  idMal
  isAdult
  title {
    romaji
    english
    native
    userPreferred
  }
  coverImage {
    extraLarge
    large
    color
  }
  bannerImage
  description(asHtml: false)
  averageScore
  format
  episodes
  status
  duration
  season
  seasonYear
  startDate {
    year
    month
    day
  }
  endDate {
    year
    month
    day
  }
  studios(isMain: true) {
    nodes {
      name
    }
  }
  genres
  tags {
    name
    rank
    isMediaSpoiler
  }
`

const SEARCH_QUERY = `
  query SearchAnime($search: String, $page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      media(type: ANIME, search: $search, sort: POPULARITY_DESC, isAdult: false) {
        ${ANIME_FIELDS}
      }
    }
  }
`

const TRENDING_QUERY = `
  query TrendingAnime($page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
        ${ANIME_FIELDS}
      }
    }
  }
`

const DETAILS_QUERY = `
  query AnimeDetails($id: Int) {
    Media(id: $id, type: ANIME) {
      ${ANIME_FIELDS}
    }
  }
`

const ANIME_PAGE_QUERY = `
  query AnimePage($id: Int, $perPage: Int) {
    Media(id: $id, type: ANIME) {
      ${ANIME_FIELDS}
      recommendations(sort: RATING_DESC, perPage: $perPage) {
        nodes {
          mediaRecommendation {
            ${ANIME_FIELDS}
          }
        }
      }
    }
  }
`

const RECOMMENDATIONS_QUERY = `
  query AnimeRecommendations($id: Int, $perPage: Int) {
    Media(id: $id, type: ANIME) {
      recommendations(sort: RATING_DESC, perPage: $perPage) {
        nodes {
          mediaRecommendation {
            ${ANIME_FIELDS}
          }
        }
      }
    }
  }
`

const cache = new Map()
let lastRequestAt = 0
let requestChain = Promise.resolve()
let requestInterval = 350

function createAbortError() {
	const error = new Error('Request aborted')
	error.name = 'AbortError'
	return error
}

function sleep(ms, signal) {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(createAbortError())
			return
		}

		let timer = null

		const onAbort = () => {
			clearTimeout(timer)
			signal.removeEventListener('abort', onAbort)
			reject(createAbortError())
		}

		timer = setTimeout(() => {
			signal?.removeEventListener('abort', onAbort)
			resolve()
		}, ms)

		signal?.addEventListener('abort', onAbort, { once: true })
	})
}

function readCache(key) {
	const entry = cache.get(key)

	if (!entry) return undefined

	if (entry.expiresAt <= Date.now()) {
		cache.delete(key)
		return undefined
	}

	// Refresh insertion order so the oldest entries are evicted first.
	cache.delete(key)
	cache.set(key, entry)

	return entry.value
}

function writeCache(key, value) {
	if (cache.size >= MAX_CACHE_ENTRIES) {
		const oldestKey = cache.keys().next().value
		cache.delete(oldestKey)
	}

	cache.set(key, {
		value,
		expiresAt: Date.now() + CACHE_TTL,
	})
}

function enqueue(task, signal) {
	if (signal?.aborted) return Promise.reject(createAbortError())

	const run = requestChain.then(async () => {
		if (signal?.aborted) throw createAbortError()

		const wait = Math.max(0, requestInterval - (Date.now() - lastRequestAt))
		if (wait > 0) await sleep(wait, signal)

		if (signal?.aborted) throw createAbortError()

		lastRequestAt = Date.now()
		return task()
	})

	// Keep the queue alive even when a request fails or is aborted.
	requestChain = run.then(
		() => undefined,
		() => undefined,
	)

	return run
}

async function fetchGraphQL(query, variables, signal) {
	const response = await fetch(ANILIST_ENDPOINT, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: JSON.stringify({ query, variables }),
		signal,
	})

	let payload = null

	try {
		payload = await response.json()
	} catch {
		// AniList occasionally returns an empty body on upstream failures.
	}

	const rateLimit = Number(response.headers.get('x-ratelimit-limit'))
	if (Number.isFinite(rateLimit) && rateLimit > 0) {
		// Follow AniList's advertised limit, including temporary degradations.
		requestInterval = Math.ceil(60000 / rateLimit) + 100
	}

	if (response.status === 429) {
		throw new Error('AniList rate limit reached. Please try again in a moment.')
	}

	if (!response.ok || payload?.errors?.length) {
		throw new Error(
			payload?.errors?.[0]?.message || `AniList request failed (${response.status})`,
		)
	}

	return payload?.data ?? null
}

function stripHtml(value) {
	if (!value) return ''

	return value
		.replace(/<br\s*\/?>/gi, '\n')
		.replace(/<[^>]*>/g, '')
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&')
		.replace(/\n{3,}/g, '\n\n')
		.trim()
}

function formatDate(date) {
	if (!date) return ''

	const { year, month, day } = date

	if (!year) return ''
	if (!month) return String(year)
	if (!day) return `${MONTHS[month - 1]} ${year}`
	return `${MONTHS[month - 1]} ${day}, ${year}`
}

function formatAired(startDate, endDate) {
	const start = formatDate(startDate)
	const end = formatDate(endDate)

	if (!start) return ''
	if (!end || start === end) return start

	return `${start} to ${end}`
}

function formatSeason(season, year) {
	if (!season && !year) return ''

	const seasonLabel = season ? season.charAt(0) + season.slice(1).toLowerCase() : ''
	return [seasonLabel, year].filter(Boolean).join(' ')
}

function formatScore(averageScore) {
	if (typeof averageScore !== 'number') return null
	return Math.round((averageScore / 10) * 10) / 10
}

function formatGenres(genres) {
	return (genres || []).map((name) => ({
		name,
		url: `https://anilist.co/search/anime?genres=${encodeURIComponent(name)}`,
	}))
}

export function normalizeAnime(media) {
	if (!media) return null

	const title = media.title || {}
	const titleEnglish = title.english || title.romaji || title.userPreferred || 'Untitled'
	const image = media.coverImage?.extraLarge || media.coverImage?.large || ''

	const tags = (media.tags || []).filter(
		(tag) => !tag.isMediaSpoiler && typeof tag.rank === 'number' && tag.rank >= 40,
	)
	const demographics = tags.filter((tag) => DEMOGRAPHIC_TAGS.has(tag.name)).map((tag) => tag.name)
	const themes = tags
		.filter((tag) => !DEMOGRAPHIC_TAGS.has(tag.name))
		.slice(0, 6)
		.map((tag) => tag.name)

	return {
		id: media.id,
		malId: media.idMal ?? null,
		isAdult: Boolean(media.isAdult),
		title: title.userPreferred || titleEnglish,
		titleEnglish,
		titleJapanese: title.native || '',
		// Keep the older field names so existing detail views keep working.
		title_english: titleEnglish,
		title_japanese: title.native || '',
		image,
		poster: image,
		banner: media.bannerImage || image,
		synopsis: stripHtml(media.description) || 'No synopsis available.',
		score: formatScore(media.averageScore),
		type: TYPE_LABELS[media.format] || media.format || '',
		episodes: media.episodes ?? null,
		status: STATUS_LABELS[media.status] || media.status || '',
		duration: media.duration ? `${media.duration} min` : '',
		aired: formatAired(media.startDate, media.endDate),
		season: formatSeason(media.season, media.seasonYear),
		year: media.seasonYear ?? media.startDate?.year ?? null,
		studios: (media.studios?.nodes || []).map((studio) => studio.name).filter(Boolean),
		genres: formatGenres(media.genres),
		themes,
		demographics,
	}
}

function normalizeRecommendationNodes(nodes) {
	const seen = new Set()

	return (nodes || [])
		.map((recommendation) => recommendation?.mediaRecommendation)
		.filter((media) => {
			if (!media || media.isAdult || seen.has(media.id)) return false
			seen.add(media.id)
			return true
		})
		.map(normalizeAnime)
}

export async function searchAnime(query, { limit = 20, signal } = {}) {
	const search = query.trim()
	if (!search) return []

	const cacheKey = `search:${search.toLowerCase()}:${limit}`
	const cached = readCache(cacheKey)
	if (cached) return cached

	const data = await enqueue(
		() => fetchGraphQL(SEARCH_QUERY, { search, page: 1, perPage: limit }, signal),
		signal,
	)

	const results = (data?.Page?.media || []).filter(Boolean).map(normalizeAnime)
	writeCache(cacheKey, results)
	return results
}

export async function getTrendingAnime({ limit = 20, signal } = {}) {
	const cacheKey = `trending:${limit}`
	const cached = readCache(cacheKey)
	if (cached) return cached

	const data = await enqueue(
		() => fetchGraphQL(TRENDING_QUERY, { page: 1, perPage: limit }, signal),
		signal,
	)

	const results = (data?.Page?.media || []).filter(Boolean).map(normalizeAnime)
	writeCache(cacheKey, results)
	return results
}

export async function getAnimeDetails(id, { signal } = {}) {
	const numericId = Number(id)

	if (!Number.isInteger(numericId) || numericId <= 0) {
		throw new Error('Invalid anime id.')
	}

	const cacheKey = `details:${numericId}`
	const cached = readCache(cacheKey)
	if (cached) return cached

	const data = await enqueue(() => fetchGraphQL(DETAILS_QUERY, { id: numericId }, signal), signal)

	if (!data?.Media) throw new Error('Anime not found.')

	const details = normalizeAnime(data.Media)
	writeCache(cacheKey, details)
	return details
}

export async function getAnimeRecommendations(id, { limit = 12, signal } = {}) {
	const numericId = Number(id)

	if (!Number.isInteger(numericId) || numericId <= 0) {
		throw new Error('Invalid anime id.')
	}

	const cacheKey = `recommendations:${numericId}:${limit}`
	const cached = readCache(cacheKey)
	if (cached) return cached

	const data = await enqueue(
		() => fetchGraphQL(RECOMMENDATIONS_QUERY, { id: numericId, perPage: limit }, signal),
		signal,
	)

	const results = normalizeRecommendationNodes(data?.Media?.recommendations?.nodes)

	writeCache(cacheKey, results)
	return results
}

export async function getAnimePage(id, { recommendationLimit = 12, signal } = {}) {
	const numericId = Number(id)

	if (!Number.isInteger(numericId) || numericId <= 0) {
		throw new Error('Invalid anime id.')
	}

	const cacheKey = `page:${numericId}:${recommendationLimit}`
	const cached = readCache(cacheKey)
	if (cached) return cached

	const data = await enqueue(
		() =>
			fetchGraphQL(ANIME_PAGE_QUERY, { id: numericId, perPage: recommendationLimit }, signal),
		signal,
	)

	if (!data?.Media) throw new Error('Anime not found.')

	const details = normalizeAnime(data.Media)
	const recommendations = normalizeRecommendationNodes(data.Media.recommendations?.nodes)
	const page = { details, recommendations }

	writeCache(`details:${numericId}`, details)
	writeCache(`recommendations:${numericId}:${recommendationLimit}`, recommendations)
	writeCache(cacheKey, page)

	return page
}
