import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CaseSensitive, Copy, Eraser } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { Stat } from '../../components/ui/Field'
import { formatNumber } from '../../lib/utils'

function graphemes(text: string, locale: string): string[] {
  try {
    return [...new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(text)].map((item) => item.segment)
  } catch {
    return [...text]
  }
}

export default function CharacterCounter() {
  const { t, i18n } = useTranslation()
  const [text, setText] = useState('')
  const [limit, setLimit] = useState(280)

  const stats = useMemo(() => {
    const chars = graphemes(text, i18n.language)
    const letters = text.match(/\p{L}/gu)?.length ?? 0
    const digits = text.match(/\p{N}/gu)?.length ?? 0
    const spaces = text.match(/\s/gu)?.length ?? 0
    const emoji = text.match(/\p{Extended_Pictographic}/gu)?.length ?? 0
    const punctuation = text.match(/\p{P}/gu)?.length ?? 0
    const bytes = new TextEncoder().encode(text).length
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0
    return {
      total: chars.length,
      noSpaces: chars.length - spaces,
      letters,
      digits,
      spaces,
      emoji,
      punctuation,
      bytes,
      lines,
      remaining: limit - chars.length,
      percent: limit > 0 ? Math.min(100, (chars.length / limit) * 100) : 0,
    }
  }, [text, limit, i18n.language])

  return (
    <Workbench>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <WorkbenchSection title={t('common.enterText')} icon={<CaseSensitive className="size-4 text-brand-500" aria-hidden="true" />}>
          <div className="relative">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t('toolUi.textPlaceholder')}
              className="textarea min-h-[340px] resize-y pe-16 text-[15px] leading-7"
              aria-label={t('common.enterText')}
            />
            <span className="pointer-events-none absolute end-3 bottom-3 rounded-md bg-ink/[0.05] px-2 py-1 font-mono text-[10px] font-bold text-muted dark:bg-white/[0.07] dark:text-white/40">
              {formatNumber(stats.total, i18n.language)}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted dark:text-white/35">
            <span>{formatNumber(stats.total, i18n.language)} {t('common.characters')}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setText('')}
                disabled={!text}
                className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink disabled:opacity-40 dark:hover:text-white"
              >
                <Eraser className="size-3" aria-hidden="true" /> {t('common.clearAll')}
              </button>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(text)}
                disabled={!text}
                className="inline-flex items-center gap-1 font-bold text-brand-600 hover:underline disabled:opacity-40 dark:text-brand-300"
              >
                <Copy className="size-3" aria-hidden="true" /> {t('common.copy')}
              </button>
            </div>
          </div>
          <LocalNote />
        </WorkbenchSection>

        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="char-limit" className="text-[11px] font-bold text-ink dark:text-white/70">
                Character limit
              </label>
              <input
                id="char-limit"
                type="number"
                min={1}
                max={100000}
                value={limit}
                onChange={(event) => setLimit(Math.max(1, Number(event.target.value) || 1))}
                className="h-8 w-24 rounded-lg border border-line bg-white px-2 text-end text-xs font-bold text-ink dark:border-white/10 dark:bg-white/[0.06] dark:text-white"
              />
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/[0.06] dark:bg-white/10">
              <div
                className={`h-full rounded-full transition-all ${stats.percent > 100 ? 'bg-red-500' : stats.percent > 85 ? 'bg-amber-500' : 'bg-brand-500'}`}
                style={{ width: `${Math.min(100, stats.percent)}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] font-semibold text-muted dark:text-white/40">
              {stats.remaining >= 0
                ? `${formatNumber(stats.remaining, i18n.language)} remaining`
                : `${formatNumber(Math.abs(stats.remaining), i18n.language)} over limit`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Stat label={t('common.characters')} value={formatNumber(stats.total, i18n.language)} className="bg-brand-50/60 dark:bg-brand-500/[0.06]" />
            <Stat label={t('toolUi.noSpaces')} value={formatNumber(stats.noSpaces, i18n.language)} />
            <Stat label={t('toolUi.letters')} value={formatNumber(stats.letters, i18n.language)} />
            <Stat label={t('toolUi.digits')} value={formatNumber(stats.digits, i18n.language)} />
            <Stat label={t('toolUi.spaces')} value={formatNumber(stats.spaces, i18n.language)} />
            <Stat label={t('toolUi.emoji')} value={formatNumber(stats.emoji, i18n.language)} />
            <Stat label={t('common.lines')} value={formatNumber(stats.lines, i18n.language)} />
            <Stat label={t('toolUi.bytes')} value={formatNumber(stats.bytes, i18n.language)} />
          </div>
          <div className="rounded-2xl border border-line bg-white/60 p-4 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03] dark:text-white/40">
            Character counts use grapheme clusters, so emoji and combined characters count as one visible character. UTF-8 bytes show storage size.
          </div>
        </div>
      </div>
    </Workbench>
  )
}
