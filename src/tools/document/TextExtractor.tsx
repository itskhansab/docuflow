import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Copy, Download, Eraser, ScanText, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { FileDrop } from '../../components/ui/FileDrop'
import { FileList } from '../../components/ui/FileList'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { extractDocxText, extractPdfText, loadPdfJs, textPagesToPlainText } from '../../lib/pdf'
import { useProcess } from '../../lib/useProcess'
import { downloadText, formatNumber, getExtension, stripExtension } from '../../lib/utils'

const MAX_SIZE = 50 * 1024 * 1024

export default function TextExtractor() {
  const { t, i18n } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [pages, setPages] = useState<number | null>(null)
  const [rejected, setRejected] = useState<string[]>([])
  const [copied, setCopied] = useState(false)
  const process = useProcess()

  const extension = file ? getExtension(file.name) : ''
  const stats = useMemo(() => {
    const characters = [...text].length
    const words = text.trim() ? text.trim().split(/\s+/u).filter(Boolean).length : 0
    return { characters, words }
  }, [text])

  const reset = () => {
    setFile(null)
    setText('')
    setPages(null)
    setRejected([])
    process.reset()
  }

  const extract = async () => {
    if (!file) return
    setText('')
    setPages(null)
    await process.run(async (report) => {
      const extension = getExtension(file.name)
      if (extension === 'pdf') {
        report(8, t('toolUi.scanning'))
        const buffer = await file.arrayBuffer()
        const document = await loadPdfJs(buffer)
        try {
          const extracted = await extractPdfText(document, (fraction) => report(8 + fraction * 85, t('toolUi.extracting')))
          const combined = extracted.map((page) => page.text).join('\n').trim()
          if (!combined) throw new Error(t('toolUi.noTextFound'))
          setPages(extracted.length)
          setText(textPagesToPlainText(extracted))
        } finally {
          await document.destroy()
        }
        return
      }
      if (extension === 'docx') {
        report(20, t('toolUi.extracting'))
        const value = (await extractDocxText(file)).trim()
        if (!value) throw new Error(t('toolUi.noTextFound'))
        setText(value)
        return
      }
      report(25, t('toolUi.extracting'))
      const value = (await file.text()).trim()
      if (!value) throw new Error(t('toolUi.noTextFound'))
      setText(value)
    })
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Download remains available.
    }
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<ScanText className="size-4 text-brand-500" aria-hidden="true" />}>
        {!file ? (
          <FileDrop
            accept=".pdf,.docx,.txt,.md,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,text/csv"
            formats="PDF, DOCX, TXT, MD"
            maxSizeLabel="50 MB"
            maxSizeBytes={MAX_SIZE}
            onFiles={(files) => {
              setFile(files[0])
              setText('')
              setPages(null)
              setRejected([])
              process.reset()
            }}
            onRejected={setRejected}
            title={t('toolUi.dropFiles')}
          />
        ) : (
          <FileList
            items={[
              {
                id: 'source',
                file,
                meta: pages ? t('common.pageCount', { count: formatNumber(pages, i18n.language) }) : undefined,
              },
            ]}
            onRemove={reset}
          />
        )}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
        {file && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
            <p className="max-w-md text-[11px] leading-relaxed text-muted dark:text-white/40">{t('toolUi.textExtractorNote')}</p>
            <Button
              variant="accent"
              size="md"
              icon={<Sparkles className="size-4" />}
              onClick={() => void extract()}
              loading={process.status === 'working'}
              disabled={!['pdf', 'docx', 'txt', 'md', 'csv'].includes(extension)}
            >
              {t('common.process')}
            </Button>
          </div>
        )}
        {process.error && <Alert variant="error" className="mt-3">{process.error}</Alert>}
        {process.status === 'working' && <ProgressBar value={process.progress} label={process.message || t('toolUi.extracting')} className="mt-3" />}
      </WorkbenchSection>

      {text && (
        <WorkbenchSection
          title={t('toolUi.extractedText')}
          className="mt-5"
          action={
            <div className="flex gap-2">
              <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline dark:text-brand-300">
                <Copy className="size-3" aria-hidden="true" /> {copied ? t('common.copied') : t('common.copy')}
              </button>
              <button
                type="button"
                onClick={() => downloadText(text, `${stripExtension(file?.name ?? 'document')}-text.txt`)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline dark:text-brand-300"
              >
                <Download className="size-3" aria-hidden="true" /> .txt
              </button>
            </div>
          }
        >
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="textarea min-h-[340px] resize-y font-mono text-[12px] leading-6"
            aria-label={t('toolUi.extractedText')}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted dark:text-white/35">
            <span>
              {formatNumber(stats.words, i18n.language)} {t('common.words')} · {formatNumber(stats.characters, i18n.language)} {t('common.characters')}
            </span>
            <button
              type="button"
              onClick={() => {
                setText('')
                process.reset()
              }}
              className="inline-flex items-center gap-1 font-bold hover:text-ink dark:hover:text-white"
            >
              <Eraser className="size-3" aria-hidden="true" /> {t('common.clearAll')}
            </button>
          </div>
        </WorkbenchSection>
      )}
      <LocalNote />
    </Workbench>
  )
}
