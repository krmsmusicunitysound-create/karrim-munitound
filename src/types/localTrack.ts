import type { DBSchema } from 'idb'

export interface LocalTrackMetadata {
  title: string
  artist: string
  album: string
  cover: string
}

export interface LocalTrackRecord extends LocalTrackMetadata {
  id: string
  audioBlob: Blob
  mimeType: string
  size: number
  duration: number
  addedAt: number
}

export interface LocalMusicDatabase extends DBSchema {
  tracks: {
    key: string
    value: LocalTrackRecord
  }
}

export type LocalTrackMetadataUpdate = Pick<LocalTrackMetadata, 'title' | 'artist' | 'album'>

export interface ParsedLocalMetadata {
  metadata: LocalTrackMetadata
  warning: string | null
}

export interface LocalUploadProgress {
  id: string
  fileName: string
  progress: number
  status: 'processing' | 'complete' | 'error'
  message: string | null
}

export interface StorageUsage {
  usage: number | null
  quota: number | null
}

export type LocalTrackSortOrder = 'title' | 'artist' | 'addedAt'

export interface LocalTrackRowProps {
  track: LocalTrackRecord
  busy: boolean
  isCurrent: boolean
  onPlay: () => void
  onSave: (trackId: string, metadata: LocalTrackMetadataUpdate) => Promise<boolean>
  onDelete: (track: LocalTrackRecord) => Promise<void>
}
