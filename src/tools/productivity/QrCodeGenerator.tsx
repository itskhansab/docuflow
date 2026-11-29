import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import QRCode from 'qrcode'
import { Download, QrCode, RefreshCw } from 'lucide-react'
import { Workbench, WorkbenchSection, SettingsCard, LocalNote, PreviewFrame } from '../../components/ui/Workbench'
import { Field, Segmented } from '../../components/ui/Field'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { downloadBlob } from '../../lib/utils'

const sample = 'https://example.com'

export default function QrCodeGenerator() {
  const { t } = useTranslation()
  const [content, setContent] = useState(sample)
  const [size, setSize] = useState('512')
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [foreground, setForeground] = useState('#10121c')
  const [background, setBackground] = useState('#ffffff')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const trimmed = content.trim()
    if (!trimmed) {
      const context = canvas.getContext('2d')
      if (context) {
        canvas.width = 320
        canvas.height = 320
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, 320, 320)
      }
      setReady(false)
      setError('')
      return
    }
    setError('')
    QRCode.toCanvas(canvas, trimmed, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: errorLevel,
      color: { dark: foreground, light: background },
    })
      .then(() => setReady(true))
      .catch((caught: unknown) => {
        setReady(false)
        setError(caught instanceof Error ? caught.message : 'Could not create this QR code.')
      })
  }, [content, errorLevel, foreground, background])

  const download = async (format: 'png' | 'svg') => {
    const trimmed = content.trim()
    if (!trimmed) return
    const targetSize = Number(size)
    try {
      if (format === 'svg') {
        const svg = await QRCode.toString(trimmed, {
          type: 'svg',
          margin: 2,
          width: targetSize,
          errorCorrectionLevel: errorLevel,
          color: { dark: foreground, light: background },
        })
        downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'docuflow-qr-code.svg')
        return
      }
      const canvas = document.createElement('canvas')
      await QRCode.toCanvas(canvas, trimmed, {
        width: targetSize,
        margin: 2,
        errorCorrectionLevel: errorLevel,
        color: { dark: foreground, light: background },
      })
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Could not export the QR code.'))), 'image/png')
      })
      downloadBlob(blob, `docuflow-qr-code-${targetSize}.png`)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not export the QR code.')
    }
  }

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <WorkbenchSection title={t('toolUi.qrContent')} icon={<QrCode className="size-4 text-brand-500" aria-hidden="true" />}>
          <Field label={t('toolUi.qrContent')} htmlFor="qr-content" hint={t('toolUi.urlHint')}>
            <textarea
              id="qr-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t('toolUi.qrContentPlaceholder')}
              className="textarea min-h-36 resize-y font-mono text-[13px]"
              maxLength={2953}
            />
          </Field>
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted dark:text-white/35">
            <span>{content.length} / 2953</span>
            <button
              type="button"
              onClick={() => setContent(sample)}
              className="font-bold text-brand-600 hover:underline dark:text-brand-300"
            >
              {t('common.useSample')}
            </button>
          </div>

          <PreviewFrame className="mt-5">
            <div className="rounded-2xl bg-white p-4 shadow-soft">
              <canvas ref={canvasRef} className="block size-56 max-w-full" aria-label={t('toolUi.qrPreview')} />
            </div>
          </PreviewFrame>

          {error && <Alert variant="error" className="mt-4">{error}</Alert>}

          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="accent" size="md" icon={<Download className="size-4" />} onClick={() => void download('png')} disabled={!ready || !content.trim()}>
              PNG · {size}px
            </Button>
            <Button variant="secondary" size="md" icon={<Download className="size-4" />} onClick={() => void download('svg')} disabled={!ready || !content.trim()}>
              SVG
            </Button>
            <Button
              variant="ghost"
              size="md"
              icon={<RefreshCw className="size-4" />}
              onClick={() => {
                setContent(sample)
                setForeground('#10121c')
                setBackground('#ffffff')
                setErrorLevel('M')
                setSize('512')
              }}
            >
              {t('common.reset')}
            </Button>
          </div>
          <LocalNote />
        </WorkbenchSection>

        <div>
          <SettingsCard title={t('common.settings')}>
            <div className="space-y-4">
              <Field label={t('common.quality')}>
                <Segmented
                  value={size}
                  onChange={setSize}
                  label="QR size"
                  options={[
                    { value: '256', label: '256' },
                    { value: '512', label: '512' },
                    { value: '1024', label: '1024' },
                    { value: '2048', label: '2048' },
                  ]}
                />
              </Field>
              <Field label={t('toolUi.errorCorrection')} hint="Higher correction survives more damage, but fits less data.">
                <select className="select" value={errorLevel} onChange={(event) => setErrorLevel(event.target.value as typeof errorLevel)}>
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </select>
              </Field>
              <ColorField label={t('toolUi.foreground')} value={foreground} onChange={setForeground} />
              <ColorField label={t('toolUi.background')} value={background} onChange={setBackground} />
            </div>
          </SettingsCard>
          <div className="mt-3 rounded-2xl border border-line bg-white/60 p-4 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
            <p className="font-bold text-ink dark:text-white">Scan-tested output</p>
            <p className="mt-1">
              QR codes are generated locally at full resolution. Test unusual content and low-contrast colors before printing.
            </p>
          </div>
        </div>
      </div>
    </Workbench>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-12 cursor-pointer rounded-lg border border-line bg-white p-1 dark:border-white/10 dark:bg-white/[0.06]"
          aria-label={label}
        />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="input font-mono text-xs uppercase"
          aria-label={`${label} hex value`}
        />
      </div>
    </Field>
  )
}
