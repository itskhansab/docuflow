import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Cropper from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import { Crop, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote, SettingsCard } from '../../components/ui/Workbench'
import { ImageSource, ImageRejected } from '../../components/tools/ImageSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import {
  cropImage,
  extensionForFormat,
  getImageDimensions,
  guessImageFormat,
  type ImageOutputFormat,
} from '../../lib/image'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

type Area = { x: number; y: number; width: number; height: number }

const ratios = [
  { value: 'original', label: 'Original', ratio: null },
  { value: 'square', label: '1:1', ratio: 1 },
  { value: 'portrait', label: '4:5', ratio: 4 / 5 },
  { value: 'story', label: '9:16', ratio: 9 / 16 },
  { value: 'landscape', label: '16:9', ratio: 16 / 9 },
  { value: 'photo', label: '3:2', ratio: 3 / 2 },
]

export default function ImageCropper() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null)
  const [ratioKey, setRatioKey] = useState('original')
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [pixels, setPixels] = useState<Area | null>(null)
  const [format, setFormat] = useState<ImageOutputFormat>('jpeg')
  const [quality, setQuality] = useState(0.92)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  useEffect(() => {
    if (!file) {
      setUrl(null)
      setNatural(null)
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setUrl(objectUrl)
    setFormat(guessImageFormat(file))
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setPixels(null)
    let cancelled = false
    void getImageDimensions(file)
      .then((dimensions) => {
        if (!cancelled) setNatural(dimensions)
      })
      .catch(() => {
        if (!cancelled) setNatural(null)
      })
    return () => {
      cancelled = true
      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  const aspect = ratioKey === 'original' && natural ? natural.width / natural.height : (ratios.find((item) => item.value === ratioKey)?.ratio ?? 1)

  const reset = () => {
    setFile(null)
    setResult(null)
    setRejected([])
    setRatioKey('original')
    setZoom(1)
    setCrop({ x: 0, y: 0 })
    setPixels(null)
    process.reset()
  }

  const run = async () => {
    if (!file || !pixels) return
    setResult(null)
    await process.run(async (report) => {
      report(20, t('common.processing'))
      const { blob } = await cropImage(file, pixels, format, quality)
      report(94, t('common.done'))
      setResult({
        blob,
        filename: `${stripExtension(file.name)}-cropped.${extensionForFormat(format)}`,
      })
    })
  }

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <WorkbenchSection title={t('common.chooseFile')} icon={<Crop className="size-4 text-brand-500" aria-hidden="true" />}>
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
            <div className="mt-4">
              <div className="relative h-[340px] overflow-hidden rounded-2xl border border-line bg-[#10121c] sm:h-[420px] dark:border-white/10">
                <Cropper
                  image={url}
                  crop={crop}
                  zoom={zoom}
                  aspect={aspect}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(_area, areaPixels) => setPixels(areaPixels)}
                  showGrid
                  objectFit="contain"
                  minZoom={1}
                  maxZoom={4}
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted dark:text-white/35">
                <span>{t('toolUi.cropNote')}</span>
                {pixels && (
                  <span className="font-mono text-[10px]">
                    {Math.round(pixels.width)} × {Math.round(pixels.height)} px
                  </span>
                )}
              </div>
            </div>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div>
          <SettingsCard>
            <div className="space-y-4">
              <Field label={t('toolUi.aspectRatio')}>
                <div className="grid grid-cols-3 gap-1.5">
                  {ratios.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setRatioKey(item.value)
                        setCrop({ x: 0, y: 0 })
                        setZoom(1)
                        setResult(null)
                      }}
                      aria-pressed={ratioKey === item.value}
                      className={`rounded-lg border px-2 py-2 text-[11px] font-bold transition-colors ${
                        ratioKey === item.value
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/10 dark:text-brand-200'
                          : 'border-line bg-white/60 text-muted hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.03] dark:text-white/50'
                      }`}
                    >
                      {item.value === 'original' ? t('toolUi.original') : item.label}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={`${t('toolUi.zoom')} · ${zoom.toFixed(1)}×`}>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={0.05}
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="w-full"
                  disabled={!url}
                />
              </Field>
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
              <Field label={`${t('common.quality')} · ${Math.round(quality * 100)}%`}>
                <input
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(event) => setQuality(Number(event.target.value))}
                  className="w-full"
                  disabled={format === 'png'}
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
                {pixels ? `${Math.round(pixels.width)} × ${Math.round(pixels.height)} px` : t('toolUi.selectFileFirst')}
              </p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
                loading={process.status === 'working'}
                disabled={!pixels}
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
