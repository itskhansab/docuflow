import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageDown, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote, SettingsCard, PreviewFrame } from '../../components/ui/Workbench'
import { ImageSource, ImageRejected } from '../../components/tools/ImageSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { extensionForFormat, guessImageFormat, renderImageToBlob, type ImageOutputFormat } from '../../lib/image'
import { useProcess } from '../../lib/useProcess'
import { formatBytes, stripExtension } from '../../lib/utils'

export default function ImageCompressor() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [quality, setQuality] = useState(0.72)
  const [format, setFormat] = useState<ImageOutputFormat>('jpeg')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewSize, setPreviewSize] = useState<number | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      setPreviewSize(null)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setPreviewing(true)
      try {
        const { blob } = await renderImageToBlob(file, { format, quality })
        if (cancelled) return
        const url = URL.createObjectURL(blob)
        setPreviewUrl((current) => {
          if (current) URL.revokeObjectURL(current)
          return url
        })
        setPreviewSize(blob.size)
      } catch {
        if (!cancelled) {
          setPreviewUrl(null)
          setPreviewSize(null)
        }
      } finally {
        if (!cancelled) setPreviewing(false)
      }
    }, 320)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [file, format, quality])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const reset = () => {
    setFile(null)
    setResult(null)
    setRejected([])
    setQuality(0.72)
    setFormat('jpeg')
    process.reset()
  }

  const run = async () => {
    if (!file) return
    setResult(null)
    await process.run(async (report) => {
      report(15, 'Optimizing image…')
      const { blob } = await renderImageToBlob(file, { format, quality })
      report(92, t('common.done'))
      setResult({
        blob,
        filename: `${stripExtension(file.name)}-compressed.${extensionForFormat(format)}`,
      })
    })
  }

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <WorkbenchSection title={t('common.chooseFile')} icon={<ImageDown className="size-4 text-brand-500" aria-hidden="true" />}>
          <ImageSource
            file={file}
            onFile={(next) => {
              setFile(next)
              setResult(null)
              setRejected([])
              if (next) setFormat(guessImageFormat(next))
              process.reset()
            }}
            onRejected={setRejected}
          />
          <ImageRejected messages={rejected} />

          {file && (
            <>
              <PreviewFrame className="mt-4 min-h-64">
                {previewUrl ? (
                  <img src={previewUrl} alt={t('common.preview')} className="max-h-80 rounded-lg object-contain" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-xs font-semibold text-muted dark:text-white/35">
                    <span className="size-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
                    {previewing ? t('common.processing') : t('common.preview')}
                  </div>
                )}
              </PreviewFrame>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-line bg-white/60 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-[9px] font-bold tracking-wide text-muted uppercase dark:text-white/30">{t('common.originalSize')}</p>
                  <p className="mt-0.5 text-sm font-bold text-ink dark:text-white">{formatBytes(file.size)}</p>
                </div>
                <div className="rounded-xl border border-line bg-white/60 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-[9px] font-bold tracking-wide text-muted uppercase dark:text-white/30">{t('common.newSize')}</p>
                  <p className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {previewSize ? formatBytes(previewSize) : previewing ? '…' : '—'}
                  </p>
                </div>
              </div>
            </>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div>
          <SettingsCard>
            <div className="space-y-4">
              <Field label={t('toolUi.outputFormat')}>
                <Segmented
                  value={format}
                  onChange={(value) => {
                    setFormat(value)
                    setResult(null)
                  }}
                  label={t('toolUi.outputFormat')}
                  options={[
                    { value: 'jpeg', label: 'JPG' },
                    { value: 'webp', label: 'WebP' },
                    { value: 'png', label: 'PNG' },
                  ]}
                />
              </Field>
              <Field label={`${t('common.quality')} · ${Math.round(quality * 100)}%`} hint={t('toolUi.qualityHint')}>
                <input
                  type="range"
                  min={0.15}
                  max={0.95}
                  step={0.05}
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value))
                    setResult(null)
                  }}
                  className="w-full"
                  disabled={format === 'png'}
                />
              </Field>
              {format === 'png' && (
                <p className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-3 text-[10px] leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/[0.06] dark:text-amber-200">
                  PNG is lossless, so quality has no effect. Choose WebP or JPG for a much smaller file.
                </p>
              )}
            </div>
          </SettingsCard>
          {process.error && <Alert variant="error" className="mt-3">{process.error}</Alert>}
          {process.status === 'working' && <ProgressBar value={process.progress} label={process.message} className="mt-3" />}
        </div>
      </div>

      {file && (
        <div className="mt-5">
          {result ? (
            <ResultCard result={result} originalSize={file.size} onReset={reset} preview />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">{t('toolUi.imageNote')}</p>
              <Button variant="accent" size="lg" icon={<Sparkles className="size-4" />} onClick={() => void run()} loading={process.status === 'working'}>
                {t('common.process')}
              </Button>
            </div>
          )}
        </div>
      )}
    </Workbench>
  )
}
