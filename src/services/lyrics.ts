import { LRCLIB_API_URL } from './apiConfig'
import type { LyricsResult, LyricLine } from '../types/lyrics'
import type { Track } from '../types/track'

const CACHE_PREFIX = 'karrim-lyrics:'
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000
const MISSING_CACHE_TTL = 60 * 60 * 1000

interface LyricsCacheEntry {
  expiresAt: number
  result: LyricsResult | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isLyricLine(value: unknown): value is LyricLine {
  return (
    isRecord(value) &&
    typeof value.time === 'number' &&
    Number.isFinite(value.time) &&
    typeof value.text === 'string'
  )
}

function isLyricsResult(value: unknown): value is LyricsResult {
  return (
    isRecord(value) &&
    typeof value.synced === 'boolean' &&
    Array.isArray(value.lines) &&
    value.lines.every(isLyricLine) &&
    typeof value.plainText === 'string'
  )
}

function cacheKey(track: Track) {
  return `${CACHE_PREFIX}${encodeURIComponent(track.title.toLowerCase())}:${encodeURIComponent(
    track.artist.toLowerCase(),
  )}:${Math.round(track.duration)}`
}

function readCache(key: string): LyricsResult | null | undefined {
  const raw = localStorage.getItem(key)
  if (!raw) return undefined
  try {
    const entry: unknown = JSON.parse(raw)
    if (
      !isRecord(entry) ||
      typeof entry.expiresAt !== 'number' ||
      !Number.isFinite(entry.expiresAt) ||
      entry.expiresAt <= Date.now()
    ) {
      localStorage.removeItem(key)
      return undefined
    }
    if (entry.result === null) return null
    if (isLyricsResult(entry.result)) return entry.result
    localStorage.removeItem(key)
    return undefined
  } catch (error) {
    if (error instanceof SyntaxError) {
      localStorage.removeItem(key)
      return undefined
    }
    throw error
  }
}

function writeCache(key: string, result: LyricsResult | null) {
  const entry: LyricsCacheEntry = {
    expiresAt: Date.now() + (result ? CACHE_TTL : MISSING_CACHE_TTL),
    result,
  }
  try {
    localStorage.setItem(key, JSON.stringify(entry))
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') return
    throw error
  }
}

export function parseLrc(content: string): LyricLine[] {
  const offsetMatch = content.match(/^\[offset:([+-]?\d+)\]/im)
  const offset = offsetMatch ? Number(offsetMatch[1]) / 1000 : 0
  const lines: LyricLine[] = []
  const timestamp = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g

  for (const rawLine of content.split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(timestamp)]
    if (!matches.length) continue
    const text = rawLine.replace(timestamp, '').trim()
    if (!text) continue
    for (const match of matches) {
      const minutes = Number(match[1])
      const seconds = Number(match[2])
      const fraction = match[3] ? Number(`0.${match[3]}`) : 0
      const time = Math.max(0, minutes * 60 + seconds + fraction + offset)
      lines.push({ time, text })
    }
  }
  return lines.sort((first, second) => first.time - second.time)
}

function resultFromRecord(value: unknown): LyricsResult | null {
  if (!isRecord(value)) return null
  const syncedText = typeof value.syncedLyrics === 'string' ? value.syncedLyrics : ''
  const lines = parseLrc(syncedText)
  if (lines.length) return { synced: true, lines, plainText: '' }

  const plainText = typeof value.plainLyrics === 'string' ? value.plainLyrics.trim() : ''
  return plainText ? { synced: false, lines: [], plainText } : null
}

async function requestLyrics(path: string, params: URLSearchParams) {
  const response = await fetch(`${LRCLIB_API_URL}${path}?${params.toString()}`)
  if (!response.ok) {
    if (response.status === 404) return null
    throw new Error(`LRCLIB mengembalikan HTTP ${response.status}.`)
  }
  const payload: unknown = await response.json()
  return payload
}

function pickSearchResult(payload: unknown, track: Track): LyricsResult | null {
  if (!Array.isArray(payload)) return null
  const candidates = payload
    .map((item) => ({
      result: resultFromRecord(item),
      exact:
        isRecord(item) &&
        typeof item.trackName === 'string' &&
        item.trackName.toLowerCase() === track.title.toLowerCase() &&
        typeof item.artistName === 'string' &&
        item.artistName.toLowerCase() === track.artist.toLowerCase(),
      duration:
        isRecord(item) && typeof item.duration === 'number'
          ? Math.abs(item.duration - track.duration)
          : Number.POSITIVE_INFINITY,
    }))
    .filter((item) => item.result !== null)
    .sort((first, second) => Number(second.exact) - Number(first.exact) || first.duration - second.duration)
  return candidates[0]?.result ?? null
}

export async function getLyrics(track: Track): Promise<LyricsResult | null> {
  const key = cacheKey(track)
  const cached = readCache(key)
  if (cached !== undefined) return cached

  const params = new URLSearchParams({
    track_name: track.title,
    artist_name: track.artist,
    duration: String(Math.round(track.duration)),
  })

  let lyrics: LyricsResult | null = null
  let exactLookupError: unknown = null
  try {
    const exactPayload = await requestLyrics('/get', params)
    lyrics = resultFromRecord(exactPayload)
  } catch (error) {
    exactLookupError = error
  }

  if (!lyrics) {
    const searchParams = new URLSearchParams({
      track_name: track.title,
      artist_name: track.artist,
    })
    try {
      const searchPayload = await requestLyrics('/search', searchParams)
      lyrics = pickSearchResult(searchPayload, track)
    } catch (searchError) {
      if (exactLookupError instanceof Error) {
        throw new Error(
          `LRCLIB gagal mencari lirik. Pencarian tepat: ${exactLookupError.message}; pencarian alternatif: ${
            searchError instanceof Error ? searchError.message : 'kesalahan tidak diketahui'
          }`,
        )
      }
      throw searchError
    }
    if (exactLookupError && !lyrics) throw exactLookupError
  }

  writeCache(key, lyrics)
  return lyrics
}
