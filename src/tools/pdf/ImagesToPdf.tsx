import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImagePlus, Plus, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { FileDrop } from '../../components/ui/FileDrop'
import { FileList, type FileListItem } from '../../components/ui/FileList'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field } from '../../components/ui/Field'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { imagesToPdf } from '../../lib/pdf'
import { useProcess } from '../../lib/useProcess'
import { formatBytes, uid } from '../../lib/utils'

export default function ImagesToPdf() {
  const { t } = useTranslation()
  const [items, setItems] = useState<FileListItem[]>([])
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'image'>('a4')
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto')
  const [margin, setMargin] = useState(24)
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  const addFiles = (files: File[]) => {
    setRejected([])
    setResult(null)
    process.reset()
    setItems((current) => [
      ...current,
      ...files.map((file) => ({ id: uid(), file })),
    ].slice(0, 60))
  }

  const move = (id: string, direction: -1 | 1) => {
    setItems((current) => {
      const index = current.findIndex((item) => item.id === id)
      const target = index + direction
      if (index < 0 || target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const reset = () => {
    setItems([])
    setResult(null)
    setRejected([])
    process.reset()
  }

  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0)

  const run = async () => {
    if (!items.length) return
    setResult(null)
    await process.run(async (report) => {
      report(4, t('toolUi.building'))
      const blob = await imagesToPdf(
        items.map((item) => item.file),
        { pageSize, orientation, margin },
        (fraction) => report(4 + fraction * 90, t('toolUi.building')),
      )
      setResult({ blob, filename: 'docuflow-images.pdf' })
    })
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('toolUi.mergeOrder')} icon={<ImagePlus className="size-4 text-brand-500" aria-hidden="true" />}>
        {items.length === 0 ? (
          <FileDrop
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            multiple
            formats="JPG, PNG, WebP"
            maxSizeLabel="50 MB each"
            maxSizeBytes={50 * 1024 * 1024}
            onFiles={addFiles}
            onRejected={setRejected}
            title={t('toolUi.dropFiles')}
            browseLabel={t('toolUi.browseImage')}
          />
        ) : (
          <>
            <FileList items={items} onRemove={(id) => setItems((current) => current.filter((item) => item.id !== id))} onMove={move} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-muted dark:text-white/35">
                {items.length} {t('common.files').toLowerCase()} · {formatBytes(totalSize)}
              </p>
              <label className="btn btn-secondary btn-sm cursor-pointer">
                <Plus className="size-3.5" aria-hidden="true" />
                {t('toolUi.addMore')}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    if (event.target.files) addFiles(Array.from(event.target.files))
                    event.target.value = ''
                  }}
                />
              </label>
            </div>
          </>
        )}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
      </WorkbenchSection>

      {items.length > 0 && (
        <div className="mt-5">
          <div className="grid gap-4 rounded-2xl border border-line bg-canvas/60 p-4 sm:grid-cols-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Field label={t('toolUi.pageSize')}>
              <select className="select" value={pageSize} onChange={(event) => setPageSize(event.target.value as typeof pageSize)}>
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
                <option value="image">Image size</option>
              </select>
            </Field>
            <Field label={t('toolUi.orientation')}>
              <select className="select" value={orientation} onChange={(event) => setOrientation(event.target.value as typeof orientation)}>
                <option value="auto">Auto</option>
                <option value="portrait">{t('toolUi.portrait')}</option>
                <option value="landscape">{t('toolUi.landscape')}</option>
              </select>
            </Field>
            <Field label={`${t('toolUi.margin')} · ${margin}pt`}>
              <input type="range" min={0} max={72} step={4} value={margin} onChange={(event) => setMargin(Number(event.target.value))} className="w-full" disabled={pageSize === 'image'} />
            </Field>
          </div>
          <p className="mt-2 text-[11px] text-muted dark:text-white/35">{t('toolUi.pageSizeNote')}</p>

          {process.error && <Alert variant="error" className="mt-4">{process.error}</Alert>}
          {process.status === 'working' && (
            <ProgressBar value={process.progress} label={process.message || t('toolUi.building')} className="mt-4" />
          )}

          {result ? (
            <ResultCard result={result} originalSize={totalSize} onReset={reset} className="mt-4" />
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-[11px] text-muted dark:text-white/40">{items.length} images → one PDF</p>
              <Button variant="accent" size="lg" icon={<Sparkles className="size-4" />} onClick={() => void run()} loading={process.status === 'working'}>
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
