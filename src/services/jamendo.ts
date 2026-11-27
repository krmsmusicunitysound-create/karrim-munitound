import { JAMENDO_API_URL, JAMENDO_CLIENT_ID } from './apiConfig'
import type {
  JamendoAlbum,
  JamendoArtist,
  JamendoCacheEntry,
  JamendoErrorKind,
} from '../types/jamendo'
import type { Track } from '../types/track'

const CACHE_DURATION = 10 * 60 * 1000
const RESULT_LIMIT = '30'
const UNAVAILABLE_TRACKS_KEY = 'karrim-jamendo-unavailable-tracks'

export class JamendoServiceError extends Error {
  readonly kind: JamendoErrorKind

  constructor(
    message: string,
    kind: JamendoErrorKind,
  ) {
    super(message)
    this.name = 'JamendoServiceError'
    this.kind = kind
  }
}

const resultCache = new Map<string, JamendoCacheEntry>()
const pendingRequests = new Map<string, Promise<unknown[]>>()
function readUnavailableTrackIds() {
  if (typeof sessionStorage === 'undefined') return new Set<string>()
  let saved: string | null
  try {
    saved = sessionStorage.getItem(UNAVAILABLE_TRACKS_KEY)
  } catch (error) {
    console.warn('Daftar sesi lagu Jamendo tidak dapat dibaca.', error)
    return new Set<string>()
  }
  if (!saved) return new Set<string>()

  try {
    const parsed: unknown = JSON.parse(saved)
    if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) {
      return new Set(parsed)
    }
    console.warn('Daftar lagu Jamendo yang gagal diputar tidak valid; daftar sesi direset.')
  } catch (error) {
    console.warn('Daftar lagu Jamendo yang gagal diputar tidak dapat dibaca; daftar sesi direset.', error)
  }
  try {
    sessionStorage.removeItem(UNAVAILABLE_TRACKS_KEY)
  } catch (error) {
    console.warn('Daftar sesi lagu Jamendo yang tidak valid tidak dapat dihapus.', error)
  }
  return new Set<string>()
}

const unavailableTrackIds = readUnavailableTrackIds()
const unavailableTrackListeners = new Set<() => void>()
let unavailableTrackVersion = 0

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function stringValue(value: unknown) {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

function numberValue(value: unknown) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function getStreamUrl(value: unknown) {
  const audioUrl = stringValue(value).trim()
  if (!audioUrl) return ''

  try {
    const url = new URL(audioUrl)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : ''
  } catch {
    return ''
  }
}

function parseResults(payload: unknown) {
  if (!isRecord(payload) || !isRecord(payload.headers) || !Array.isArray(payload.results)) {
    throw new JamendoServiceError('Respons Jamendo tidak memiliki format yang dikenali.', 'api')
  }

  const { headers } = payload
  const status = stringValue(headers.status).toLowerCase()
  const code = headers.code
  if ((status && status !== 'success') || (code !== undefined && Number(code) !== 0)) {
    const message =
      stringValue(headers.error_message) ||
      stringValue(headers.message) ||
      'Jamendo menolak permintaan.'
    if (/client[\s_-]*id/i.test(message)) {
      throw new JamendoServiceError(
        'Client ID Jamendo tidak valid atau ditolak. Periksa VITE_JAMENDO_CLIENT_ID di file .env.',
        'configuration',
      )
    }
    throw new JamendoServiceError(message, 'api')
  }

  return payload.results
}

async function requestResults(
  endpoint: string,
  parameters: Record<string, string>,
  withAudioFormat = false,
) {
  const clientId = JAMENDO_CLIENT_ID?.trim()
  if (!clientId) {
    throw new JamendoServiceError(
      'Client ID Jamendo belum diisi. Isi VITE_JAMENDO_CLIENT_ID di file .env, lalu mulai ulang server development.',
      'configuration',
    )
  }

  const url = new URL(`${JAMENDO_API_URL}${endpoint}/`)
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('format', 'json')
  url.searchParams.set('limit', RESULT_LIMIT)
  if (withAudioFormat) url.searchParams.set('audioformat', 'mp32')
  Object.entries(parameters).forEach(([name, value]) => url.searchParams.set(name, value))
  const cacheKey = url.toString()

  const now = Date.now()
  for (const [key, entry] of resultCache) {
    if (entry.expiresAt <= now) resultCache.delete(key)
  }
  const cached = resultCache.get(cacheKey)
  if (cached) return cached.results

  const pendingRequest = pendingRequests.get(cacheKey)
  if (pendingRequest) return pendingRequest

  const request = (async () => {
    let response: Response
    try {
      response = await fetch(cacheKey)
    } catch (error) {
      if (error instanceof TypeError) {
        throw new JamendoServiceError(
          'Tidak dapat terhubung ke Jamendo. Periksa koneksi internet dan pengaturan jaringan.',
          'network',
        )
      }
      throw error
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new JamendoServiceError(
          'Client ID Jamendo tidak valid atau ditolak. Periksa VITE_JAMENDO_CLIENT_ID di file .env.',
          'configuration',
        )
      }
      throw new JamendoServiceError(
        `Jamendo mengembalikan HTTP ${response.status}. Coba lagi beberapa saat.`,
        'api',
      )
    }

    let payload: unknown
    try {
      payload = await response.json()
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new JamendoServiceError('Respons Jamendo bukan JSON yang valid.', 'api')
      }
      throw error
    }

    const results = parseResults(payload)
    resultCache.set(cacheKey, { expiresAt: Date.now() + CACHE_DURATION, results })
    return results
  })()

  pendingRequests.set(cacheKey, request)
  try {
    return await request
  } finally {
    if (pendingRequests.get(cacheKey) === request) pendingRequests.delete(cacheKey)
  }
}

