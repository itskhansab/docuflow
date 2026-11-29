import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Compass, FileQuestion } from 'lucide-react'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-16">
      <div className="max-w-lg text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl border border-line bg-white/80 text-brand-600 shadow-soft dark:border-white/10 dark:bg-white/[0.04] dark:text-brand-300">
          <FileQuestion className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-5 text-[11px] font-bold tracking-[0.2em] text-brand-600 uppercase dark:text-brand-300">{t('notFound.eyebrow')}</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl dark:text-white">{t('notFound.title')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted dark:text-white/45">{t('notFound.text')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/" className="btn btn-accent btn-md">
            {t('notFound.home')}
            <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
          <Link to="/#tools" className="btn btn-secondary btn-md">
            <Compass className="size-4" aria-hidden="true" />
            {t('notFound.tools')}
          </Link>
        </div>
      </div>
    </div>
  )
}
