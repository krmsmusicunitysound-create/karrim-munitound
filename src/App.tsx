import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Album from './pages/Album'
import Artist from './pages/Artist'
import AppLayout from './components/AppLayout'
import Favorites from './pages/Favorites'
import Home from './pages/Home'
import Library from './pages/Library'
import NowPlaying from './pages/NowPlaying'
import Playlist from './pages/Playlist'
import Search from './pages/Search'
import Settings from './pages/Settings'
import Upload from './pages/Upload'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/library" element={<Library />} />
          <Route path="/playlist/:id" element={<Playlist />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/now-playing" element={<NowPlaying />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/artist/:id" element={<Artist />} />
          <Route path="/album/:id" element={<Album />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
