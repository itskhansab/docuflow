import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link2, Link2Off, Maximize2, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote, SettingsCard, PreviewFrame } from '../../components/ui/Workbench'
import { ImageSource, ImageRejected } from '../../components/tools/ImageSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented, Stat } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import {
  extensionForFormat,
  getImageDimensions,
  guessImageFormat,
  renderImageToBlob,
} from '../../lib/image'
import { useProcess } from '../../lib/useProcess'
import { formatBytes, stripExtension } from '../../lib/utils'

export default function ImageResizer() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [width, setWidth] = useState(1920)
  const [height, setHeight] = useState(1080)
  const [lockAspect, setLockAspect] = useState(true)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  useEffect(() => {
    if (!file) {
      setNatural(null)
      return
    }
    let cancelled = false
    void getImageDimensions(file)
      .then((dimensions) => {
        if (cancelled) return
        setNatural(dimensions)
        setWidth(dimensions.width)
        setHeight(dimensions.height)
      })
      .catch(() => setRejected([t('common.invalidFile')]))
    return () => {
      cancelled = true
    }
  }, [file, t])

  const ratio = natural ? natural.width / natural.height : 1

  const changeWidth = (next: number) => {
    const value = Math.max(1, Math.min(12000, Math.round(next) || 1))
    setWidth(value)
    if (lockAspect) setHeight(Math.max(1, Math.round(value / ratio)))
    setResult(null)
  }

  const changeHeight = (next: number) => {
    const value = Math.max(1, Math.min(12000, Math.round(next) || 1))
    setHeight(value)
    if (lockAspect) setWidth(Math.max(1, Math.round(value * ratio)))
    setResult(null)
  }

  const applyScale = (percent: number) => {
    if (!natural) return
    const nextWidth = Math.max(1, Math.round((natural.width * percent) / 100))
    setWidth(nextWidth)
    setHeight(Math.max(1, Math.round(nextWidth / ratio)))
    setResult(null)
  }

  const outputFormat = useMemo(() => (file ? guessImageFormat(file) : 'jpeg'), [file])
  const scalePercent = natural ? Math.round((width / natural.width) * 100) : 100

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
      report(18, t('common.processing'))
      const { blob } = await renderImageToBlob(file, {
        width,
        height,
        format: outputFormat,
        quality: 0.92,
      })
      report(94, t('common.done'))
      setResult({
        blob,
        filename: `${stripExtension(file.name)}-${width}x${height}.${extensionForFormat(outputFormat)}`,
      })
    })
  }

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_310px]">
        <WorkbenchSection title={t('common.chooseFile')} icon={<Maximize2 className="size-4 text-brand-500" aria-hidden="true" />}>
          <ImageSource
            file={file}
            onFile={(next) => {
              setFile(next)
              setResult(null)
              setRejected([])
              process.reset()
            }}
            onRejected={setRejected}
          />
          <ImageRejected messages={rejected} />

          {file && (
            <>
              <PreviewFrame className="mt-4 min-h-56">
                <div className="flex flex-col items-center gap-2 text-center">
                  <Maximize2 className="size-8 text-brand-400" aria-hidden="true" />
                  <p className="font-display text-2xl font-bold tracking-tight text-ink dark:text-white">
                    {width} × {height} px
                  </p>
                  <p className="text-[11px] text-muted dark:text-white/40">
                    {natural ? `${natural.width} × ${natural.height} px ${t('toolUi.original').toLowerCase()}` : t('common.loading')}
                  </p>
                </div>
              </PreviewFrame>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label={t('common.width')} value={`${width}px`} className="px-3 py-2.5" />
                <Stat label={t('common.height')} value={`${height}px`} className="px-3 py-2.5" />
                <Stat label={t('toolUi.estimate')} value={`${scalePercent}%`} className="px-3 py-2.5" />
                <Stat label={t('common.originalSize')} value={formatBytes(file.size)} className="px-3 py-2.5" />
              </div>
            </>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div>
          <SettingsCard title={t('common.settings')}>
            <div className="space-y-4">
              <div className="flex items-end gap-2">
                <Field label={t('toolUi.targetWidth')} className="flex-1">
                  <input
                    type="number"
                    min={1}
                    max={12000}
                    value={width}
                    onChange={(event) => changeWidth(Number(event.target.value))}
                    className="input font-mono text-xs"
                    disabled={!file}
                    aria-label={t('toolUi.targetWidth')}
                  />
                </Field>
                <button
                  type="button"
                  onClick={() => setLockAspect((value) => !value)}
                  aria-pressed={lockAspect}
                  className={`mb-0.5 grid size-11 shrink-0 place-items-center rounded-xl border transition-colors ${
                    lockAspect
                      ? 'border-brand-300 bg-brand-50 text-brand-600 dark:border-brand-400/40 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'border-line bg-white text-muted dark:border-white/10 dark:bg-white/[0.05] dark:text-white/40'
                  }`}
                  title={t('toolUi.keepAspect')}
                  aria-label={t('toolUi.keepAspect')}
                >
                  {lockAspect ? <Link2 className="size-4" /> : <Link2Off className="size-4" />}
                </button>
                <Field label={t('toolUi.targetHeight')} className="flex-1">
                  <input
                    type="number"
                    min={1}
                    max={12000}
                    value={height}
                    onChange={(event) => changeHeight(Number(event.target.value))}
                    className="input font-mono text-xs"
                    disabled={!file}
                    aria-label={t('toolUi.targetHeight')}
                  />
                </Field>
              </div>

              <Field label="Quick scale">
                <Segmented
                  value={String(scalePercent)}
                  onChange={(value) => applyScale(Number(value))}
                  label="Quick scale"
                  options={[
                    { value: '25', label: '25%' },
                    { value: '50', label: '50%' },
                    { value: '75', label: '75%' },
                    { value: '100', label: '100%' },
                  ]}
                />
              </Field>

              <label className="flex cursor-pointer items-center gap-2 text-[12px] font-bold text-ink-soft dark:text-white/60">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(event) => setLockAspect(event.target.checked)}
                  className="size-4 accent-brand-600"
                />
                {t('toolUi.keepAspect')}
              </label>

              <p className="rounded-xl border border-line bg-white/50 p-3 text-[10px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
                Output stays {outputFormat.toUpperCase()}. Very large dimensions need more memory on mobile devices.
              </p>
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
              <p className="text-[11px] text-muted dark:text-white/40">
                {width} × {height} px · {outputFormat.toUpperCase()}
              </p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
                loading={process.status === 'working'}
                disabled={!natural}
              >
                {t('common.process')}
              </Button>
            </div>
          )}
        </div>
      )}
    </Workbench>
  )
}
