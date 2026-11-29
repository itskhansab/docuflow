import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileSearch, Fingerprint, HardDrive, Info, RefreshCw } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { FileDrop } from '../../components/ui/FileDrop'
import { FileList } from '../../components/ui/FileList'
import { Alert } from '../../components/ui/Alert'
import { CopyButton } from '../../components/ui/Field'
import { getImageDimensions } from '../../lib/image'
import { getPdfPageCount } from '../../lib/pdf'
import { formatBytes, formatDate, formatNumber, getExtension } from '../../lib/utils'

type InfoState = {
  checksum: string
  detected: string
  mime: string
  dimensions?: { width: number; height: number }
  pages?: number
  metadata: string[]
}

const MAX_SIZE = 250 * 1024 * 1024

function detectSignature(bytes: Uint8Array, extension: string): string {
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...Array.from(bytes.slice(start, start + length)))
  if (ascii(0, 4) === '%PDF') return 'PDF document'
  if (bytes[0] === 0x89 && ascii(1, 3) === 'PNG') return 'PNG image'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG image'
  if (ascii(0, 3) === 'GIF') return 'GIF image'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'WebP image'
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    if (extension === 'docx') return 'DOCX document (ZIP container)'
    if (extension === 'xlsx') return 'XLSX spreadsheet (ZIP container)'
    if (extension === 'pptx') return 'PPTX presentation (ZIP container)'
    return 'ZIP archive'
  }
  if (ascii(0, 5) === '%!PS-Ad') return 'PostScript document'
  if (ascii(0, 4) === 'OggS') return 'Ogg media'
  if (bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a) return 'TIFF image'
  if (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a) return 'TIFF image'
  const extensionMap: Record<string, string> = {
    txt: 'Plain text',
    md: 'Markdown text',
    csv: 'CSV data',
    tsv: 'TSV data',
    json: 'JSON data',
    xml: 'XML document',
    html: 'HTML document',
    svg: 'SVG image',
    mp3: 'MP3 audio',
    mp4: 'MP4 video',
    wav: 'WAV audio',
  }
  return extensionMap[extension] ?? (extension ? `${extension.toUpperCase()} file` : 'Unknown binary data')
}

