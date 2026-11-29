import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ChevronDown, Lock, ShieldCheck } from 'lucide-react'
import { PageShell } from '../components/layout/PageShell'

export default function FaqPage() {
  const { t } = useTranslation()
  const faqs = Array.from({ length: 10 }, (_, index) => ({
    q: t(`faqPage.q${index + 1}`),
    a: t(`faqPage.a${index + 1}`),
  }))

  return (
    <PageShell
      eyebrow={t('faqPage.eyebrow')}
      title={t('faqPage.title')}
      intro={t('faqPage.intro')}
      aside={
        <div className="rounded-2xl border border-line bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink dark:text-white">
            <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            {t('home.security')}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted dark:text-white/40">{t('home.securityDesc')}</p>
          <div className="mt-3 flex flex-col gap-1.5">
            <Link to="/privacy" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:underline dark:text-brand-300">
              <Lock className="size-3" aria-hidden="true" />
              {t('footer.privacy')}
            </Link>
            <Link to="/security" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:underline dark:text-brand-300">
              <ShieldCheck className="size-3" aria-hidden="true" />
              {t('footer.security')}
            </Link>
            <Link to="/about" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 hover:underline dark:text-brand-300">
              {t('footer.about')}
            </Link>
          </div>
        </div>
      }
    >
      <div className="space-y-2.5 not-prose">
        {faqs.map((faq, index) => (
          <details
            key={faq.q}
            className="group rounded-2xl border border-line bg-white/70 transition-colors open:border-brand-200 open:bg-white dark:border-white/10 dark:bg-white/[0.03] dark:open:border-brand-400/30 dark:open:bg-white/[0.045]"
            open={index === 0}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[14px] font-bold text-ink dark:text-white [&::-webkit-details-marker]:hidden">
              {faq.q}
              <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180 dark:text-white/35" aria-hidden="true" />
            </summary>
            <p className="px-5 pb-5 text-[13px] leading-7 text-muted dark:text-white/50">{faq.a}</p>
          </details>
        ))}
      </div>
    </PageShell>
  )
}
