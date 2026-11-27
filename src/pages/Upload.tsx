import { FileAudio2, Upload as UploadIcon } from 'lucide-react'
import type { DragEvent } from 'react'
import { useState } from 'react'
import { saveLocalTrack } from '../services/localDB'
import { readAudioMetadata } from '../services/localMetadata'
import type { LocalUploadProgress } from '../types/localTrack'
import { formatBytes } from '../utils/formatBytes'
import useStorageUsage from '../hooks/useStorageUsage'
import usePageTitle from '../hooks/usePageTitle'

function Upload() {
  usePageTitle('Upload musik')
  const [uploads, setUploads] = useState<LocalUploadProgress[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const { storageUsage, storageError, refreshStorageUsage } = useStorageUsage()

  const updateUpload = (id: string, update: Partial<LocalUploadProgress>) => {
    setUploads((current) =>
      current.map((upload) => (upload.id === id ? { ...upload, ...update } : upload)),
    )
  }

  const processFile = async (file: File, id: string) => {
    try {
      updateUpload(id, { progress: 15, message: 'Membaca metadata…' })
      const { metadata, warning } = await readAudioMetadata(file)
      updateUpload(id, { progress: 55, message: 'Menyimpan file audio…' })
      await saveLocalTrack({
        id,
        ...metadata,
        audioBlob: file,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        duration: 0,
        addedAt: Date.now(),
      })
      updateUpload(id, {
        progress: 100,
        status: 'complete',
        message: warning ?? 'Lagu berhasil disimpan.',
      })
    } catch (error) {
      updateUpload(id, {
        progress: 100,
        status: 'error',
        message: error instanceof Error ? error.message : 'File gagal disimpan.',
      })
    }
  }

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    if (!files.length) return

    const supportedFiles: Array<{ file: File; id: string }> = []
    const rejectedUploads: LocalUploadProgress[] = []
    files.forEach((file) => {
      const id = crypto.randomUUID()
      if (/\.(mp3|m4a|wav|ogg|flac)$/i.test(file.name)) {
        supportedFiles.push({ file, id })
      } else {
        rejectedUploads.push({
          id,
          fileName: file.name,
          progress: 0,
          status: 'error',
          message: 'Format tidak didukung. Pilih MP3, M4A, WAV, OGG, atau FLAC.',
        })
      }
    })

    setUploads((current) => [
      ...current,
      ...rejectedUploads,
      ...supportedFiles.map(({ file, id }) => ({
        id,
        fileName: file.name,
        progress: 0,
        status: 'processing' as const,
        message: 'Menyiapkan file…',
      })),
    ])

    await Promise.all(supportedFiles.map(({ file, id }) => processFile(file, id)))
    if (supportedFiles.length) await refreshStorageUsage()
  }

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setIsDragging(false)
    void processFiles(event.dataTransfer.files)
  }

  return (
    <section className="page-section local-music-page">
      <p className="eyebrow">MUSIK ANDA</p>
      <h1>Upload musik</h1>
      <p className="page-description">
        Simpan lagu di perangkat ini. File tidak diunggah ke server.
      </p>

      <label
        className={`upload-dropzone${isDragging ? ' is-dragging' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input
          className="visually-hidden"
          type="file"
          accept=".mp3,.m4a,.wav,.ogg,.flac,audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/flac"
          multiple
          aria-label="Pilih file musik untuk diunggah"
          onChange={(event) => {
            if (event.currentTarget.files) void processFiles(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
        />
        <span className="upload-dropzone-icon">
          <UploadIcon aria-hidden="true" size={25} />
        </span>
        <strong>Tarik file musik ke sini</strong>
        <span>atau pilih beberapa file sekaligus</span>
        <span className="upload-file-formats">MP3 · M4A · WAV · OGG · FLAC</span>
      </label>

      {uploads.length > 0 && (
        <section className="upload-list" aria-label="Progres upload">
          <h2>Progres file</h2>
          <ul>
            {uploads.map((upload) => (
              <li className="upload-item" key={upload.id}>
                <span className="upload-file-icon">
                  <FileAudio2 aria-hidden="true" size={19} />
                </span>
                <div className="upload-item-content">
                  <div className="upload-item-heading">
                    <strong>{upload.fileName}</strong>
                    <span>{upload.progress}%</span>
                  </div>
                  <progress
                    value={upload.progress}
                    max={100}
                    aria-label={`Progres ${upload.fileName}`}
                  />
                  <p className={`upload-status upload-status-${upload.status}`}>
                    {upload.message}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <aside className="storage-usage" aria-live="polite">
        <div>
          <strong>Penyimpanan perangkat</strong>
          <span>
            {storageUsage
              ? storageUsage.usage === null
                ? 'Estimasi penggunaan tidak tersedia di browser ini.'
                : `${formatBytes(storageUsage.usage)} digunakan${
                    storageUsage.quota === null ? '' : ` dari ${formatBytes(storageUsage.quota)}`
                  }`
              : 'Menghitung penggunaan…'}
          </span>
          {storageError && <small role="alert">{storageError}</small>}
        </div>
      </aside>
    </section>
  )
}

export default Upload
