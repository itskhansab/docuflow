import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Braces, CheckCircle2, Copy, Download, Minimize2, Sparkles, TriangleAlert } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { Field, Segmented } from '../../components/ui/Field'
import { downloadText, formatNumber } from '../../lib/utils'

const sample = JSON.stringify(
  {
    product: 'DocuFlow',
    version: '1.0',
    free: true,
    tools: 31,
    languages: ['English', 'اردو', 'العربية', 'Español', 'Français'],
    privacy: { localProcessing: true, uploads: 0, accounts: null },
  },
  null,
  2,
)

type JsonValidation = {
  valid: boolean
  message: string
  line?: number
  column?: number
}

function validateJson(text: string): JsonValidation {
  if (!text.trim()) return { valid: false, message: '' }
  try {
    JSON.parse(text)
    return { valid: true, message: '' }
  } catch (error) {
    const raw = error instanceof Error ? error.message : 'Invalid JSON'
    const lineMatch = raw.match(/line (\d+) column (\d+)/i)
    const positionMatch = raw.match(/position (\d+)/i)
    let line: number | undefined
    let column: number | undefined
    if (lineMatch) {
      line = Number(lineMatch[1])
      column = Number(lineMatch[2])
    } else if (positionMatch) {
      const position = Number(positionMatch[1])
      const before = text.slice(0, position)
      line = before.split('\n').length
      column = position - before.lastIndexOf('\n')
    }
    return { valid: false, message: raw, line, column }
  }
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, sortKeys(item)]),
    )
  }
  return value
}

export default function JsonFormatter() {
  const { t, i18n } = useTranslation()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2')
  const [sort, setSort] = useState(false)
  const [copied, setCopied] = useState(false)
  const validation = useMemo(() => validateJson(input), [input])

  const format = (minify = false) => {
    if (!input.trim()) return
    try {
      const parsed = JSON.parse(input)
      const value = sort ? sortKeys(parsed) : parsed
      const spacing = minify ? undefined : indent === 'tab' ? '\t' : Number(indent)
      setOutput(JSON.stringify(value, null, spacing))
    } catch {
      setOutput('')
    }
  }

  const copy = async () => {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard can be blocked; the download action still works.
    }
  }

  return (
    <Workbench>
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <WorkbenchSection
          title="JSON input"
          icon={<Braces className="size-4 text-brand-500" aria-hidden="true" />}
          action={
            input ? (
              validation.valid ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" aria-hidden="true" /> {t('toolUi.validJson')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  <TriangleAlert className="size-3" aria-hidden="true" /> {t('toolUi.invalidJson')}
                </span>
              )
            ) : null
          }
        >
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder='{ "hello": "world" }'
            className="textarea min-h-[330px] resize-y font-mono text-[12px] leading-6"
            aria-label="JSON input"
            spellCheck={false}
          />
          {input && !validation.valid && validation.message && (
            <Alert variant="error" className="mt-3">
              <p className="font-mono text-[11px]">{validation.message}</p>
              {validation.line && (
                <p className="mt-1 text-[11px] font-bold">
                  Line {validation.line}, column {validation.column}
                </p>
              )}
            </Alert>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted dark:text-white/35">
            <span>{formatNumber([...input].length, i18n.language)} {t('common.characters')}</span>
            <button type="button" onClick={() => setInput(sample)} className="font-bold text-brand-600 hover:underline dark:text-brand-300">
              {t('common.useSample')}
            </button>
          </div>
        </WorkbenchSection>

        <WorkbenchSection
          title={t('toolUi.jsonOutput')}
          icon={<Sparkles className="size-4 text-brand-500" aria-hidden="true" />}
          action={
            <div className="flex gap-2">
              <button type="button" onClick={() => void copy()} disabled={!output} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline disabled:opacity-40 dark:text-brand-300">
                <Copy className="size-3" aria-hidden="true" /> {copied ? t('common.copied') : t('common.copy')}
              </button>
              <button type="button" onClick={() => downloadText(output, 'docuflow.json', 'application/json')} disabled={!output} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline disabled:opacity-40 dark:text-brand-300">
                <Download className="size-3" aria-hidden="true" /> .json
              </button>
            </div>
          }
        >
          <pre className="min-h-[330px] max-h-[520px] overflow-auto rounded-xl border border-line bg-[#0f1220] p-4 font-mono text-[12px] leading-6 text-[#d7dcf0] dark:border-white/10">
            {output || <span className="text-white/25">Formatted JSON will appear here.</span>}
          </pre>
        </WorkbenchSection>
      </div>

      <div className="mt-5 grid gap-3 rounded-2xl border border-line bg-canvas/60 p-4 sm:grid-cols-[1fr_auto] sm:items-end dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex flex-wrap items-end gap-4">
          <Field label={t('toolUi.indent')} className="w-auto">
            <Segmented
              value={indent}
              onChange={setIndent}
              label={t('toolUi.indent')}
              options={[
                { value: '2', label: '2 spaces' },
                { value: '4', label: '4 spaces' },
                { value: 'tab', label: 'Tab' },
              ]}
            />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 pb-2.5 text-[12px] font-bold text-ink-soft dark:text-white/60">
            <input type="checkbox" checked={sort} onChange={(event) => setSort(event.target.checked)} className="size-4 accent-brand-600" />
            Sort keys A–Z
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="md" icon={<Minimize2 className="size-4" />} onClick={() => format(true)} disabled={!validation.valid}>
            {t('toolUi.minify')}
          </Button>
          <Button variant="accent" size="md" icon={<Sparkles className="size-4" />} onClick={() => format(false)} disabled={!validation.valid}>
            {t('toolUi.formatJson')}
          </Button>
        </div>
      </div>
      <LocalNote />
    </Workbench>
  )
}
