import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Gauge, Minimize2, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { PdfSource } from '../../components/tools/PdfSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { compressPdf } from '../../lib/pdf'
import { usePdfDocument } from '../../lib/usePdfDocument'
import { useProcess } from '../../lib/useProcess'
import { formatBytes, stripExtension } from '../../lib/utils'

const presets = {
  strong: { quality: 0.4, scale: 1.1 },
  balanced: { quality: 0.65, scale: 1.4 },
  light: { quality: 0.82, scale: 1.8 },
}

export default function CompressPdf() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [preset, setPreset] = useState<keyof typeof presets>('balanced')
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const { pageCount, loading, encrypted, error: readError } = usePdfDocument(file)
  const process = useProcess()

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
      const buffer = await file.arrayBuffer()
      report(3, t('toolUi.rasterizing'))
      const options = presets[preset]
      const blob = await compressPdf(buffer, options, (fraction, message) =>
        report(3 + fraction * 92, message),
      )
      setResult({
        blob,
        filename: `${stripExtension(file.name)}-compressed.pdf`,
      })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<Minimize2 className="size-4 text-brand-500" aria-hidden="true" />}>
        <PdfSource
          file={file}
          onFile={(next) => {
            setFile(next)
            setResult(null)
            process.reset()
          }}
          pageCount={pageCount}
          loading={loading}
          error={readError || undefined}
          onRejected={setRejected}
        />
        {encrypted && <Alert variant="warning" className="mt-3">{t('toolUi.encryptedPdf')} Use Unlock PDF first.</Alert>}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
      </WorkbenchSection>

      {file && (
        <div className="mt-5">
          <div className="rounded-2xl border border-line bg-canvas/60 p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.02]">
            <Field label={t('common.quality')} hint={t('toolUi.qualityHint')}>
              <Segmented
                value={preset}
                onChange={setPreset}
                label={t('common.quality')}
                options={[
                  { value: 'strong', label: 'Strong' },
                  { value: 'balanced', label: 'Balanced' },
                  { value: 'light', label: 'Light' },
                ]}
              />
            </Field>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: 'Quality', value: `${Math.round(presets[preset].quality * 100)}%` },
                { label: 'Resolution', value: `${presets[preset].scale.toFixed(1)}×` },
                { label: 'Pages', value: pageCount ? String(pageCount) : '—' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-white/60 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-[9px] font-bold tracking-wide text-muted uppercase dark:text-white/30">{item.label}</p>
                  <p className="mt-0.5 text-sm font-bold text-ink dark:text-white">{item.value}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted dark:text-white/35">{t('toolUi.compressionNote')}</p>
          </div>

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.rasterizing')} className="mt-4" />
          )}

          {result ? (
            <>
              {result.blob.size >= file.size && (
                <Alert variant="warning" className="mt-4">
                  This PDF is already efficient. The image-based version is {formatBytes(result.blob.size)} — larger than the original {formatBytes(file.size)}. Try the Light preset or keep the original.
                </Alert>
              )}
              <ResultCard result={result} originalSize={file.size} onReset={reset} className="mt-4" />
            </>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="flex items-center gap-2 text-[11px] text-muted dark:text-white/40">
                <Gauge className="size-3.5" aria-hidden="true" /> Original: {formatBytes(file.size)}
              </p>
              <Button
                variant="accent"
                size="lg"
                icon={<Sparkles className="size-4" />}
                onClick={() => void run()}
                loading={process.status === 'working'}
              >
                {t('common.process')}
              </Button>
            </div>
          )}
          <LocalNote />
        </div>
      )}
    </Workbench>
  )
}
