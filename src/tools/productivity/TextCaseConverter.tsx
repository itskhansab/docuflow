import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, CaseSensitive, Copy, Download, RotateCcw } from 'lucide-react'
import { Workbench, WorkbenchSection, LocalNote } from '../../components/ui/Workbench'
import { Button } from '../../components/ui/Button'
import { downloadText, formatNumber } from '../../lib/utils'

type Transform = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'alternating' | 'inverse'

function getWords(text: string, locale: string): string[] {
  try {
    return [...new Intl.Segmenter(locale, { granularity: 'word' }).segment(text)]
      .filter((segment) => segment.isWordLike)
      .map((segment) => segment.segment)
  } catch {
    return text.match(/[\p{L}\p{N}]+/gu) ?? []
  }
}

function capitalize(value: string, locale: string) {
  if (!value) return value
  const [first, ...rest] = [...value]
  return first.toLocaleUpperCase(locale) + rest.join('').toLocaleLowerCase(locale)
}

function transformText(text: string, transform: Transform, locale: string): string {
  if (!text) return ''
  switch (transform) {
    case 'upper':
      return text.toLocaleUpperCase(locale)
    case 'lower':
      return text.toLocaleLowerCase(locale)
    case 'title':
      return text.replace(/\p{L}[\p{L}\p{M}'’\-]*/gu, (word) => capitalize(word, locale))
    case 'sentence': {
      const lower = text.toLocaleLowerCase(locale)
      return lower.replace(/(^|[.!?؟۔]\s+|\n\s*)(\p{L})/gu, (_match, prefix: string, letter: string) => `${prefix}${letter.toLocaleUpperCase(locale)}`)
    }
    case 'camel': {
      const words = getWords(text, locale)
      return words.map((word, index) => (index === 0 ? word.toLocaleLowerCase(locale) : capitalize(word, locale))).join('')
    }
    case 'pascal':
      return getWords(text, locale).map((word) => capitalize(word, locale)).join('')
    case 'snake':
      return getWords(text, locale).map((word) => word.toLocaleLowerCase(locale)).join('_')
    case 'kebab':
      return getWords(text, locale).map((word) => word.toLocaleLowerCase(locale)).join('-')
    case 'alternating': {
      let index = 0
      return [...new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(text)]
        .map((item) => {
          if (!/\S/u.test(item.segment)) return item.segment
          const result = index % 2 === 0 ? item.segment.toLocaleLowerCase(locale) : item.segment.toLocaleUpperCase(locale)
          index += 1
          return result
        })
        .join('')
    }
    case 'inverse':
      return [...new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(text)]
        .map((item) => {
          if (item.segment === item.segment.toLocaleUpperCase(locale)) return item.segment.toLocaleLowerCase(locale)
          if (item.segment === item.segment.toLocaleLowerCase(locale)) return item.segment.toLocaleUpperCase(locale)
          return item.segment
        })
        .join('')
    default:
      return text
  }
}

const transformKeys: { key: Transform; labelKey: string }[] = [
  { key: 'upper', labelKey: 'toolUi.upper' },
  { key: 'lower', labelKey: 'toolUi.lower' },
  { key: 'title', labelKey: 'toolUi.title' },
  { key: 'sentence', labelKey: 'toolUi.sentence' },
  { key: 'camel', labelKey: 'toolUi.camel' },
  { key: 'pascal', labelKey: 'toolUi.pascal' },
  { key: 'snake', labelKey: 'toolUi.snake' },
  { key: 'kebab', labelKey: 'toolUi.kebab' },
  { key: 'alternating', labelKey: 'toolUi.alternating' },
  { key: 'inverse', labelKey: 'toolUi.inverse' },
]

export default function TextCaseConverter() {
  const { t, i18n } = useTranslation()
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [active, setActive] = useState<Transform | null>(null)

  const apply = (key: Transform) => {
    setActive(key)
    setOutput(transformText(input, key, i18n.language))
  }

  const outputLabel = useMemo(() => {
    const item = transformKeys.find((entry) => entry.key === active)
    return item ? t(item.labelKey) : t('toolUi.textOutput')
  }, [active, t])

  return (
    <Workbench>
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <WorkbenchSection title={t('common.enterText')} icon={<CaseSensitive className="size-4 text-brand-500" aria-hidden="true" />}>
          <textarea
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              if (active) setOutput(transformText(event.target.value, active, i18n.language))
            }}
            placeholder={t('toolUi.textPlaceholder')}
            className="textarea min-h-72 resize-y text-[14px] leading-7"
            aria-label={t('common.enterText')}
          />
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted dark:text-white/35">
            <span>{formatNumber([...input].length, i18n.language)} {t('common.characters')}</span>
            <button
              type="button"
              onClick={() => {
                setInput('')
                setOutput('')
                setActive(null)
              }}
              className="inline-flex items-center gap-1 font-bold hover:text-ink dark:hover:text-white"
            >
              <RotateCcw className="size-3" aria-hidden="true" /> {t('common.clearAll')}
            </button>
          </div>
        </WorkbenchSection>

        <WorkbenchSection title={t('common.result')} icon={<ArrowRight className="size-4 text-brand-500 rtl:-scale-x-100" aria-hidden="true" />}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold text-muted dark:text-white/40">{outputLabel}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!output}
                onClick={() => void navigator.clipboard.writeText(output)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline disabled:opacity-40 dark:text-brand-300"
              >
                <Copy className="size-3" aria-hidden="true" /> {t('common.copy')}
              </button>
              <button
                type="button"
                disabled={!output}
                onClick={() => downloadText(output, 'docuflow-text.txt')}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 hover:underline disabled:opacity-40 dark:text-brand-300"
              >
                <Download className="size-3" aria-hidden="true" /> .txt
              </button>
            </div>
          </div>
          <textarea
            value={output}
            readOnly
            placeholder={t('toolUi.resultPlaceholder')}
            className="textarea min-h-72 resize-y bg-canvas/60 text-[14px] leading-7 dark:bg-white/[0.02]"
            aria-label={t('common.result')}
          />
        </WorkbenchSection>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">{t('toolUi.transform')}</p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
          {transformKeys.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => apply(item.key)}
              disabled={!input}
              className={`cursor-pointer rounded-xl border px-3 py-2.5 text-[11px] font-bold transition-all disabled:opacity-40 ${
                active === item.key
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400/40 dark:bg-brand-500/10 dark:text-brand-200'
                  : 'border-line bg-white/60 text-ink-soft hover:border-brand-300 hover:text-ink dark:border-white/10 dark:bg-white/[0.03] dark:text-white/60 dark:hover:border-brand-400/30 dark:hover:text-white'
              }`}
            >
              {t(item.labelKey)}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <LocalNote />
        <Button
          variant="ghost"
          size="sm"
          icon={<Download className="size-3.5" />}
          disabled={!output}
          onClick={() => downloadText(output, 'docuflow-text.txt')}
        >
          {t('common.download')}
        </Button>
      </div>
    </Workbench>
  )
}
