import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'

const shortcuts = [
  ['Spasi', 'Putar / jeda'],
  ['← / →', 'Mundur / maju 5 detik'],
  ['Shift + ← / →', 'Lagu sebelumnya / berikutnya'],
  ['↑ / ↓', 'Naikkan / turunkan volume'],
  ['M', 'Bisukan / nyalakan suara'],
  ['S', 'Acak antrean'],
  ['R', 'Ganti mode ulang'],
  ['L', 'Sukai / batal sukai lagu'],
  ['/', 'Fokus ke pencarian'],
  ['?', 'Tampilkan daftar shortcut'],
  ['Esc', 'Tutup popup ini'],
]

function KeyboardShortcutsDialog({ onClose }: { onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeButton.current?.focus()
  }, [])

  return (
    <div
      className="shortcut-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="shortcut-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcut-dialog-title"
        onKeyDown={(event) => {
          if (event.key === 'Tab') {
            event.preventDefault()
            closeButton.current?.focus()
          }
        }}
      >
        <header>
          <div>
            <p className="eyebrow">KONTROL CEPAT</p>
            <h2 id="shortcut-dialog-title">Shortcut keyboard</h2>
          </div>
          <button
            ref={closeButton}
            className="icon-button"
            type="button"
            aria-label="Tutup daftar shortcut"
            onClick={onClose}
          >
            <X aria-hidden="true" size={19} />
          </button>
        </header>
        <dl>
          {shortcuts.map(([key, description]) => (
            <div key={key}>
              <dt><kbd>{key}</kbd></dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
        <p className="shortcut-note">Shortcut dinonaktifkan saat fokus mengetik di kolom input.</p>
      </section>
    </div>
  )
}

export default KeyboardShortcutsDialog
