export interface LyricLine {
  time: number
  text: string
}

export interface LyricsResult {
  synced: boolean
  lines: LyricLine[]
  plainText: string
}
