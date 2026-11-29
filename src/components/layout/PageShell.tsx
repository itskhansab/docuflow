import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, Lock, Sparkles } from 'lucide-react'

export function PageShell({
  eyebrow,
  title,
  intro,
  updated,
  children,
  aside,
}: {
  eyebrow: string
  title: string
  intro: string
  updated?: string
  children: ReactNode
  aside?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="container-page py-10 sm:py-14 lg:py-16">
      <div className="relative max-w-3xl">
        <div
          className="pointer-events-none absolute -start-24 -top-24 -z-10 size-72 rounded-full bg-brand-500/10 blur-3xl"
          aria-hidden="true"
        />
        <span className="eyebrow">
          <Sparkles className="size-3" aria-hidden="true" />
          {eyebrow}
        </span>
        <h1 className="section-title mt-5 text-balance">{title}</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-8 text-muted dark:text-white/50">{intro}</p>
        {updated && <p className="mt-3 text-[11px] font-semibold text-muted/70 dark:text-white/25">{updated}</p>}
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="prose-page min-w-0 max-w-3xl">{children}</div>
        <aside className="space-y-3 lg:sticky lg:top-24">
          {aside}
          <div className="rounded-2xl border border-line bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink dark:text-white">
              <Lock className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t('home.local')}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted dark:text-white/40">
              {t('home.localDesc')}
            </p>
            <ul className="mt-3 space-y-1.5">
              {[t('home.noAccount'), t('common.noUpload'), t('home.foreverFree')].map((item) => (
                <li key={item} className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft dark:text-white/50">
                  <Check className="size-3 text-emerald-500" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-brand-200/60 bg-brand-50/60 p-4 dark:border-brand-400/20 dark:bg-brand-500/[0.06]">
            <p className="text-[12px] font-bold text-ink dark:text-white">{t('home.quickStart')}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted dark:text-white/40">
              {t('home.quickStartDesc')}
            </p>
            <Link to="/#tools" className="btn btn-accent btn-sm mt-3 w-full">
              {t('home.browseAll')}
              <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

export function InfoSection({
  id,
  title,
  children,
}: {
  id?: string
  title: string
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export function InfoLinks({ links }: { links: { to: string; label: string }[] }) {
  const { t } = useTranslation()
  return (
    <div className="rounded-2xl border border-line bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">{t('toolPage.toc')}</p>
      <ul className="mt-2.5 space-y-1.5">
        {links.map((link) => (
          <li key={link.to}>
            <a
              href={link.to}
              className="block rounded-lg px-2 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:bg-ink/[0.04] hover:text-ink dark:text-white/45 dark:hover:bg-white/[0.05] dark:hover:text-white"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
