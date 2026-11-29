import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  FileCheck2,
  FileText,
  Fingerprint,
  Gauge,
  Globe2,
  HardDrive,
  Image as ImageIcon,
  Layers,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
  Zap,
} from 'lucide-react'
import { categories, popularSlugs, tools, toolsBySlug, type Tool, type ToolCategory } from '../data/tools'
import { ToolCard } from '../components/ui/ToolCard'
import { FileDrop } from '../components/ui/FileDrop'
import { useSearch } from '../components/SearchProvider'
import { useInstallPrompt } from '../lib/useInstallPrompt'
import { clearRecentTools, getRecentTools } from '../lib/recent'
import { cn, formatBytes, getExtension } from '../lib/utils'

export default function HomePage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') as ToolCategory | null
  const [category, setCategory] = useState<ToolCategory | 'all'>(
    initialCategory && categories.some((item) => item.id === initialCategory) ? initialCategory : 'all',
  )
  const [query, setQuery] = useState('')

  useEffect(() => {
    const next = searchParams.get('category') as ToolCategory | null
    if (next && categories.some((item) => item.id === next)) setCategory(next)
  }, [searchParams])

  const { t: translate } = useTranslation()
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return tools.filter((tool) => {
      const inCategory = category === 'all' || tool.categories.includes(category)
      if (!inCategory) return false
      if (!normalized) return true
      const haystack = `${translate(tool.nameKey)} ${translate(tool.descKey)} ${tool.slug} ${tool.keywords.join(' ')}`.toLowerCase()
      return normalized.split(/\s+/).every((term) => haystack.includes(term))
    })
  }, [category, query, translate])

  return (
    <>
      <Hero />
      <FormatStrip />
      <PopularTools />
      <RecentTools />
      <ToolDirectory
        category={category}
        setCategory={setCategory}
        query={query}
        setQuery={setQuery}
        filtered={filtered}
      />
      <HowItWorks />
      <PrivacySection />
      <HomeFaq />
      <InstallSection />
    </>
  )
}