export default function FileInfo() {
  const { t, i18n } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [info, setInfo] = useState<InfoState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rejected, setRejected] = useState<string[]>([])
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setInfo(null)
      setError('')
      setPreview(null)
      return
    }
    let cancelled = false
    setLoading(true)
    setError('')
    setInfo(null)
    const analyze = async () => {
      try {
        const extension = getExtension(file.name)
        const head = new Uint8Array(await file.slice(0, 16).arrayBuffer())
        const detected = detectSignature(head, extension)
        const hashBuffer = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
        const checksum = Array.from(new Uint8Array(hashBuffer), (byte) => byte.toString(16).padStart(2, '0')).join('')
        const metadata: string[] = []
        let dimensions: { width: number; height: number } | undefined
        let pages: number | undefined
        if (file.type.startsWith('image/') || /^(jpe?g|png|webp|gif|bmp|avif)$/i.test(extension)) {
          dimensions = await getImageDimensions(file).catch(() => undefined)
        }
        if (extension === 'pdf' || file.type === 'application/pdf') {
          pages = await getPdfPageCount(await file.arrayBuffer()).catch(() => undefined)
        }
        if (dimensions) metadata.push(`${t('toolUi.dimensions')}: ${dimensions.width} × ${dimensions.height} px`)
        if (pages) metadata.push(`${t('common.pages')}: ${pages}`)
        metadata.push(`${t('toolUi.lastModified')}: ${formatDate(file.lastModified, i18n.language)}`)
        if (!cancelled) {
          setInfo({
            checksum,
            detected,
            mime: file.type || 'Unknown',
            dimensions,
            pages,
            metadata,
          })
          if (file.type.startsWith('image/')) {
            setPreview(URL.createObjectURL(file))
          }
        }
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : t('common.invalidFile'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void analyze()
    return () => {
      cancelled = true
    }
  }, [file, t, i18n.language])

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const reset = () => {
    setFile(null)
    setInfo(null)
    setError('')
    setRejected([])
    setPreview(null)
  }

  return (
    <Workbench>
      <WorkbenchSection title={t('common.chooseFile')} icon={<FileSearch className="size-4 text-brand-500" aria-hidden="true" />}>
        {!file ? (
          <FileDrop
            accept="*/*"
            formats={t('common.anyFile')}
            maxSizeLabel="250 MB"
            maxSizeBytes={MAX_SIZE}
            onFiles={(files) => {
              setFile(files[0])
              setRejected([])
            }}
            onRejected={setRejected}
            title={t('common.dragDrop')}
          />
        ) : (
          <FileList items={[{ id: 'file', file, meta: info?.detected }]} onRemove={reset} />
        )}
        {rejected.length > 0 && <Alert variant="error" className="mt-3">{rejected.join(' ')}</Alert>}
        {error && <Alert variant="error" className="mt-3">{error}</Alert>}
        <LocalNote />
      </WorkbenchSection>

      {file && (
        <div className="mt-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-canvas/60 py-10 text-xs font-semibold text-muted dark:border-white/10 dark:bg-white/[0.02] dark:text-white/40">
              <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
              {t('common.loading')}
            </div>
          ) : info ? (
            <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
              <div className="rounded-2xl border border-line bg-white/60 p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">{t('toolUi.fileInfoTitle')}</p>
                    <p className="mt-1 truncate font-display text-lg font-bold text-ink dark:text-white" title={file.name}>{file.name}</p>
                  </div>
                  <span className="badge shrink-0">{info.detected}</span>
                </div>

                <dl className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <InfoRow icon={<HardDrive className="size-3.5" />} label={t('common.size')} value={formatBytes(file.size)} />
                  <InfoRow icon={<Info className="size-3.5" />} label={t('toolUi.mimeType')} value={info.mime} />
                  <InfoRow icon={<FileSearch className="size-3.5" />} label={t('common.format')} value={info.detected} />
                  <InfoRow icon={<RefreshCw className="size-3.5" />} label={t('toolUi.lastModified')} value={formatDate(file.lastModified, i18n.language)} />
                  {info.dimensions && (
                    <InfoRow
                      icon={<HardDrive className="size-3.5" />}
                      label={t('toolUi.dimensions')}
                      value={`${formatNumber(info.dimensions.width, i18n.language)} × ${formatNumber(info.dimensions.height, i18n.language)} px`}
                    />
                  )}
                  {info.pages && (
                    <InfoRow
                      icon={<FileSearch className="size-3.5" />}
                      label={t('toolUi.pagesInFile')}
                      value={formatNumber(info.pages, i18n.language)}
                    />
                  )}
                </dl>

                <div className="mt-5 rounded-xl border border-line bg-canvas/60 p-3.5 dark:border-white/10 dark:bg-white/[0.02]">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-muted uppercase dark:text-white/35">
                    <Fingerprint className="size-3" aria-hidden="true" />
                    {t('toolUi.checksum')}
                  </p>
                  <p className="mt-1.5 break-all font-mono text-[10px] leading-relaxed text-ink-soft dark:text-white/55">{info.checksum}</p>
                  <div className="mt-2.5">
                    <CopyButton text={info.checksum} label={t('common.copy')} />
                  </div>
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold tracking-[0.12em] text-muted uppercase dark:text-white/35">{t('toolUi.documentSummary')}</p>
                  <ul className="space-y-1.5">
                    {info.metadata.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[11px] text-muted dark:text-white/45">
                        <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                {preview ? (
                  <div className="overflow-hidden rounded-2xl border border-line bg-[linear-gradient(45deg,rgba(16,18,28,0.04)_25%,transparent_25%,transparent_75%,rgba(16,18,28,0.04)_75%),linear-gradient(45deg,rgba(16,18,28,0.04)_25%,transparent_25%,transparent_75%,rgba(16,18,28,0.04)_75%)] bg-[length:16px_16px] bg-[position:0_0,8px_8px] p-3 dark:border-white/10">
                    <img src={preview} alt={t('common.preview')} className="mx-auto max-h-56 rounded-lg object-contain" />
                  </div>
                ) : (
                  <div className="grid min-h-40 place-items-center rounded-2xl border border-dashed border-line bg-white/40 p-4 text-center dark:border-white/10 dark:bg-white/[0.02]">
                    <p className="text-[11px] leading-relaxed text-muted dark:text-white/35">{t('toolUi.fileInfoNote')}</p>
                  </div>
                )}
                <div className="rounded-2xl border border-line bg-white/60 p-4 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
                  <p className="font-bold text-ink dark:text-white">{t('common.privacyNote')}</p>
                  <p className="mt-1">The checksum is computed with the Web Crypto API inside this tab. Only the hash is shown — file contents never leave your device.</p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </Workbench>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase dark:text-white/35">
        <span className="text-brand-500 dark:text-brand-300">{icon}</span>
        {label}
      </dt>
      <dd className="mt-0.5 truncate text-[12px] font-bold text-ink dark:text-white" title={value}>{value}</dd>
    </div>
  )
}
