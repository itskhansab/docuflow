import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote, SettingsCard, PreviewFrame } from '../../components/ui/Workbench'
import { ImageSource, ImageRejected } from '../../components/tools/ImageSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import {
  extensionForFormat,
  guessImageFormat,
  renderImageToBlob,
  type ImageOutputFormat,
} from '../../lib/image'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function ImageRotator() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [angle, setAngle] = useState(0)
  const [flipH, setFlipH] = useState(false)
  const [flipV, setFlipV] = useState(false)
  const [format, setFormat] = useState<ImageOutputFormat>('jpeg')
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  useEffect(() => {
    if (!file) {
      setUrl(null)
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    setFormat(guessImageFormat(file))
    setAngle(0)
    setFlipH(false)
    setFlipV(false)
    setResult(null)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  const reset = () => {
    setFile(null)
    setResult(null)
    setRejected([])
    setAngle(0)
    setFlipH(false)
    setFlipV(false)
    process.reset()
  }

  const run = async () => {
    if (!file) return
    setResult(null)
    await process.run(async (report) => {
      report(20, t('common.processing'))
      const { blob } = await renderImageToBlob(file, {
        format,
        rotate: angle,
        flipH,
        flipV,
        quality: 0.92,
      })
      report(94, t('common.done'))
      setResult({
        blob,
        filename: `${stripExtension(file.name)}-rotated.${extensionForFormat(format)}`,
      })
    })
  }

  const rotated = angle === 90 || angle === 270

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <WorkbenchSection title={t('common.chooseFile')} icon={<RotateCw className="size-4 text-brand-500" aria-hidden="true" />}>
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

          {url && (
            <PreviewFrame className="mt-4 min-h-64">
              <div className="grid place-items-center p-2" style={{ width: rotated ? 280 : 380, maxWidth: '100%' }}>
                <img
                  src={url}
                  alt={t('common.preview')}
                  className="max-h-72 max-w-full rounded-lg object-contain transition-transform duration-300"
                  style={{ transform: `rotate(${angle}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})` }}
                />
              </div>
            </PreviewFrame>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div>
          <SettingsCard>
            <div className="space-y-4">
              <div>
                <p className="label">{t('common.rotation')}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 90, 180, 270].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setAngle(value)
                        setResult(null)
                      }}
                      aria-pressed={angle === value}
                      className={`grid h-12 place-items-center rounded-xl border text-[11px] font-bold transition-colors ${
                        angle === value
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-line bg-white text-muted hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white/50'
                      }`}
                    >
                      {value}°
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAngle((current) => (current + 270) % 360)
                      setResult(null)
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    {t('toolUi.rotateLeft')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAngle((current) => (current + 90) % 360)
                      setResult(null)
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    <RotateCw className="size-3.5" aria-hidden="true" />
                    {t('toolUi.rotateRight')}
                  </button>
                </div>
              </div>

              <div>
                <p className="label">{t('common.settings')}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFlipH((value) => !value)
                      setResult(null)
                    }}
                    aria-pressed={flipH}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-[11px] font-bold transition-colors ${
                      flipH
                        ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/10 dark:text-brand-200'
                        : 'border-line bg-white text-muted hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white/50'
                    }`}
                  >
                    <FlipHorizontal2 className="size-3.5" aria-hidden="true" />
                    {t('toolUi.flipH')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipV((value) => !value)
                      setResult(null)
                    }}
                    aria-pressed={flipV}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-[11px] font-bold transition-colors ${
                      flipV
                        ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/10 dark:text-brand-200'
                        : 'border-line bg-white text-muted hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white/50'
                    }`}
                  >
                    <FlipVertical2 className="size-3.5" aria-hidden="true" />
                    {t('toolUi.flipV')}
                  </button>
                </div>
              </div>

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
                    { value: 'png', label: 'PNG' },
                    { value: 'webp', label: 'WebP' },
                  ]}
                />
              </Field>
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
                {angle}°{flipH ? ` · ${t('toolUi.flipH')}` : ''}{flipV ? ` · ${t('toolUi.flipV')}` : ''} · {format.toUpperCase()}
              </p>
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
