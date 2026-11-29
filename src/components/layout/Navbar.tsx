import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  Download,
  Languages,
  Menu,
  Monitor,
  Moon,
  Search,
  Sun,
  X,
  ArrowUpRight,
} from 'lucide-react'
import { LogoLink } from '../ui/Logo'
import { Dropdown, DropdownItem } from '../ui/Dropdown'
import { useSearch } from '../SearchProvider'
import { useTheme } from '../../lib/theme'
import { useInstallPrompt } from '../../lib/useInstallPrompt'
import { languages } from '../../i18n'
import { categories, tools } from '../../data/tools'
import { cn } from '../../lib/utils'

export function Navbar() {
  const { t, i18n } = useTranslation()
  const { openSearch } = useSearch()
  const { theme, setTheme } = useTheme()
  const { available, install } = useInstallPrompt()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.hash])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const themeIcon = theme === 'dark' ? <Moon className="size-4" /> : theme === 'light' ? <Sun className="size-4" /> : <Monitor className="size-4" />

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b border-transparent transition-all duration-300',
        scrolled ? 'glass border-line/80 shadow-[0_8px_30px_-20px_rgba(16,18,28,0.35)] dark:border-white/[0.06]' : 'bg-transparent',
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3 sm:h-[70px]">
        <div className="flex min-w-0 items-center gap-2">
          <LogoLink />
        </div>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
          <Dropdown
            label={t('nav.tools')}
            trigger={
              <button
                type="button"
                className="flex h-9 cursor-pointer items-center gap-1 rounded-lg px-3 text-[13px] font-bold text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink dark:text-white/65 dark:hover:bg-white/[0.06] dark:hover:text-white"
              >
                {t('nav.tools')}
                <ChevronDown className="size-3.5 opacity-50" aria-hidden="true" />
              </button>
            }
            align="start"
            panelClassName="w-[540px] p-2"
          >
            {(close) => (
              <div>
                <div className="grid grid-cols-2 gap-1">
                  {categories.map((category) => {
                    const Icon = category.icon
                    const count = tools.filter((tool) => tool.categories.includes(category.id)).length
                    return (
                      <Link
                        key={category.id}
                        to={`/?category=${category.id}#tools`}
                        onClick={close}
                        className="group flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-ink/[0.035] dark:hover:bg-white/[0.05]"
                      >
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-xl"
                          style={{ background: category.tintSoft, color: category.tint }}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[13px] font-bold text-ink dark:text-white">
                            {t(category.nameKey)}
                            <span className="text-[10px] font-semibold text-muted dark:text-white/35">{count}</span>
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-relaxed text-muted dark:text-white/40">
                            {t(category.descKey)}
                          </span>
                        </span>
                      </Link>
                    )
                  })}
                </div>
                <Link
                  to="/#tools"
                  onClick={close}
                  className="mt-1 flex items-center justify-between rounded-xl bg-ink/[0.035] px-3 py-2.5 text-[12px] font-bold text-ink transition-colors hover:bg-brand-50 dark:bg-white/[0.04] dark:text-white dark:hover:bg-brand-500/10"
                >
                  {t('home.viewAll')}
                  <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              </div>
            )}
          </Dropdown>
          <Link
            to="/#how-it-works"
            className="flex h-9 items-center rounded-lg px-3 text-[13px] font-bold text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink dark:text-white/65 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            {t('nav.howItWorks')}
          </Link>
          <Link
            to="/privacy"
            className="flex h-9 items-center rounded-lg px-3 text-[13px] font-bold text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink dark:text-white/65 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            {t('nav.privacy')}
          </Link>
          <Link
            to="/about"
            className="flex h-9 items-center rounded-lg px-3 text-[13px] font-bold text-ink-soft transition-colors hover:bg-ink/[0.04] hover:text-ink dark:text-white/65 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            {t('nav.about')}
          </Link>
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openSearch}
            className="hidden h-9 items-center gap-2 rounded-xl border border-line bg-white/60 px-3 text-xs font-semibold text-muted transition-colors hover:border-brand-200 hover:text-ink md:flex dark:border-white/10 dark:bg-white/[0.04] dark:text-white/40 dark:hover:border-brand-400/30 dark:hover:text-white"
            aria-label={t('nav.search')}
          >
            <Search className="size-3.5" aria-hidden="true" />
            <span>{t('nav.searchShort')}</span>
            <span className="kbd ms-1">⌘K</span>
          </button>

          <Dropdown
            label={t('nav.language')}
            trigger={
              <button
                type="button"
                className="icon-btn size-9"
                aria-label={t('nav.language')}
                title={t('nav.language')}
              >
                <Languages className="size-4" />
              </button>
            }
          >
            {(close) =>
              languages.map((language) => (
                <DropdownItem
                  key={language.code}
                  active={i18n.language === language.code}
                  onClick={() => {
                    void i18n.changeLanguage(language.code)
                    close()
                  }}
                >
                  <span className="flex items-center justify-between gap-4">
                    <span>{language.native}</span>
                    <span className="text-[10px] font-bold text-muted uppercase dark:text-white/30">{language.code}</span>
                  </span>
                </DropdownItem>
              ))
            }
          </Dropdown>

          <Dropdown
            label={t('nav.theme')}
            trigger={
              <button type="button" className="icon-btn size-9" aria-label={t('nav.theme')} title={t('nav.theme')}>
                {themeIcon}
              </button>
            }
          >
            {(close) => (
              <>
                <DropdownItem
                  active={theme === 'light'}
                  icon={<Sun className="size-4" />}
                  onClick={() => {
                    setTheme('light')
                    close()
                  }}
                >
                  {t('nav.light')}
                </DropdownItem>
                <DropdownItem
                  active={theme === 'dark'}
                  icon={<Moon className="size-4" />}
                  onClick={() => {
                    setTheme('dark')
                    close()
                  }}
                >
                  {t('nav.dark')}
                </DropdownItem>
                <DropdownItem
                  active={theme === 'system'}
                  icon={<Monitor className="size-4" />}
                  onClick={() => {
                    setTheme('system')
                    close()
                  }}
                >
                  {t('nav.system')}
                </DropdownItem>
              </>
            )}
          </Dropdown>

          {available && (
            <button
              type="button"
              onClick={() => void install()}
              className="btn btn-primary btn-sm ms-1 hidden sm:inline-flex"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">{t('nav.install')}</span>
              <span className="xl:hidden">{t('nav.install')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={openSearch}
            className="icon-btn size-9 md:hidden"
            aria-label={t('nav.search')}
          >
            <Search className="size-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            className="icon-btn size-9 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? t('nav.close') : t('nav.menu')}
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-line bg-canvas/98 px-5 pt-5 pb-10 backdrop-blur-xl lg:hidden dark:border-white/[0.06] dark:bg-[#090b12]/98"
        >
          <nav aria-label="Mobile navigation" className="mx-auto max-w-lg space-y-6">
            <div>
              <p className="mb-2 px-2 text-[10px] font-bold tracking-[0.16em] text-muted uppercase dark:text-white/30">
                {t('nav.tools')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((category) => {
                  const Icon = category.icon
                  return (
                    <Link
                      key={category.id}
                      to={`/?category=${category.id}#tools`}
                      className="flex items-center gap-2.5 rounded-2xl border border-line bg-white/70 p-3 text-[13px] font-bold text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                    >
                      <span
                        className="grid size-8 place-items-center rounded-xl"
                        style={{ background: category.tintSoft, color: category.tint }}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      {t(category.nameKey)}
                    </Link>
                  )
                })}
              </div>
            </div>
            <div className="space-y-1">
              {[
                { to: '/#tools', label: t('nav.allTools') },
                { to: '/#how-it-works', label: t('nav.howItWorks') },
                { to: '/privacy', label: t('nav.privacy') },
                { to: '/security', label: t('nav.privacy') + ' · ' + t('nav.about') },
                { to: '/about', label: t('nav.about') },
                { to: '/faq', label: t('home.faq') },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex h-12 items-center justify-between rounded-xl px-3 text-[15px] font-bold text-ink transition-colors hover:bg-ink/[0.04] dark:text-white dark:hover:bg-white/[0.06]"
                >
                  {item.label}
                  <ArrowUpRight className="size-4 text-muted rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              ))}
            </div>
            {available && (
              <button type="button" onClick={() => void install()} className="btn btn-accent btn-md w-full">
                <Download className="size-4" aria-hidden="true" />
                {t('nav.install')}
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
