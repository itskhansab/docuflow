import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileImage, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote, SettingsCard, PreviewFrame } from '../../components/ui/Workbench'
import { ImageSource, ImageRejected } from '../../components/tools/ImageSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { renderImageToBlob } from '../../lib/image'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function PngToJpg() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [quality, setQuality] = useState(0.9)
  const [background, setBackground] = useState('#ffffff')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const { blob } = await renderImageToBlob(file, { format: 'jpeg', quality, background })
        if (cancelled) return
        const url = URL.createObjectURL(blob)
        setPreviewUrl((current) => {
          if (current) URL.revokeObjectURL(current)
          return url
        })
      } catch {
        if (!cancelled) setPreviewUrl(null)
      }
    }, 280)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [file, quality, background])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const reset = () => {
    setFile(null)
    setResult(null)
    setRejected([])
    process.reset()
  }

  const run = async () => {
    if (!file) return
    setResult(null)
    await process.run(async (report) => {
      report(20, t('common.processing'))
      const { blob } = await renderImageToBlob(file, { format: 'jpeg', quality, background })
      report(94, t('common.done'))
      setResult({ blob, filename: `${stripExtension(file.name)}.jpg` })
    })
  }

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <WorkbenchSection title={t('common.chooseFile')} icon={<FileImage className="size-4 text-brand-500" aria-hidden="true" />}>
          <ImageSource
            file={file}
            onFile={(next) => {
              setFile(next)
              setResult(null)
              setRejected([])
              process.reset()
            }}
            onRejected={setRejected}
            accept=".png,image/png"
            formats="PNG"
          />
          <ImageRejected messages={rejected} />

          {file && (
            <PreviewFrame className="mt-4 min-h-64">
              {previewUrl ? (
                <img src={previewUrl} alt={t('common.preview')} className="max-h-80 rounded-lg object-contain" />
              ) : (
                <span className="size-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
              )}
            </PreviewFrame>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div>
          <SettingsCard>
            <div className="space-y-4">
              <Field label={`${t('common.quality')} · ${Math.round(quality * 100)}%`} hint={t('toolUi.qualityHint')}>
                <input
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value))
                    setResult(null)
                  }}
                  className="w-full"
                />
              </Field>
              <Field label={t('toolUi.background')} hint="JPG has no transparency, so transparent areas are filled with this color.">
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={background}
                    onChange={(event) => setBackground(event.target.value)}
                    className="h-11 w-12 cursor-pointer rounded-lg border border-line bg-white p-1 dark:border-white/10 dark:bg-white/[0.06]"
                    aria-label={t('toolUi.background')}
                  />
                  <input
                    value={background}
                    onChange={(event) => setBackground(event.target.value)}
                    className="input font-mono text-xs uppercase"
                    aria-label={t('toolUi.background')}
                  />
                </div>
              </Field>
            </div>
          </SettingsCard>
          <div className="mt-3 rounded-2xl border border-line bg-white/60 p-4 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
            PNG → JPG is ideal for photos and web images. Text and sharp edges may show slight compression artifacts.
          </div>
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
              <p className="text-[11px] text-muted dark:text-white/40">PNG → JPG · quality {Math.round(quality * 100)}%</p>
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
