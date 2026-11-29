const RECENT_KEY = 'docuflow-recent-tools'
const MAX_RECENT = 6

export function getRecentTools(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT)
  } catch {
    return []
  }
}

export function addRecentTool(slug: string) {
  try {
    const current = getRecentTools().filter((item) => item !== slug)
    localStorage.setItem(RECENT_KEY, JSON.stringify([slug, ...current].slice(0, MAX_RECENT)))
    window.dispatchEvent(new Event('docuflow:recent'))
  } catch {
    // Storage can be unavailable.
  }
}

export function clearRecentTools() {
  try {
    localStorage.removeItem(RECENT_KEY)
    window.dispatchEvent(new Event('docuflow:recent'))
  } catch {
    // Ignore.
  }
}
