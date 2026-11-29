import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileImage, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote, PreviewFrame } from '../../components/ui/Workbench'
import { ImageSource, ImageRejected } from '../../components/tools/ImageSource'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { renderImageToBlob } from '../../lib/image'
import { useProcess } from '../../lib/useProcess'
import { stripExtension } from '../../lib/utils'

export default function JpgToPng() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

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
      const { blob } = await renderImageToBlob(file, { format: 'png' })
      report(94, t('common.done'))
      setResult({ blob, filename: `${stripExtension(file.name)}.png` })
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
            accept=".jpg,.jpeg,image/jpeg"
            formats="JPG, JPEG"
          />
          <ImageRejected messages={rejected} />

          {file && (
            <PreviewFrame className="mt-4 min-h-64">
              {previewUrl && <img src={previewUrl} alt={t('common.preview')} className="max-h-80 rounded-lg object-contain" />}
            </PreviewFrame>
          )}
          <LocalNote />
        </WorkbenchSection>

        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <p className="text-[13px] font-bold text-ink dark:text-white">JPG → PNG</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted dark:text-white/40">
              PNG is lossless, so no further quality is lost when converting. The file will usually be larger than the original JPEG.
            </p>
            <div className="mt-3 flex items-center justify-center rounded-xl bg-white/60 py-3 font-display text-sm font-bold text-ink dark:bg-white/[0.03] dark:text-white">
              JPG <span className="mx-2 text-brand-500">→</span> PNG
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-white/60 p-4 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
            JPEG compression that already exists in the photo is preserved; conversion cannot restore lost detail.
          </div>
          {process.error && <Alert variant="error">{process.error}</Alert>}
          {process.status === 'working' && <ProgressBar value={process.progress} label={process.message} />}
        </div>
      </div>

      {file && (
        <div className="mt-5">
          {result ? (
            <ResultCard result={result} originalSize={file.size} onReset={reset} preview />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">Lossless PNG output · transparency preserved.</p>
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
