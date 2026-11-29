import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ArrowUp, Download, Github, Lock, Sparkles } from 'lucide-react'
import { Logo } from '../ui/Logo'
import { useInstallPrompt } from '../../lib/useInstallPrompt'
import { languages } from '../../i18n'
import { tools } from '../../data/tools'

export function Footer() {
  const { t, i18n } = useTranslation()
  const { available, install } = useInstallPrompt()
  const year = new Date().getFullYear()

  return (
    <footer className="relative mt-24 border-t border-line bg-white/40 dark:border-white/[0.06] dark:bg-[#080a10]/60">
      <div className="container-page">
        <div className="flex flex-col gap-6 border-b border-line py-10 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.06]">
          <div className="flex items-start gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
              <Lock className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-tight text-ink dark:text-white">{t('footer.noAccounts')}</p>
              <p className="mt-0.5 text-sm text-muted dark:text-white/45">{t('footer.tagline')}</p>
            </div>
          </div>
          {available && (
            <button type="button" onClick={() => void install()} className="btn btn-secondary btn-md shrink-0">
              <Download className="size-4" aria-hidden="true" />
              {t('footer.install')}
            </button>
          )}
        </div>

        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted dark:text-white/45">{t('footer.tagline')}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="badge">
                <Sparkles className="size-2.5" aria-hidden="true" />
                {t('common.localBadge')}
              </span>
              <span className="badge">{tools.length} {t('nav.tools').toLowerCase()}</span>
              <span className="badge">{t('common.freeBadge')}</span>
            </div>
          </div>

          <FooterColumn title={t('footer.product')}>
            <FooterLink to="/#tools">{t('footer.allTools')}</FooterLink>
            <FooterLink to="/?category=pdf#tools">{t('footer.pdfTools')}</FooterLink>
            <FooterLink to="/?category=image#tools">{t('footer.imageTools')}</FooterLink>
            <FooterLink to="/?category=productivity#tools">{t('footer.productivity')}</FooterLink>
            <FooterLink to="/#how-it-works">{t('footer.howItWorks')}</FooterLink>
          </FooterColumn>

          <FooterColumn title={t('footer.resources')}>
            <FooterLink to="/faq">{t('footer.faq')}</FooterLink>
            <FooterLink to="/about">{t('footer.about')}</FooterLink>
            <FooterLink to="/security">{t('footer.security')}</FooterLink>
            <FooterLink to="/about#contact">{t('footer.contact')}</FooterLink>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink dark:text-white/45 dark:hover:text-white"
            >
              <Github className="size-3.5" aria-hidden="true" />
              {t('common.openSource')}
            </Link>
          </FooterColumn>

          <FooterColumn title={t('footer.legal')}>
            <FooterLink to="/privacy">{t('footer.privacy')}</FooterLink>
            <FooterLink to="/security">{t('footer.security')}</FooterLink>
            <FooterLink to="/terms">{t('footer.terms')}</FooterLink>
            <FooterLink to="/privacy#cookies">{t('privacyPage.storageTitle')}</FooterLink>
          </FooterColumn>
        </div>

        <div className="flex flex-col gap-5 border-t border-line py-7 dark:border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-muted dark:text-white/35">{t('footer.copyright', { year })}</p>
            <div className="flex flex-wrap items-center gap-1">
              {languages.map((language) => (
                <button
                  key={language.code}
                  type="button"
                  onClick={() => void i18n.changeLanguage(language.code)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                    i18n.language === language.code
                      ? 'bg-ink/[0.06] text-ink dark:bg-white/10 dark:text-white'
                      : 'text-muted hover:text-ink dark:text-white/35 dark:hover:text-white'
                  }`}
                  aria-pressed={i18n.language === language.code}
                >
                  {language.native}
                </button>
              ))}
            </div>
            <a href="#top" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted transition-colors hover:text-ink dark:text-white/35 dark:hover:text-white">
              {t('footer.backToTop')}
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </a>
          </div>
          <p className="text-[11px] text-muted/70 dark:text-white/25">{t('footer.madeWith')}</p>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-[11px] font-bold tracking-[0.14em] text-ink uppercase dark:text-white/70">{title}</h2>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  )
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-sm text-muted transition-colors hover:text-ink dark:text-white/45 dark:hover:text-white">
        {children}
      </Link>
    </li>
  )
}
