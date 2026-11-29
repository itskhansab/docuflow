import { useCallback, useRef, useState } from 'react'

export type ProcessStatus = 'idle' | 'working' | 'done' | 'error'

export type ProcessReporter = (progress: number, message: string) => void

export function useProcess() {
  const [status, setStatus] = useState<ProcessStatus>('idle')
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const mounted = useRef(true)

  const report: ProcessReporter = useCallback((value, nextMessage) => {
    setProgress(Math.min(100, Math.max(0, value)))
    setMessage(nextMessage)
  }, [])

  const run = useCallback(async (task: (report: ProcessReporter) => Promise<void>) => {
    setStatus('working')
    setProgress(2)
    setError('')
    setMessage('')
    try {
      await task(report)
      setStatus('done')
      setProgress(100)
    } catch (caught) {
      setStatus('error')
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }, [report])

  const fail = useCallback((message: string) => {
    setStatus('error')
    setError(message)
  }, [])

  const reset = useCallback(() => {
    setStatus('idle')
    setProgress(0)
    setMessage('')
    setError('')
  }, [])

  return { status, progress, message, error, run, reset, fail, setError, mounted }
}
