const STORAGE_KEY = 'karrim-search-history'

export function readSearchHistory() {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 8)
      : []
  } catch (error) {
    if (error instanceof SyntaxError) return []
    throw error
  }
}

export function saveSearchHistory(query: string) {
  const history = readSearchHistory()
  const next = [query, ...history.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(
    0,
    8,
  )
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function clearSearchHistory() {
  localStorage.removeItem(STORAGE_KEY)
}
