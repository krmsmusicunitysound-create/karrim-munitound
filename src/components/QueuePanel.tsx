import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, ListMusic, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import FavoriteButton from './FavoriteButton'
import { usePlayerStore } from '../store/playerStore'
import type { Track } from '../types/track'

interface QueuePanelProps {
  onClose?: () => void
  embedded?: boolean
}

interface SortableQueueTrackProps {
  track: Track
  index: number
  isCurrent: boolean
  onRemove: (index: number) => void
}

function SortableQueueTrack({ track, index, isCurrent, onRemove }: SortableQueueTrackProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `${track.id}::${index}`,
  })

  return (
    <li
      className={`queue-panel-track${isCurrent ? ' is-current' : ''}${isDragging ? ' is-dragging' : ''}`}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="queue-drag-handle"
        type="button"
        aria-label={`Urutkan ${track.title}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" size={18} />
      </button>
      <img src={track.cover} alt="" />
      <span className="queue-panel-track-copy">
        <strong>{track.title}</strong>
        <small>{isCurrent ? 'Sedang diputar' : track.artist}</small>
      </span>
      <FavoriteButton track={track} />
      <button
        className="icon-button queue-remove-button"
        type="button"
        aria-label={`Hapus ${track.title} dari antrean`}
        onClick={() => onRemove(index)}
      >
        <Trash2 aria-hidden="true" size={17} />
      </button>
    </li>
  )
}

function QueuePanel({ onClose, embedded = false }: QueuePanelProps) {
  const queue = usePlayerStore((state) => state.queue)
  const queueIndex = usePlayerStore((state) => state.queueIndex)
  const currentTrack = usePlayerStore((state) => state.currentTrack)
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue)
  const reorderQueue = usePlayerStore((state) => state.reorderQueue)
  const clearQueue = usePlayerStore((state) => state.clearQueue)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const upcoming = queue
    .map((track, index) => ({ track, index }))
    .filter(({ index }) => index > queueIndex)

  useEffect(() => {
    if (embedded) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [embedded, onClose])

  const handleDragEnd = (event: DragEndEvent) => {
    if (!event.over) return
    const from = upcoming.find(({ track, index }) => `${track.id}::${index}` === event.active.id)?.index
    const to = upcoming.find(({ track, index }) => `${track.id}::${index}` === event.over?.id)?.index
    if (from !== undefined && to !== undefined && from !== to) reorderQueue(from, to)
  }

  return (
    <div className={`queue-panel-layer${embedded ? ' is-embedded' : ''}`}>
      {!embedded && (
        <button
          className="queue-panel-backdrop"
          type="button"
          aria-label="Tutup antrean"
          onClick={onClose}
        />
      )}
      <aside
        className={`queue-panel${embedded ? ' queue-panel-embedded' : ''}`}
        role={embedded ? undefined : 'dialog'}
        aria-modal={embedded ? undefined : 'true'}
        aria-label="Antrean lagu"
      >
        <header className="queue-panel-header">
          <div>
            <p className="eyebrow">PEMUTAR</p>
            <h2>Antrean</h2>
            <span>{queue.length} lagu</span>
          </div>
          <div className="queue-panel-header-actions">
            <button
              className="text-button"
              type="button"
              disabled={!queue.length}
              onClick={clearQueue}
            >
              Kosongkan
            </button>
            {!embedded && onClose && (
              <button className="icon-button" type="button" aria-label="Tutup antrean" onClick={onClose}>
                <X aria-hidden="true" size={20} />
              </button>
            )}
          </div>
        </header>

        {currentTrack ? (
          <section className="queue-now-playing" aria-label="Lagu sekarang">
            <span>Sedang diputar</span>
            <div>
              <img src={currentTrack.cover} alt="" />
              <span>
                <strong>{currentTrack.title}</strong>
                <small>{currentTrack.artist}</small>
              </span>
              <FavoriteButton track={currentTrack} />
              {queueIndex >= 0 && (
                <button
                  className="icon-button queue-remove-button"
                  type="button"
                  aria-label={`Hapus ${currentTrack.title} dari antrean`}
                  onClick={() => removeFromQueue(queueIndex)}
                >
                  <Trash2 aria-hidden="true" size={17} />
                </button>
              )}
            </div>
          </section>
        ) : (
          <div className="queue-panel-empty">
            <ListMusic aria-hidden="true" size={28} />
            <p>Antrean masih kosong.</p>
          </div>
        )}

        <div className="queue-up-next-heading">
          <h3>Berikutnya</h3>
          <span>{upcoming.length} lagu</span>
        </div>
        {upcoming.length ? (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={upcoming.map(({ track, index }) => `${track.id}::${index}`)}
              strategy={verticalListSortingStrategy}
            >
              <ol className="queue-panel-list">
                {upcoming.map(({ track, index }) => (
                  <SortableQueueTrack
                    key={`${track.id}::${index}`}
                    track={track}
                    index={index}
                    isCurrent={false}
                    onRemove={removeFromQueue}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        ) : (
          currentTrack && <p className="queue-panel-no-upcoming">Tidak ada lagu berikutnya.</p>
        )}
      </aside>
    </div>
  )
}

export default QueuePanel
