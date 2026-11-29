import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { diffWordsWithSpace, type Change } from 'diff'
import { ArrowLeftRight, Columns2, Rows3, Sparkles } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { Button } from '../../components/ui/Button'
import { Segmented } from '../../components/ui/Field'
import { cn, formatNumber } from '../../lib/utils'

const sampleA = `DocuFlow keeps your files on your device.

Every tool runs locally in the browser, so a private contract never leaves your computer. No account is required.`

const sampleB = `DocuFlow keeps your documents on your device.

Every tool runs entirely in the browser, so a private contract never leaves your computer. No account or sign-up is required, and there are no uploads.`

export default function TextComparison() {
  const { t, i18n } = useTranslation()
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [compared, setCompared] = useState(false)
  const [view, setView] = useState<'side' | 'inline'>('side')

  const changes = useMemo<Change[]>(() => {
    if (!compared || (!first && !second)) return []
    return diffWordsWithSpace(first, second)
  }, [first, second, compared])

  const stats = useMemo(() => {
    let added = 0
    let removed = 0
    for (const change of changes) {
      const count = change.value.trim() ? change.value.trim().split(/\s+/u).length : 0
      if (change.added) added += count
      if (change.removed) removed += count
    }
    return { added, removed, total: added + removed }
  }, [changes])

  const reset = () => {
    setFirst('')
    setSecond('')
    setCompared(false)
  }

  const leftTokens = changes.filter((change) => !change.added)
  const rightTokens = changes.filter((change) => !change.removed)

  return (
    <Workbench>
      <div className="grid gap-4 lg:grid-cols-2">
        <WorkbenchSection title={t('toolUi.firstText')} icon={<span className="grid size-4 place-items-center rounded bg-red-100 text-[9px] font-bold text-red-700 dark:bg-red-500/15 dark:text-red-300">A</span>}>
          <textarea
            value={first}
            onChange={(event) => {
              setFirst(event.target.value)
              setCompared(false)
            }}
            placeholder={t('toolUi.textPlaceholder')}
            className="textarea min-h-64 resize-y text-[13px] leading-6"
            aria-label={t('toolUi.firstText')}
            spellCheck={false}
          />
        </WorkbenchSection>
        <WorkbenchSection title={t('toolUi.secondText')} icon={<span className="grid size-4 place-items-center rounded bg-emerald-100 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">B</span>}>
          <textarea
            value={second}
            onChange={(event) => {
              setSecond(event.target.value)
              setCompared(false)
            }}
            placeholder={t('toolUi.textPlaceholder')}
            className="textarea min-h-64 resize-y text-[13px] leading-6"
            aria-label={t('toolUi.secondText')}
            spellCheck={false}
          />
        </WorkbenchSection>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="accent"
            size="md"
            icon={<Sparkles className="size-4" />}
            onClick={() => setCompared(true)}
            disabled={!first && !second}
          >
            {t('common.process')}
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => {
              setFirst(sampleA)
              setSecond(sampleB)
              setCompared(false)
            }}
          >
            {t('common.useSample')}
          </Button>
          {(first || second) && (
            <Button variant="ghost" size="md" onClick={reset}>
              {t('common.clearAll')}
            </Button>
          )}
        </div>
        <Segmented
          value={view}
          onChange={setView}
          label={t('common.preview')}
          options={[
            { value: 'side', label: t('toolUi.viewSideBySide') },
            { value: 'inline', label: t('toolUi.viewInline') },
          ]}
        />
      </div>

      {compared && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {formatNumber(stats.added, i18n.language)} {t('toolUi.added')}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1 text-red-700 dark:bg-red-500/10 dark:text-red-300">
              <span className="size-1.5 rounded-full bg-red-500" />
              {formatNumber(stats.removed, i18n.language)} {t('toolUi.removed')}
            </span>
            <span className="text-muted dark:text-white/35">
              {stats.total === 0 ? t('toolUi.noDifferences') : t('toolUi.differences', { count: stats.total })}
            </span>
          </div>

          {view === 'side' ? (
            <div className="grid gap-3 lg:grid-cols-2">
              <DiffPane title={t('toolUi.firstText')} tokens={leftTokens} />
              <DiffPane title={t('toolUi.secondText')} tokens={rightTokens} />
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-white/70 p-5 dark:border-white/10 dark:bg-white/[0.03]">
              <p className="whitespace-pre-wrap text-[13px] leading-7 text-ink-soft dark:text-white/65">
                {changes.map((change, index) => (
                  <span
                    key={`${index}-${change.value.slice(0, 8)}`}
                    className={cn(
                      change.added && 'rounded bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200',
                      change.removed && 'rounded bg-red-100 text-red-900 line-through dark:bg-red-500/20 dark:text-red-200',
                    )}
                  >
                    {change.value}
                  </span>
                ))}
              </p>
            </div>
          )}
        </div>
      )}
      <LocalNote />
    </Workbench>
  )
}

function DiffPane({ title, tokens }: { title: string; tokens: Change[] }) {
  const { t } = useTranslation()
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white/70 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5 dark:border-white/10">
        <p className="text-[11px] font-bold text-ink dark:text-white/70">{title}</p>
        <span className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wide text-muted uppercase dark:text-white/30">
          {tokens.length ? <Columns2 className="size-2.5" aria-hidden="true" /> : <Rows3 className="size-2.5" aria-hidden="true" />}
          diff
        </span>
      </div>
      <p className="max-h-[420px] overflow-y-auto whitespace-pre-wrap p-4 text-[13px] leading-7 text-ink-soft dark:text-white/65">
        {tokens.map((change, index) => (
          <span
            key={`${index}-${change.value.slice(0, 8)}`}
            className={cn(
              change.removed && 'rounded bg-red-100 text-red-900 line-through dark:bg-red-500/20 dark:text-red-200',
              change.added && 'rounded bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200',
            )}
          >
            {change.value}
          </span>
        ))}
        {!tokens.length && <span className="text-muted dark:text-white/30">{t('toolUi.noDifferences')}</span>}
      </p>
    </div>
  )
}
