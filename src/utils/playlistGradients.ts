export const PLAYLIST_GRADIENTS = [
  'linear-gradient(135deg, #8b5cf6, #ec4899)',
  'linear-gradient(135deg, #4f46e5, #a855f7)',
  'linear-gradient(135deg, #db2777, #7c3aed)',
  'linear-gradient(135deg, #7c3aed, #2563eb)',
  'linear-gradient(135deg, #9333ea, #f43f5e)',
  'linear-gradient(135deg, #6d28d9, #be185d)',
]

export function getRandomPlaylistGradient() {
  return PLAYLIST_GRADIENTS[Math.floor(Math.random() * PLAYLIST_GRADIENTS.length)]
}
