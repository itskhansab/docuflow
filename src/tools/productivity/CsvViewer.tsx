import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Papa from 'papaparse'
import { ArrowDownAZ, ArrowUpAZ, Download, FileSpreadsheet, Search, Table2, X } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { FileDrop } from '../../components/ui/FileDrop'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field } from '../../components/ui/Field'
import { downloadText, formatBytes, formatNumber } from '../../lib/utils'

type SortState = { column: number; direction: 'asc' | 'desc' } | null

export default function CsvViewer() {
  const { t, i18n } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [rawRows, setRawRows] = useState<string[][]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [delimiter, setDelimiter] = useState(',')
  const [parseErrors, setParseErrors] = useState<string[]>([])
  const [hasHeader, setHasHeader] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortState>(null)
  const [page, setPage] = useState(1)
  const pageSize = 25

  const parseFile = async (nextFile: File, header: boolean) => {
    setError('')
    setParseErrors([])
    try {
      const text = (await nextFile.text()).replace(/^\uFEFF/, '')
      const result = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy' })
      if (result.errors.length) {
        setParseErrors(result.errors.slice(0, 3).map((item) => `${item.message} (row ${item.row ?? '?'})`))
      }
      const rows = result.data.filter((row) => Array.isArray(row) && row.some((cell) => String(cell).trim() !== ''))
      if (!rows.length) throw new Error(t('toolUi.emptyCsv'))
      const maxColumns = Math.max(...rows.map((row) => row.length))
      let nextHeaders: string[]
      let body: string[][]
      if (header) {
        const seen = new Map<string, number>()
        nextHeaders = Array.from({ length: maxColumns }, (_, index) => {
          const base = String(rows[0]?.[index] ?? '').trim() || `Column ${index + 1}`
          const count = (seen.get(base) ?? 0) + 1
          seen.set(base, count)
          return count > 1 ? `${base} (${count})` : base
        })
        body = rows.slice(1)
      } else {
        nextHeaders = Array.from({ length: maxColumns }, (_, index) => `Column ${index + 1}`)
        body = rows
      }
      setFile(nextFile)
      setHeaders(nextHeaders)
      setRawRows(body.map((row) => Array.from({ length: maxColumns }, (_, index) => String(row[index] ?? ''))))
      setDelimiter(result.meta.delimiter || ',')
      setPage(1)
      setSort(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('toolUi.parseError'))
      setFile(null)
    }
  }

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase(i18n.language)
    let rows = rawRows
    if (normalized) {
      rows = rows.filter((row) => row.some((cell) => cell.toLocaleLowerCase(i18n.language).includes(normalized)))
    }
    if (sort) {
      rows = [...rows].sort((a, b) => {
        const left = a[sort.column] ?? ''
        const right = b[sort.column] ?? ''
        const result = left.localeCompare(right, i18n.language, { numeric: true, sensitivity: 'base' })
        return sort.direction === 'asc' ? result : -result
      })
    }
    return rows
  }, [rawRows, query, sort, i18n.language])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    setPage(1)
  }, [query, sort])

  const downloadJson = () => {
    const objects = filtered.map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ''])))
    downloadText(JSON.stringify(objects, null, 2), 'docuflow-data.json', 'application/json')
  }

  const reset = () => {
    setFile(null)
    setRawRows([])
    setHeaders([])
    setError('')
    setQuery('')
    setSort(null)
    setPage(1)
  }

  return (
    <Workbench>
      {!file ? (
        <WorkbenchSection title={t('toolUi.csvPreview')} icon={<Table2 className="size-4 text-brand-500" aria-hidden="true" />}>
          <FileDrop
            accept=".csv,.tsv,text/csv,text/tab-separated-values"
            formats="CSV, TSV"
            maxSizeLabel="25 MB"
            maxSizeBytes={25 * 1024 * 1024}
            onFiles={(files) => void parseFile(files[0], hasHeader)}
            onRejected={(messages) => setError(messages.join(' '))}
            title={t('toolUi.dropCsv')}
            browseLabel={t('toolUi.browseCsv')}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] font-bold text-ink-soft dark:text-white/60">
              <input type="checkbox" checked={hasHeader} onChange={(event) => setHasHeader(event.target.checked)} className="size-4 accent-brand-600" />
              {t('toolUi.firstRowHeader')}
            </label>
            <span className="text-[11px] text-muted dark:text-white/35">Files are parsed locally. Delimiter is detected automatically.</span>
          </div>
          {error && <Alert variant="error" className="mt-4">{error}</Alert>}
          <LocalNote />
        </WorkbenchSection>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-canvas/60 p-3 dark:border-white/10 dark:bg-white/[0.02]">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
              <FileSpreadsheet className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-bold text-ink dark:text-white">{file.name}</p>
              <p className="text-[10px] text-muted dark:text-white/35">
                {formatBytes(file.size)} · {formatNumber(rawRows.length, i18n.language)} {t('toolUi.rows').toLowerCase()} · {headers.length} {t('toolUi.columns').toLowerCase()}
              </p>
            </div>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-[11px] font-bold text-muted hover:text-ink dark:hover:text-white">
              <X className="size-3.5" aria-hidden="true" /> {t('common.reset')}
            </button>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat label={t('toolUi.rows')} value={formatNumber(rawRows.length, i18n.language)} />
            <MiniStat label={t('toolUi.columns')} value={formatNumber(headers.length, i18n.language)} />
            <MiniStat label={t('toolUi.delimiter')} value={delimiter === '\t' ? 'Tab' : delimiter} />
            <MiniStat label={t('common.format')} value={file.name.split('.').pop()?.toUpperCase() ?? 'CSV'} />
          </div>

          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-muted dark:text-white/35" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('toolUi.searchRows')} className="input h-9 ps-9 text-xs" aria-label={t('toolUi.searchRows')} />
            </div>
            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-muted dark:text-white/40">
                <input type="checkbox" checked={hasHeader} onChange={(event) => { setHasHeader(event.target.checked); void parseFile(file, event.target.checked) }} className="size-3.5 accent-brand-600" />
                {t('toolUi.firstRowHeader')}
              </label>
              <Button variant="secondary" size="sm" icon={<Download className="size-3.5" />} onClick={downloadJson}>
                .json
              </Button>
            </div>
          </div>

          {parseErrors.length > 0 && (
            <Alert variant="warning" className="mb-3">
              {parseErrors.join(' · ')}
            </Alert>
          )}

          <div className="max-h-[560px] overflow-auto rounded-2xl border border-line dark:border-white/10">
            <table className="w-full border-collapse text-start text-[12px]">
              <thead className="sticky top-0 z-10 bg-[#f5f6fa] dark:bg-[#181c2b]">
                <tr>
                  <th scope="col" className="w-10 border-b border-line px-2 py-2 text-center text-[9px] font-bold text-muted dark:border-white/10 dark:text-white/30">#</th>
                  {headers.map((header, index) => (
                    <th key={`${header}-${index}`} scope="col" className="min-w-[120px] border-b border-line px-3 py-2 text-start dark:border-white/10">
                      <button
                        type="button"
                        onClick={() =>
                          setSort((current) =>
                            current?.column === index
                              ? current.direction === 'asc'
                                ? { column: index, direction: 'desc' }
                                : null
                              : { column: index, direction: 'asc' },
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-ink uppercase hover:text-brand-600 dark:text-white/70 dark:hover:text-brand-300"
                      >
                        {header}
                        {sort?.column === index ? (
                          sort.direction === 'asc' ? <ArrowUpAZ className="size-3" /> : <ArrowDownAZ className="size-3" />
                        ) : (
                          <ArrowDownAZ className="size-3 opacity-20" />
                        )}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-line/60 last:border-0 hover:bg-brand-50/40 dark:border-white/[0.05] dark:hover:bg-white/[0.03]">
                    <td className="px-2 py-2 text-center font-mono text-[9px] text-muted dark:text-white/25">{(currentPage - 1) * pageSize + rowIndex + 1}</td>
                    {headers.map((_, columnIndex) => (
                      <td key={columnIndex} className="max-w-[320px] truncate px-3 py-2 text-ink-soft dark:text-white/65" title={row[columnIndex]}>
                        {row[columnIndex]}
                      </td>
                    ))}
                  </tr>
                ))}
                {!visibleRows.length && (
                  <tr>
                    <td colSpan={headers.length + 1} className="px-4 py-12 text-center text-xs font-semibold text-muted dark:text-white/35">
                      {t('common.noResults', { query })}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold text-muted dark:text-white/35">
              {formatNumber(filtered.length, i18n.language)} {t('toolUi.rows').toLowerCase()} · {t('common.page')} {currentPage} / {pageCount}
            </p>
            <div className="flex gap-1.5">
              <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                {t('common.previous')}
              </Button>
              <Button variant="secondary" size="sm" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>
                {t('common.next')}
              </Button>
            </div>
          </div>
          <LocalNote />
        </>
      )}
    </Workbench>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-white/60 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-[9px] font-bold tracking-[0.12em] text-muted uppercase dark:text-white/35">{label}</p>
      <p className="mt-0.5 truncate text-sm font-bold text-ink dark:text-white">{value}</p>
    </div>
  )
}
