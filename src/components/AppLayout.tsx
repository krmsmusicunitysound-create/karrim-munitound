import { Outlet, useLocation } from 'react-router-dom'
import AudioEngine from './AudioEngine'
import BottomNav from './BottomNav'
import KeyboardShortcutsDialog from './KeyboardShortcutsDialog'
import PlayerBar from './PlayerBar'
import Sidebar from './Sidebar'
import ToastViewport from './ToastViewport'
import useKeyboardShortcuts from '../hooks/useKeyboardShortcuts'

function AppLayout() {
  const location = useLocation()
  const { isDialogOpen, closeDialog } = useKeyboardShortcuts()

  return (
    <div className="app-shell">
      <AudioEngine />
      <Sidebar />
      <main className="main-column">
        <div className="page-content">
          <div className="page-transition" key={location.pathname}>
            <Outlet />
          </div>
        </div>
        <PlayerBar />
      </main>
      <BottomNav />
      <ToastViewport />
      {isDialogOpen && <KeyboardShortcutsDialog onClose={closeDialog} />}
    </div>
  )
}

export default AppLayout
