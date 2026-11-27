import { openDB, type IDBPDatabase } from 'idb'
import type { Track } from '../types/track'
import type {
  LocalMusicDatabase,
  LocalTrackMetadataUpdate,
  LocalTrackRecord,
  StorageUsage,
} from '../types/localTrack'

let databasePromise: Promise<IDBPDatabase<LocalMusicDatabase>> | null = null

function getDatabase() {
  databasePromise ??= openDB<LocalMusicDatabase>('karrim-munitound-local', 1, {
    upgrade(database) {
      database.createObjectStore('tracks', { keyPath: 'id' })
    },
  })
  return databasePromise
}

export async function saveLocalTrack(track: LocalTrackRecord) {
  const database = await getDatabase()
  await database.put('tracks', track)
}

export async function getLocalTracks() {
  const database = await getDatabase()
  return database.getAll('tracks')
}

export async function getLocalTrackBlob(trackId: string) {
  const database = await getDatabase()
  const track = await database.get('tracks', trackId)
  if (!track) throw new Error('File lagu lokal tidak ditemukan di penyimpanan.')
  return track.audioBlob
}

export async function updateLocalTrackMetadata(
  trackId: string,
  metadata: LocalTrackMetadataUpdate,
) {
  const database = await getDatabase()
  const track = await database.get('tracks', trackId)
  if (!track) throw new Error('Lagu lokal tidak ditemukan dan tidak dapat diperbarui.')

  const updatedTrack = { ...track, ...metadata }
  await database.put('tracks', updatedTrack)
  return updatedTrack
}

export async function deleteLocalTrack(trackId: string) {
  const database = await getDatabase()
  await database.delete('tracks', trackId)
}

export async function estimateStorageUsage(): Promise<StorageUsage> {
  if (!navigator.storage?.estimate) return { usage: null, quota: null }
  const estimate = await navigator.storage.estimate()
  return {
    usage: estimate.usage ?? null,
    quota: estimate.quota ?? null,
  }
}

export function toLocalTrack(record: LocalTrackRecord): Track {
  return {
    id: record.id,
    title: record.title,
    artist: record.artist,
    album: record.album,
    cover: record.cover,
    duration: record.duration,
    audioUrl: '',
    source: 'local',
  }
}
