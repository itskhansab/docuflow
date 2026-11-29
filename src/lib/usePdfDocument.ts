import { useEffect, useState } from 'react'
import { getPdfPageCount, isPdfEncrypted } from './pdf'

export function usePdfDocument(file: File | null, password?: string) {
  const [pageCount, setPageCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [encrypted, setEncrypted] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    if (!file) {
      setPageCount(null)
      setEncrypted(false)
      setError('')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    const load = async () => {
      try {
        const buffer = await file.arrayBuffer()
        const isEncrypted = await isPdfEncrypted(buffer)
        if (cancelled) return
        setEncrypted(isEncrypted)
        const count = await getPdfPageCount(buffer, password)
        if (cancelled) return
        setPageCount(count)
      } catch (caught) {
        if (cancelled) return
        setPageCount(null)
        setError(caught instanceof Error ? caught.message : 'Could not read this PDF.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [file, password])

  return { pageCount, loading, encrypted, error }
}
