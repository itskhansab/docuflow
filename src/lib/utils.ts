import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** index
  return `${value.toFixed(index === 0 ? 0 : decimals)} ${units[index]}`
}

export function formatNumber(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(value)
  } catch {
    return value.toLocaleString()
  }
}

export function getExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : ''
}

export function stripExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) : name
}

export function withExtension(name: string, extension: string): string {
  return `${stripExtension(name) || 'document'}.${extension.replace(/^\./, '')}`
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function downloadText(text: string, filename: string, type = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type }), filename)
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return file.arrayBuffer()
}

export function readAsText(file: File): Promise<string> {
  return file.text()
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}

export function parsePageSelection(input: string, pageCount: number): number[] {
  const cleaned = input.trim()
  if (!cleaned) throw new Error('Enter at least one page or range.')
  const pages = new Set<number>()
  for (const chunk of cleaned.split(',')) {
    const part = chunk.trim()
    if (!part) continue
    const match = part.match(/^(\d+)\s*-\s*(\d+)$/)
    if (match) {
      const start = Number(match[1])
      const end = Number(match[2])
      if (start < 1 || end < 1 || start > pageCount || end > pageCount) {
        throw new Error(`Pages must be between 1 and ${pageCount}.`)
      }
      if (start > end) throw new Error(`Range "${part}" starts after it ends.`)
      for (let page = start; page <= end; page += 1) pages.add(page)
      continue
    }
    if (!/^\d+$/.test(part)) throw new Error(`"${part}" isn't a valid page or range.`)
    const page = Number(part)
    if (page < 1 || page > pageCount) throw new Error(`Page ${page} is outside 1–${pageCount}.`)
    pages.add(page)
  }
  if (!pages.size) throw new Error('Enter at least one page or range.')
  return [...pages].sort((a, b) => a - b)
}

export function parseRangeGroups(input: string, pageCount: number): number[][] {
  const groups = input
    .split(',')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
  if (!groups.length) throw new Error('Enter at least one page range.')
  const result: number[][] = []
  for (const group of groups) {
    result.push(parsePageSelection(group, pageCount))
  }
  return result
}

export function isPdf(file: File) {
  return file.type === 'application/pdf' || getExtension(file.name) === 'pdf'
}

export function isImage(file: File) {
  return file.type.startsWith('image/') || /^(jpe?g|png|webp|gif|bmp|avif)$/i.test(getExtension(file.name))
}

export function isDocx(file: File) {
  return (
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    getExtension(file.name) === 'docx'
  )
}

export function isCsv(file: File) {
  return file.type === 'text/csv' || /^(csv|tsv)$/i.test(getExtension(file.name))
}

export function formatDate(date: number, locale: string) {
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
  } catch {
    return new Date(date).toLocaleString()
  }
}

export function formatDuration(seconds: number, locale: string) {
  const safe = Math.max(1, Math.round(seconds))
  if (safe < 60) return `${safe}s`
  const minutes = Math.floor(safe / 60)
  const rest = safe % 60
  return rest ? `${minutes}m ${rest}s` : `${minutes}m`
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string') return error
  return fallback
}

export function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
