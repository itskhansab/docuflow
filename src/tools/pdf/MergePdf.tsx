import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Combine, Plus, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { FileDrop } from '../../components/ui/FileDrop'
import { FileList, type FileListItem } from '../../components/ui/FileList'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { ResultCard } from '../../components/ui/ResultCard'
import { mergePdfs } from '../../lib/pdf'
import { useProcess } from '../../lib/useProcess'
import { formatBytes, uid } from '../../lib/utils'

export default function MergePdf() {
  const { t } = useTranslation()
  const [items, setItems] = useState<FileListItem[]>([])
  const [result, setResult] = useState<{ blob: Blob; filename: string } | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const process = useProcess()

  const addFiles = (files: File[]) => {
    setRejected([])
    setResult(null)
    process.reset()
    setItems((current) => {
      const next = [...current]
      for (const file of files) {
        const duplicate = next.some(
          (item) =>
            item.file.name === file.name &&
            item.file.size === file.size &&
            item.file.lastModified === file.lastModified,
        )
        if (!duplicate) next.push({ id: uid(), file })
      }
      return next.slice(0, 30)
    })
  }

  const move = (id: string, direction: -1 | 1) => {
    setItems((current) => {
      const index = current.findIndex((item) => item.id === id)
      if (index < 0) return current
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0)

  const run = async () => {
    setResult(null)
    await process.run(async (report) => {
      report(4, t('toolUi.building'))
      const bytes = await mergePdfs(
        items.map((item) => item.file),
        (fraction) => report(5 + fraction * 88, t('toolUi.building')),
      )
      report(96, t('common.done'))
      setResult({
        blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        filename: 'docuflow-merged.pdf',
      })
    })
  }

  const reset = () => {
    setItems([])
    setResult(null)
    setRejected([])
    process.reset()
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('toolUi.mergeOrder')} icon={<Combine className="size-4 text-brand-500" aria-hidden="true" />}>
        {items.length === 0 ? (
          <FileDrop
            accept=".pdf,application/pdf"
            multiple
            formats="PDF"
            maxSizeLabel="100 MB each"
            maxSizeBytes={100 * 1024 * 1024}
            onFiles={addFiles}
            onRejected={setRejected}
            title={t('toolUi.dropFiles')}
            browseLabel={t('toolUi.browsePdf')}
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
                  accept=".pdf,application/pdf"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    if (event.target.files) addFiles(Array.from(event.target.files))
                    event.target.value = ''
                  }}
                />
              </label>
            </div>
            <p className="mt-2 text-[10px] text-muted dark:text-white/30">{t('toolUi.dragReorder')}</p>
          </>
        )}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
        {process.error && <Alert variant="error" className="mt-3">{process.error}</Alert>}
      </WorkbenchSection>

      <div className="mt-5">
        {process.status === 'working' && (
          <ProgressBar value={process.progress} label={process.message || t('toolUi.building')} className="mb-4" />
        )}
        {result ? (
          <ResultCard
            result={result}
            originalSize={totalSize}
            onReset={reset}
            preview={false}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <p className="text-[11px] leading-relaxed text-muted dark:text-white/40">{t('toolUi.mergeNote')}</p>
            <Button
              variant="accent"
              size="lg"
              icon={<Sparkles className="size-4" />}
              disabled={items.length < 2 || process.status === 'working'}
              loading={process.status === 'working'}
              onClick={() => void run()}
            >
              {t('common.process')}
            </Button>
          </div>
        )}
        <LocalNote />
      </div>
    </Workbench>
  )
}
