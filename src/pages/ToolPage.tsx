import { Component, Suspense, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Globe2,
  HardDrive,
  Lock,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { categories, getCategory, tools, toolsBySlug } from '../data/tools'
import { toolRegistry } from '../tools/registry'
import { addRecentTool } from '../lib/recent'
import { cn } from '../lib/utils'
import NotFound from './NotFound'

export default function ToolPage() {
  const { t } = useTranslation()
  const { slug = '' } = useParams()
  const tool = toolsBySlug.get(slug)
  const ToolComponent = toolRegistry[slug]

  useEffect(() => {
    if (!tool) return
    addRecentTool(tool.slug)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [tool])

  useEffect(() => {
    if (!tool) return
    const previous = document.title
    document.title = `${t(tool.nameKey)} — DocuFlow`
    return () => {
      document.title = previous
    }
  }, [tool, t])

  if (!tool || !ToolComponent) return <NotFound />

  const category = getCategory(tool.categories[0])
  const Icon = tool.icon
  const related = tools
    .filter((item) => item.slug !== tool.slug && item.categories.some((id) => tool.categories.includes(id)))
    .slice(0, 3)

  return (
    <div className="container-page py-8 sm:py-10 lg:py-12">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted dark:text-white/35">
        <Link to="/" className="transition-colors hover:text-ink dark:hover:text-white">
          {t('brand.name')}
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/?category=${category.id}#tools`} className="transition-colors hover:text-ink dark:hover:text-white">
          {t(category.nameKey)}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink dark:text-white/70">{t(tool.nameKey)}</span>
      </nav>

      <header className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className="grid size-14 shrink-0 place-items-center rounded-2xl"
            style={{ background: category.tintSoft, color: category.tint, boxShadow: `inset 0 0 0 1px ${category.ring}` }}
          >
            <Icon className="size-7" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge">{t(category.nameKey)}</span>
              <span className="badge border-emerald-200/70 bg-emerald-50/70 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                <Lock className="size-2.5" aria-hidden="true" />
                {t('common.localBadge')}
              </span>
              <span className="badge">{t('common.freeBadge')}</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl dark:text-white">
              {t(tool.nameKey)}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-[15px] dark:text-white/50">
              {t(tool.descKey)}
            </p>
          </div>
        </div>
        <Link to="/#tools" className="btn btn-secondary btn-sm shrink-0 self-start">
          <ArrowLeft className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
          {t('toolPage.backHome')}
        </Link>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <ToolErrorBoundary key={slug}>
            <Suspense fallback={<ToolSkeleton />}>
              <ToolComponent />
            </Suspense>
          </ToolErrorBoundary>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <p className="text-[13px] font-bold text-ink dark:text-white">{t('toolPage.privacy')}</p>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-muted dark:text-white/45">{t('toolPage.privacyText')}</p>
            <ul className="mt-3 space-y-1.5">
              {[
                { icon: Lock, label: t('common.noUpload') },
                { icon: Zap, label: t('toolPage.noSignup') },
                { icon: Globe2, label: t('toolPage.worksOffline') },
              ].map((item) => (
                <li key={item.label} className="flex items-center gap-2 text-[11px] font-semibold text-ink-soft dark:text-white/55">
                  <item.icon className="size-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  {item.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">{t('toolPage.about')}</p>
            <dl className="mt-2.5 space-y-2.5">
              <div>
                <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-muted uppercase dark:text-white/30">
                  <FileText className="size-3" aria-hidden="true" />
                  {t('toolPage.formatsTitle')}
                </dt>
                <dd className="mt-0.5 text-[12px] font-bold text-ink dark:text-white">{tool.formats}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-muted uppercase dark:text-white/30">
                  <HardDrive className="size-3" aria-hidden="true" />
                  {t('toolPage.maxSizeTitle')}
                </dt>
                <dd className="mt-0.5 text-[12px] font-bold text-ink dark:text-white">{tool.maxSize}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-[10px] font-bold tracking-wide text-muted uppercase dark:text-white/30">
                  <Sparkles className="size-3" aria-hidden="true" />
                  {t('common.privacyNote')}
                </dt>
                <dd className="mt-0.5 flex items-center gap-1 text-[12px] font-bold text-emerald-600 dark:text-emerald-400">
                  <Check className="size-3" aria-hidden="true" />
                  {t('toolPage.freeForever')}
                </dd>
              </div>
            </dl>
          </div>

          {related.length > 0 && (
            <div className="rounded-2xl border border-line bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <p className="text-[13px] font-bold text-ink dark:text-white">{t('toolPage.related')}</p>
              <p className="mt-0.5 text-[10px] text-muted dark:text-white/35">{t('toolPage.relatedDesc')}</p>
              <ul className="mt-3 space-y-1.5">
                {related.map((item) => {
                  const ItemIcon = item.icon
                  const itemCategory = getCategory(item.categories[0])
                  return (
                    <li key={item.slug}>
                      <Link
                        to={`/tools/${item.slug}`}
                        className="group flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-2 transition-colors hover:border-line hover:bg-white/70 dark:hover:border-white/10 dark:hover:bg-white/[0.04]"
                      >
                        <span
                          className="grid size-7 shrink-0 place-items-center rounded-lg"
                          style={{ background: itemCategory.tintSoft, color: itemCategory.tint }}
                        >
                          <ItemIcon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11px] font-bold text-ink dark:text-white">{t(item.nameKey)}</span>
                          <span className="block truncate text-[9px] text-muted dark:text-white/35">{t(itemCategory.nameKey)}</span>
                        </span>
                        <ArrowRight className="size-3 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 dark:text-white/25" aria-hidden="true" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="hidden rounded-2xl border border-line bg-white/70 p-4 text-[10px] leading-relaxed text-muted lg:block dark:border-white/10 dark:bg-white/[0.03] dark:text-white/35">
            {t('common.toolPrivacyShort')} · {categories.length} {t('nav.tools').toLowerCase()} · {t('common.freeBadge')}
          </div>
        </aside>
      </div>
    </div>
  )
}

function ToolSkeleton() {
  return (
    <div className="tool-panel p-6" aria-busy="true" aria-live="polite">
      <div className="skeleton h-7 w-1/3" />
      <div className="skeleton mt-4 h-40 w-full" />
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="skeleton h-16" />
        <div className="skeleton h-16" />
        <div className="skeleton h-16" />
      </div>
      <div className="skeleton mt-4 h-11 w-40" />
    </div>
  )
}

class ToolErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DocuFlow tool error', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="tool-panel p-6 sm:p-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
            <TriangleAlert className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink dark:text-white">This tool could not load</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted dark:text-white/45">
            The tool module failed to start. Check your connection for the first load, then try again. Your files were never uploaded.
          </p>
          <pre className="mt-3 max-h-32 overflow-auto rounded-xl bg-ink/[0.04] p-3 font-mono text-[10px] text-muted dark:bg-white/[0.04] dark:text-white/40">
            {this.state.error.message}
          </pre>
          <button type="button" onClick={() => this.setState({ error: null })} className={cn('btn btn-accent btn-md mt-5')}>
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