function Hero() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { openSearch } = useSearch()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const searchWrap = useRef<HTMLDivElement>(null)

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return []
    return tools
      .filter((tool) => {
        const haystack = `${t(tool.nameKey)} ${t(tool.descKey)} ${tool.slug} ${tool.keywords.join(' ')}`.toLowerCase()
        return normalized.split(/\s+/).every((term) => haystack.includes(term))
      })
      .slice(0, 5)
  }, [query, t])

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (!searchWrap.current?.contains(event.target as Node)) setFocused(false)
    }
    document.addEventListener('mousedown', onPointer)
    return () => document.removeEventListener('mousedown', onPointer)
  }, [])

  return (
    <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 lg:pt-20 lg:pb-24" id="top">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] bg-grid opacity-[0.35] mask-fade-b dark:opacity-[0.18]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute start-1/2 top-[-260px] -z-10 h-[680px] w-[920px] -translate-x-1/2 rounded-full opacity-70 blur-3xl dark:opacity-60"
        style={{ background: 'radial-gradient(circle, rgba(108,92,231,0.18), rgba(56,189,248,0.08) 42%, transparent 68%)' }}
        aria-hidden="true"
      />
      <div className="container-page">
        <div className="grid items-center gap-14 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10">
          <div className="relative z-10 max-w-2xl">
            <div className="animate-fade-up">
              <span className="eyebrow">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-brand-500" />
                </span>
                {t('home.eyebrow')}
              </span>
            </div>

            <h1 className="mt-6 animate-fade-up font-display text-[2.65rem] leading-[1.03] font-bold tracking-[-0.055em] text-ink sm:text-6xl lg:text-[4.35rem] dark:text-white animation-delay-100">
              {t('home.title')}
              <span className="mt-1 block bg-gradient-to-r from-brand-600 via-violet-500 to-sky-500 bg-clip-text pb-1 text-transparent dark:from-brand-300 dark:via-violet-300 dark:to-sky-300">
                {t('home.titleAccent')}
              </span>
            </h1>

            <p className="mt-6 max-w-xl animate-fade-up text-[15px] leading-7 text-muted sm:text-[17px] sm:leading-8 dark:text-white/55 animation-delay-200">
              {t('home.subtitle')}
            </p>

            <div ref={searchWrap} className="relative mt-8 max-w-xl animate-fade-up animation-delay-300">
              <div className="flex items-center gap-2 rounded-2xl border border-line bg-white/90 p-1.5 shadow-soft backdrop-blur-sm focus-within:border-brand-300 focus-within:ring-4 focus-within:ring-brand-500/10 dark:border-white/10 dark:bg-white/[0.055] dark:focus-within:border-brand-400/50">
                <Search className="ms-3 size-[18px] shrink-0 text-muted dark:text-white/35" aria-hidden="true" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onFocus={() => setFocused(true)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && results[0]) {
                      navigate(`/tools/${results[0].slug}`)
                    }
                    if (event.key === 'Escape') setFocused(false)
                  }}
                  placeholder={t('home.searchPlaceholder')}
                  aria-label={t('home.searchLabel')}
                  className="h-11 min-w-0 flex-1 bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-muted/65 dark:text-white dark:placeholder:text-white/30"
                  autoComplete="off"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="grid size-8 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                    aria-label={t('common.clearSearch')}
                  >
                    <X className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openSearch}
                    className="hidden h-8 items-center rounded-lg border border-line bg-white px-2 text-[10px] font-bold text-muted sm:flex dark:border-white/10 dark:bg-white/[0.06] dark:text-white/40"
                    aria-label={t('nav.search')}
                  >
                    ⌘K
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (results[0] ? navigate(`/tools/${results[0].slug}`) : openSearch())}
                  className="btn btn-accent btn-md shrink-0"
                >
                  {t('common.search')}
                  <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                </button>
              </div>

              {focused && query.trim() && (
                <div className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-lift dark:border-white/10 dark:bg-[#141725]">
                  {results.length ? (
                    results.map((tool) => {
                      const Icon = tool.icon
                      const cat = categories.find((item) => item.id === tool.categories[0])!
                      return (
                        <button
                          key={tool.slug}
                          type="button"
                          onClick={() => navigate(`/tools/${tool.slug}`)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors hover:bg-ink/[0.035] dark:hover:bg-white/[0.05]"
                        >
                          <span
                            className="grid size-8 place-items-center rounded-lg"
                            style={{ background: cat.tintSoft, color: cat.tint }}
                          >
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-bold text-ink dark:text-white">{t(tool.nameKey)}</span>
                            <span className="block truncate text-[11px] text-muted dark:text-white/40">{t(tool.descKey)}</span>
                          </span>
                          <ArrowUpRight className="size-3.5 text-muted rtl:-scale-x-100" aria-hidden="true" />
                        </button>
                      )
                    })
                  ) : (
                    <p className="px-4 py-6 text-center text-xs font-semibold text-muted dark:text-white/40">
                      {t('common.noResults', { query })}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 animate-fade-up animation-delay-300">
              <TrustItem icon={Lock} label={t('home.local')} />
              <TrustItem icon={Check} label={t('home.noAccount')} />
              <TrustItem icon={Zap} label={t('home.foreverFree')} />
              <TrustItem icon={Globe2} label={t('toolPage.worksOffline')} />
            </div>
          </div>

          <HeroQuickStart />
        </div>
      </div>
    </section>
  )
}

function TrustItem({ icon: Icon, label }: { icon: typeof Lock; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted dark:text-white/40">
      <Icon className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      {label}
    </span>
  )
}

const fileRecommendations: Record<string, string[]> = {
  pdf: ['compress-pdf', 'merge-pdf', 'pdf-to-word', 'split-pdf'],
  docx: ['word-to-pdf', 'text-extractor', 'page-counter'],
  doc: ['word-to-pdf', 'text-extractor'],
  jpg: ['image-compressor', 'image-resizer', 'images-to-pdf', 'image-converter'],
  jpeg: ['image-compressor', 'image-resizer', 'images-to-pdf', 'image-converter'],
  png: ['image-compressor', 'image-converter', 'jpg-to-png', 'images-to-pdf'],
  webp: ['webp-converter', 'image-compressor', 'image-converter'],
  csv: ['csv-viewer'],
  tsv: ['csv-viewer'],
  json: ['json-formatter'],
  txt: ['word-counter', 'text-case-converter', 'character-counter'],
  md: ['word-counter', 'text-case-converter'],
}

function HeroQuickStart() {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const recommendations = useMemo(() => {
    if (!file) return []
    const extension = getExtension(file.name)
    const slugs = fileRecommendations[extension] ?? []
    if (slugs.length) return slugs.map((slug) => toolsBySlug.get(slug)).filter(Boolean) as Tool[]
    if (file.type.startsWith('image/')) {
      return ['image-compressor', 'image-resizer', 'image-converter'].map((slug) => toolsBySlug.get(slug)!).filter(Boolean)
    }
    return ['file-info', 'word-counter', 'text-extractor'].map((slug) => toolsBySlug.get(slug)!).filter(Boolean)
  }, [file])

  const handleFiles = (files: FileList | File[]) => {
    const next = Array.from(files)[0]
    if (next) setFile(next)
  }

  return (
    <div className="relative mx-auto w-full max-w-[470px] animate-fade-up animation-delay-200 lg:mx-0">
      <div
        className="absolute -inset-6 -z-10 rounded-[3rem] opacity-70 blur-2xl"
        style={{ background: 'radial-gradient(circle at 60% 40%, rgba(108,92,231,0.18), transparent 65%)' }}
        aria-hidden="true"
      />
      <div className="animate-float absolute -start-5 top-16 z-20 hidden rounded-2xl border border-line bg-white/90 px-3.5 py-2.5 shadow-lift backdrop-blur-md sm:block dark:border-white/10 dark:bg-[#151827]/90">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold text-ink dark:text-white">AES-256</p>
            <p className="text-[9px] text-muted dark:text-white/35">PDF protection</p>
          </div>
        </div>
      </div>
      <div className="animate-float absolute -end-4 top-6 z-20 hidden rounded-2xl border border-line bg-white/90 px-3.5 py-2.5 shadow-lift backdrop-blur-md sm:block dark:border-white/10 dark:bg-[#151827]/90" style={{ animationDelay: '1.2s' }}>
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
            <HardDrive className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold text-ink dark:text-white">0 uploads</p>
            <p className="text-[9px] text-muted dark:text-white/35">100% on-device</p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[2rem] border border-white/50 bg-white/75 p-3 shadow-[0_40px_100px_-30px_rgba(16,18,28,0.35)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#121522]/80 dark:shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between border-b border-line/80 px-2.5 pb-3 dark:border-white/[0.07]">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2 rounded-full bg-[#f97066]" />
            <span className="size-2 rounded-full bg-[#fdb022]" />
            <span className="size-2 rounded-full bg-[#32d583]" />
          </div>
          <div className="flex items-center gap-1.5 rounded-md border border-line bg-white/80 px-2 py-1 text-[9px] font-bold text-muted dark:border-white/10 dark:bg-white/[0.05] dark:text-white/40">
            <Lock className="size-2.5" aria-hidden="true" />
            docuflow.app / quick-start
          </div>
          <span className="text-[9px] font-bold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">Local</span>
        </div>

        <div className="p-2.5 sm:p-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="font-display text-[15px] font-bold tracking-tight text-ink dark:text-white">{t('home.quickStart')}</p>
              <p className="text-[10px] text-muted dark:text-white/40">{t('home.quickStartDesc')}</p>
            </div>
            <span className="grid size-8 place-items-center rounded-xl bg-ink text-white dark:bg-white dark:text-ink">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
          </div>

          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              if (event.target.files) handleFiles(event.target.files)
              event.target.value = ''
            }}
          />

          {!file ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragEnter={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                if (event.dataTransfer.files) handleFiles(event.dataTransfer.files)
              }}
              className={cn(
                'group flex w-full cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-line bg-canvas/60 px-5 py-9 text-center transition-all hover:border-brand-300 hover:bg-brand-50/30 dark:border-white/10 dark:bg-white/[0.025] dark:hover:border-brand-400/40 dark:hover:bg-brand-500/[0.05]',
                dragging && 'border-brand-500 bg-brand-50/60 ring-8 ring-brand-500/10 dark:border-brand-400 dark:bg-brand-500/10',
              )}
            >
              <span className="mb-3 grid size-12 place-items-center rounded-2xl border border-line bg-white text-brand-600 shadow-soft transition-transform group-hover:-translate-y-0.5 dark:border-white/10 dark:bg-white/[0.06] dark:text-brand-300">
                <UploadCloud className="size-5" aria-hidden="true" />
              </span>
              <span className="text-[13px] font-bold text-ink dark:text-white">
                {dragging ? t('common.dragActive') : t('home.quickDrop')}
              </span>
              <span className="mt-1 text-[10px] font-medium text-muted dark:text-white/35">{t('home.quickHint')}</span>
              <span className="mt-3 inline-flex h-8 items-center rounded-lg border border-line bg-white px-3 text-[10px] font-bold text-ink shadow-sm dark:border-white/10 dark:bg-white/[0.06] dark:text-white">
                {t('home.quickChoose')}
              </span>
            </button>
          ) : (
            <div className="animate-fade-in">
              <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-bold text-ink dark:text-white">{file.name}</p>
                  <p className="text-[9px] text-muted dark:text-white/35">{formatBytes(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="grid size-7 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label={t('common.remove')}
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <p className="mt-3 mb-2 text-[9px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/30">
                {t('home.quickDetected', { name: file.name })}
              </p>
              <div className="grid gap-1.5">
                {recommendations.map((tool) => {
                  const Icon = tool.icon
                  const cat = categories.find((item) => item.id === tool.categories[0])!
                  return (
                    <Link
                      key={tool.slug}
                      to={`/tools/${tool.slug}`}
                      className="group flex items-center gap-2.5 rounded-xl border border-line bg-white/80 px-2.5 py-2 transition-all hover:border-brand-200 hover:bg-brand-50/40 dark:border-white/10 dark:bg-white/[0.035] dark:hover:border-brand-400/30 dark:hover:bg-brand-500/[0.06]"
                    >
                      <span
                        className="grid size-7 shrink-0 place-items-center rounded-lg"
                        style={{ background: cat.tintSoft, color: cat.tint }}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-bold text-ink dark:text-white">{t(tool.nameKey)}</span>
                        <span className="block truncate text-[9px] text-muted dark:text-white/35">{t(tool.descKey)}</span>
                      </span>
                      <ArrowUpRight className="size-3 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[9px] font-semibold text-muted dark:text-white/30">
            <Lock className="size-2.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            {t('home.quickPrivacy')}
          </p>
        </div>
      </div>
    </div>
  )
}

function FormatStrip() {
  const { t } = useTranslation()
  const formats = ['PDF', 'DOCX', 'JPG', 'PNG', 'WebP', 'CSV', 'JSON', 'TXT']
  return (
    <section aria-label="Supported formats" className="border-y border-line bg-white/35 py-5 dark:border-white/[0.06] dark:bg-white/[0.015]">
      <div className="container-page flex flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase dark:text-white/30">
          {t('home.local')} · {t('common.openSource')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {formats.map((format) => (
            <span
              key={format}
              className="rounded-lg border border-line bg-white/70 px-2.5 py-1 text-[10px] font-bold tracking-wide text-ink-soft dark:border-white/10 dark:bg-white/[0.04] dark:text-white/50"
            >
              {format}
            </span>
          ))}
          <span className="ms-1 inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
            <Lock className="size-3" aria-hidden="true" /> {t('common.noUpload')}
          </span>
        </div>
      </div>
    </section>
  )
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-2 text-[10px] font-bold tracking-[0.18em] text-brand-600 uppercase dark:text-brand-300">{eyebrow}</p>
        )}
        <h2 className="section-title">{title}</h2>
        {description && <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted dark:text-white/45">{description}</p>}
      </div>
      {action}
    </div>
  )
}

function PopularTools() {
  const { t } = useTranslation()
  const popular = popularSlugs.map((slug) => toolsBySlug.get(slug)!).filter(Boolean)
  return (
    <section className="container-page py-20 sm:py-24">
      <SectionHeading
        eyebrow={t('home.popular')}
        title={t('home.popular')}
        description={t('home.popularDesc')}
        action={
          <Link
            to="/#tools"
            className="group inline-flex items-center gap-2 text-[13px] font-bold text-ink transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
          >
            {t('home.browseAll')}
            <span className="grid size-7 place-items-center rounded-full border border-line transition-transform group-hover:translate-x-0.5 dark:border-white/10">
              <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
            </span>
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {popular.map((tool, index) => (
          <ToolCard key={tool.slug} tool={tool} className={index === 0 ? 'sm:col-span-2 lg:col-span-1' : ''} />
        ))}
      </div>
    </section>
  )
}

function RecentTools() {
  const { t } = useTranslation()
  const [recent, setRecent] = useState<string[]>([])

  useEffect(() => {
    const update = () => setRecent(getRecentTools())
    update()
    window.addEventListener('docuflow:recent', update)
    return () => window.removeEventListener('docuflow:recent', update)
  }, [])

  const recentTools = recent.map((slug) => toolsBySlug.get(slug)).filter(Boolean) as Tool[]

  return (
    <section className="container-page pb-20 sm:pb-24" id="recent">
      <div className="overflow-hidden rounded-[2rem] border border-line bg-white/55 p-5 shadow-soft backdrop-blur-sm sm:p-7 dark:border-white/[0.08] dark:bg-white/[0.025]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-ink dark:text-white">{t('home.recent')}</h2>
            <p className="mt-1 text-xs text-muted dark:text-white/40">{t('home.recentDesc')}</p>
          </div>
          {recentTools.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearRecentTools()
                setRecent([])
              }}
              className="text-[11px] font-bold text-muted transition-colors hover:text-red-600 dark:text-white/35 dark:hover:text-red-300"
            >
              {t('common.clearAll')}
            </button>
          )}
        </div>
        {recentTools.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {recentTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} compact />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-10 text-center dark:border-white/10">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
              <Layers className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-bold text-ink dark:text-white">{t('common.nothingHere')}</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted dark:text-white/40">
              {t('home.recentDesc')}
            </p>
            <Link to="/#tools" className="btn btn-secondary btn-sm mt-4">
              {t('common.open')}
              <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

function ToolDirectory({
  category,
  setCategory,
  query,
  setQuery,
  filtered,
}: {
  category: ToolCategory | 'all'
  setCategory: (value: ToolCategory | 'all') => void
  query: string
  setQuery: (value: string) => void
  filtered: Tool[]
}) {
  const { t } = useTranslation()

  return (
    <section className="container-page pb-20 sm:pb-24" id="tools">
      <SectionHeading eyebrow={t('home.allTools')} title={t('home.allTools')} description={t('home.allToolsDesc')} />

      <div className="mb-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('categories.all')}>
          <CategoryChip active={category === 'all'} onClick={() => setCategory('all')} label={t('categories.all')} count={tools.length} />
          {categories.map((item) => {
            const count = tools.filter((tool) => tool.categories.includes(item.id)).length
            return (
              <CategoryChip
                key={item.id}
                active={category === item.id}
                onClick={() => setCategory(item.id)}
                label={t(item.nameKey)}
                count={count}
                color={item.tint}
              />
            )
          })}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted dark:text-white/35" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('common.searchTools')}
            aria-label={t('common.searchTools')}
            className="input h-10 ps-9 pe-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
              aria-label={t('common.clearSearch')}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between text-[11px] font-semibold text-muted dark:text-white/35">
        <span>{t('home.toolCount', { count: filtered.length })}</span>
        <span className="inline-flex items-center gap-1.5">
          <Lock className="size-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          {t('common.localBadge')}
        </span>
      </div>

      {filtered.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-line bg-white/50 px-6 py-16 text-center dark:border-white/10 dark:bg-white/[0.02]">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-ink/5 text-muted dark:bg-white/5 dark:text-white/40">
            <Search className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-bold text-ink dark:text-white">{t('common.noResults', { query })}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
            }}
            className="btn btn-secondary btn-sm mt-4"
          >
            {t('common.clearSearch')}
          </button>
        </div>
      )}
    </section>
  )
}

function CategoryChip({
  active,
  onClick,
  label,
  count,
  color,
}: {
  active: boolean
  onClick: () => void
  label: string
  count: number
  color?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn('chip', active && 'chip-active')}
    >
      {color && <span className="size-1.5 rounded-full" style={{ background: color }} aria-hidden="true" />}
      {label}
      <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold', active ? 'bg-white/15' : 'bg-ink/[0.05] dark:bg-white/[0.06]')}>
        {count}
      </span>
    </button>
  )
}

function HowItWorks() {
  const { t } = useTranslation()
  const steps = [
    { icon: Search, title: t('home.step1'), desc: t('home.step1Desc') },
    { icon: UploadCloud, title: t('home.step2'), desc: t('home.step2Desc') },
    { icon: Download, title: t('home.step3'), desc: t('home.step3Desc') },
  ]
  return (
    <section className="relative overflow-hidden border-y border-line bg-white/30 py-20 sm:py-24 dark:border-white/[0.06] dark:bg-white/[0.012]" id="how-it-works">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.25] dark:opacity-[0.1]" aria-hidden="true" />
      <div className="container-page relative">
        <SectionHeading eyebrow={t('common.howItWorks')} title={t('home.how')} description={t('home.howDesc')} />
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="relative overflow-hidden rounded-3xl border border-line bg-white/80 p-6 shadow-soft backdrop-blur-sm sm:p-7 dark:border-white/[0.08] dark:bg-[#111420]/80"
            >
              <span className="absolute end-5 top-4 font-display text-6xl font-bold tracking-tighter text-ink/[0.04] dark:text-white/[0.04]" aria-hidden="true">
                0{index + 1}
              </span>
              <span className="grid size-11 place-items-center rounded-2xl bg-ink text-white dark:bg-white dark:text-ink">
                <step.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold tracking-tight text-ink dark:text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted dark:text-white/45">{step.desc}</p>
              {index < steps.length - 1 && (
                <span className="absolute -end-2 top-1/2 z-10 hidden size-5 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-muted md:grid dark:border-white/10 dark:bg-[#161a28] dark:text-white/30" aria-hidden="true">
                  <ArrowRight className="size-3 rtl:-scale-x-100" />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function PrivacySection() {
  const { t } = useTranslation()
  return (
    <section className="container-page py-20 sm:py-24" id="privacy">
      <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <span className="eyebrow">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            {t('home.security')}
          </span>
          <h2 className="section-title mt-5">{t('home.privacyTitle')}</h2>
          <p className="mt-4 text-sm leading-7 text-muted sm:text-[15px] dark:text-white/50">{t('home.privacyDesc')}</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <PrivacyCard icon={Lock} title={t('home.local')} desc={t('home.localDesc')} />
            <PrivacyCard icon={Fingerprint} title={t('home.noAccount')} desc={t('home.noAccountDesc')} />
            <PrivacyCard icon={HardDrive} title={t('privacyPage.storageTitle')} desc={t('privacyPage.storageText')} />
            <PrivacyCard icon={Gauge} title={t('home.foreverFree')} desc={t('home.foreverFreeDesc')} />
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/privacy" className="btn btn-primary btn-md">
              {t('home.readPrivacy')}
              <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
            <Link to="/security" className="btn btn-ghost btn-md">
              {t('footer.security')}
            </Link>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-8 -z-10 rounded-full bg-brand-500/10 blur-3xl" aria-hidden="true" />
          <div className="overflow-hidden rounded-[2rem] border border-line bg-white/75 p-4 shadow-lift backdrop-blur-xl sm:p-6 dark:border-white/10 dark:bg-[#111420]/80">
            <div className="flex items-center justify-between border-b border-line pb-4 dark:border-white/[0.07]">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                  <Globe2 className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-ink dark:text-white">Your browser</p>
                  <p className="text-[9px] text-muted dark:text-white/35">This tab only</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                {t('common.ready')}
              </span>
            </div>

            <div className="space-y-2.5 py-5">
              <FlowRow icon={FileText} label="contract-final.pdf" meta="2.4 MB" state="In memory" accent="brand" />
              <div className="flex justify-center py-0.5" aria-hidden="true">
                <span className="h-6 w-px bg-gradient-to-b from-brand-300 to-emerald-400 dark:from-brand-400/50 dark:to-emerald-400/50" />
              </div>
              <FlowRow icon={Zap} label="Local processing" meta="No network request" state="Active" accent="emerald" />
              <div className="flex justify-center py-0.5" aria-hidden="true">
                <span className="h-6 w-px bg-gradient-to-b from-emerald-400 to-sky-400 dark:from-emerald-400/50 dark:to-sky-400/50" />
              </div>
              <FlowRow icon={FileCheck2} label="contract-compressed.pdf" meta="842 KB" state="Ready" accent="sky" />
            </div>

            <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/20 dark:bg-emerald-500/[0.06]">
              <p className="flex items-center gap-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                {t('common.toolPrivacyShort')}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-emerald-700/80 dark:text-emerald-200/60">
                {t('home.quickPrivacy')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function PrivacyCard({ icon: Icon, title, desc }: { icon: typeof Lock; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white/60 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
      <span className="grid size-8 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <p className="mt-2.5 text-[13px] font-bold text-ink dark:text-white">{title}</p>
      <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-muted dark:text-white/40">{desc}</p>
    </div>
  )
}

function FlowRow({
  icon: Icon,
  label,
  meta,
  state,
  accent,
}: {
  icon: typeof Lock
  label: string
  meta: string
  state: string
  accent: 'brand' | 'emerald' | 'sky'
}) {
  const styles = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  }
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/80 p-3 dark:border-white/[0.08] dark:bg-white/[0.035]">
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', styles[accent])}>
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-bold text-ink dark:text-white">{label}</p>
        <p className="text-[9px] text-muted dark:text-white/35">{meta}</p>
      </div>
      <span className="rounded-md bg-ink/[0.04] px-2 py-1 text-[8px] font-bold tracking-wide text-muted uppercase dark:bg-white/[0.06] dark:text-white/40">
        {state}
      </span>
    </div>
  )
}

function HomeFaq() {
  const { t } = useTranslation()
  const faqs = [
    { q: t('faqPage.q1'), a: t('faqPage.a1') },
    { q: t('faqPage.q3'), a: t('faqPage.a3') },
    { q: t('faqPage.q4'), a: t('faqPage.a4') },
    { q: t('faqPage.q5'), a: t('faqPage.a5') },
  ]
  return (
    <section className="container-page py-20 sm:py-24" id="faq">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <span className="eyebrow">{t('home.faq')}</span>
          <h2 className="section-title mt-5">{t('home.faq')}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted dark:text-white/45">{t('home.faqDesc')}</p>
          <Link to="/faq" className="mt-5 inline-flex items-center gap-2 text-[13px] font-bold text-brand-600 hover:underline dark:text-brand-300">
            {t('home.faq')}
            <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </div>
        <div className="space-y-2">
          {faqs.map((faq, index) => (
            <details
              key={faq.q}
              className="group rounded-2xl border border-line bg-white/65 transition-colors open:border-brand-200 open:bg-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:open:border-brand-400/30 dark:open:bg-white/[0.045]"
              open={index === 0}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[13px] font-bold text-ink dark:text-white [&::-webkit-details-marker]:hidden">
                {faq.q}
                <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180 dark:text-white/35" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-5 text-[13px] leading-relaxed text-muted dark:text-white/45">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function InstallSection() {
  const { t } = useTranslation()
  const { available, install } = useInstallPrompt()
  return (
    <section className="container-page pb-4">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-ink px-6 py-12 text-white shadow-[0_40px_90px_-40px_rgba(16,18,28,0.8)] sm:px-10 sm:py-14 dark:bg-[#101322]">
        <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true">
          <div className="absolute -top-24 end-0 size-[420px] rounded-full bg-brand-500 blur-[100px]" />
          <div className="absolute -bottom-32 start-1/4 size-[320px] rounded-full bg-sky-500 blur-[100px]" />
        </div>
        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] uppercase text-white/60">
              <Download className="size-3" aria-hidden="true" /> PWA
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.04em] sm:text-4xl">{t('home.installTitle')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">{t('home.installDesc')}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {available ? (
                <button type="button" onClick={() => void install()} className="btn btn-lg bg-white text-ink hover:bg-brand-100">
                  <Download className="size-4" aria-hidden="true" />
                  {t('home.installBtn')}
                </button>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white/70">
                  <Check className="size-4 text-emerald-400" aria-hidden="true" />
                  {t('common.onDevice')}
                </span>
              )}
              <Link to="/#tools" className="btn btn-lg border border-white/15 bg-white/[0.04] text-white hover:bg-white/10">
                {t('home.browseAll')}
                <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-2.5">
            {[
              { icon: Lock, label: t('home.local') },
              { icon: Zap, label: t('home.foreverFree') },
              { icon: Globe2, label: t('toolPage.worksOffline') },
              { icon: Fingerprint, label: t('home.noAccount') },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 backdrop-blur-sm">
                <item.icon className="size-4 text-brand-300" aria-hidden="true" />
                <p className="mt-2 text-[11px] font-bold text-white/75">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