function mapTrack(value: unknown, defaultArtist?: JamendoArtist): Track | null {
  if (!isRecord(value)) return null

  const id = stringValue(value.id)
  const title = stringValue(value.name)
  const audioUrl = getStreamUrl(value.audio)
  if (!id || !title || !audioUrl || unavailableTrackIds.has(id)) return null

  const artistId = stringValue(value.artist_id) || defaultArtist?.id || ''
  const albumId = stringValue(value.album_id)
  return {
    id,
    ...(artistId ? { artistId } : {}),
    ...(albumId ? { albumId } : {}),
    title,
    artist: stringValue(value.artist_name) || defaultArtist?.name || 'Artis tidak diketahui',
    album: stringValue(value.album_name) || 'Single',
    cover: stringValue(value.album_image) || stringValue(value.image) || '/favicon.svg',
    duration: numberValue(value.duration),
    audioUrl,
    source: 'jamendo',
  }
}

export function markTrackUnstreamable(trackId: string) {
  if (!trackId || unavailableTrackIds.has(trackId)) return
  unavailableTrackIds.add(trackId)
  unavailableTrackVersion += 1
  unavailableTrackListeners.forEach((listener) => listener())
  try {
    sessionStorage.setItem(UNAVAILABLE_TRACKS_KEY, JSON.stringify([...unavailableTrackIds]))
  } catch (error) {
    console.warn('Daftar sesi lagu Jamendo tidak dapat disimpan.', error)
  }
}

export function isTrackUnstreamable(trackId: string) {
  return unavailableTrackIds.has(trackId)
}

export function subscribeToUnstreamableTracks(listener: () => void) {
  unavailableTrackListeners.add(listener)
  return () => unavailableTrackListeners.delete(listener)
}

export function getUnstreamableTrackVersion() {
  return unavailableTrackVersion
}

function mapArtist(value: unknown): JamendoArtist | null {
  if (!isRecord(value)) return null
  const id = stringValue(value.id)
  const name = stringValue(value.name)
  if (!id || !name) return null
  return {
    id,
    name,
    image: stringValue(value.image) || '/favicon.svg',
  }
}

function mapAlbum(value: unknown): JamendoAlbum | null {
  if (!isRecord(value)) return null
  const id = stringValue(value.id)
  const name = stringValue(value.name)
  if (!id || !name) return null
  return {
    id,
    name,
    artistId: stringValue(value.artist_id),
    artistName: stringValue(value.artist_name) || 'Artis tidak diketahui',
    cover: stringValue(value.image) || '/favicon.svg',
    releaseDate: stringValue(value.releasedate),
    trackCount: numberValue(value.tracks ?? value.track_count),
  }
}

function mapResults<T>(results: unknown[], mapper: (value: unknown) => T | null) {
  return results.map(mapper).filter((item): item is T => item !== null)
}

async function getTracks(parameters: Record<string, string> = {}) {
  const results = await requestResults('tracks', parameters, true)
  return mapResults(results, mapTrack)
}

export async function getPopular() {
  return getTracks({ order: 'popularity_total' })
}

export async function getNewReleases() {
  return getTracks({ order: 'releasedate_desc' })
}

export async function getByGenre(tag: string) {
  const genre = tag.trim()
  return genre ? getTracks({ tags: genre, order: 'popularity_total' }) : []
}

export async function searchTracks(query: string) {
  const search = query.trim()
  return search ? getTracks({ search }) : []
}

export async function searchArtists(query: string) {
  const search = query.trim()
  if (!search) return []
  return mapResults(await requestResults('artists', { namesearch: search }), mapArtist)
}

export async function searchAlbums(query: string) {
  const search = query.trim()
  if (!search) return []
  return mapResults(await requestResults('albums', { namesearch: search }), mapAlbum)
}

export async function getAlbumTracks(albumId: string) {
  return albumId ? getTracks({ album_id: albumId }) : []
}

export async function getArtistTracks(artistId: string) {
  if (!artistId) return []
  const results = await requestResults('artists/tracks', { id: artistId }, true)
  const artistResult = results.find(
    (result) => isRecord(result) && stringValue(result.id) === artistId,
  )
  if (!isRecord(artistResult) || !Array.isArray(artistResult.tracks)) return []
  const artist = mapArtist(artistResult)
  return artist
    ? mapResults(artistResult.tracks, (track) => mapTrack(track, artist))
    : []
}

export async function getArtist(artistId: string) {
  if (!artistId) return null
  const results = await requestResults('artists', { id: artistId })
  return results.length ? mapArtist(results[0]) : null
}

export async function getAlbum(albumId: string) {
  if (!albumId) return null
  const results = await requestResults('albums', { id: albumId })
  return results.length ? mapAlbum(results[0]) : null
}

export function getJamendoErrorMessage(error: unknown) {
  if (error instanceof JamendoServiceError) return error.message
  if (error instanceof Error) return error.message
  return 'Terjadi kesalahan saat memuat katalog Jamendo.'
}
