import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Command, Search, X } from 'lucide-react'
import { categories, getCategory, tools, type Tool } from '../data/tools'
import { getRecentTools } from '../lib/recent'
import { cn } from '../lib/utils'

type SearchContextValue = {
  openSearch: () => void
  closeSearch: () => void
  isOpen: boolean
}

const SearchContext = createContext<SearchContextValue | null>(null)

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const openSearch = useCallback(() => setIsOpen(true), [])
  const closeSearch = useCallback(() => setIsOpen(false), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <SearchContext.Provider value={{ isOpen, openSearch, closeSearch }}>
      {children}
      <SearchDialog />
    </SearchContext.Provider>
  )
}

export function useSearch() {
  const context = useContext(SearchContext)
  if (!context) throw new Error('useSearch must be used within SearchProvider')
  return context
}

function useToolSearch(query: string): Tool[] {
  const { t } = useTranslation()
  return useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return tools
    const terms = normalized.split(/\s+/)
    return tools
      .map((tool) => {
        const name = t(tool.nameKey).toLowerCase()
        const description = t(tool.descKey).toLowerCase()
        const categoryNames = tool.categories.map((id) => t(getCategory(id).nameKey).toLowerCase()).join(' ')
        const haystack = `${name} ${description} ${categoryNames} ${tool.slug} ${tool.keywords.join(' ')}`
        let score = 0
        for (const term of terms) {
          if (!haystack.includes(term)) return { tool, score: -1 }
          if (name.startsWith(term)) score += 5
          else if (name.includes(term)) score += 3
          else if (description.includes(term)) score += 1
        }
        return { tool, score }
      })
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.tool)
  }, [query, t])
}

function SearchDialog() {
  const { t } = useTranslation()
  const { isOpen, closeSearch } = useSearch()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const results = useToolSearch(query)
  const recent = useMemo(() => getRecentTools().map((slug) => tools.find((tool) => tool.slug === slug)).filter(Boolean) as Tool[], [])
  const displayed = query.trim() ? results : recent.length ? recent : tools.slice(0, 8)

  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    setActiveIndex(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const openTool = useCallback(
    (tool: Tool) => {
      closeSearch()
      navigate(`/tools/${tool.slug}`)
    },
    [closeSearch, navigate],
  )

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-[6px] dark:bg-black/60"
        onClick={closeSearch}
        aria-label={t('common.close')}
        tabIndex={-1}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('searchDialog.title')}
        className="relative w-full max-w-2xl animate-fade-up overflow-hidden rounded-3xl border border-white/20 bg-white shadow-[0_40px_100px_-20px_rgba(16,18,28,0.45)] dark:border-white/10 dark:bg-[#121522]"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            closeSearch()
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setActiveIndex((index) => Math.min(displayed.length - 1, index + 1))
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex((index) => Math.max(0, index - 1))
          }
          if (event.key === 'Enter' && displayed[activeIndex]) {
            event.preventDefault()
            openTool(displayed[activeIndex])
          }
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4 dark:border-white/10">
          <Search className="size-5 shrink-0 text-brand-500" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('searchDialog.placeholder')}
            className="h-8 min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-ink outline-none placeholder:text-muted/60 dark:text-white dark:placeholder:text-white/30"
            aria-label={t('searchDialog.placeholder')}
            autoComplete="off"
          />
          <button
            type="button"
            onClick={closeSearch}
            className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            aria-label={t('common.close')}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase dark:text-white/35">
              {query.trim() ? t('searchDialog.all') : recent.length ? t('searchDialog.recent') : t('searchDialog.all')}
            </span>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-muted/70 dark:text-white/25">
              <Command className="size-3" aria-hidden="true" />K
            </span>
          </div>
          {displayed.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm font-semibold text-ink dark:text-white">{t('searchDialog.noResults')}</p>
            </div>
          ) : (
            <ul>
              {displayed.map((tool, index) => {
                const category = getCategory(tool.categories[0])
                const Icon = tool.icon
                return (
                  <li key={tool.slug}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => openTool(tool)}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors',
                        activeIndex === index
                          ? 'bg-brand-50 dark:bg-brand-500/10'
                          : 'hover:bg-ink/[0.035] dark:hover:bg-white/[0.05]',
                      )}
                    >
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-xl"
                        style={{ background: category.tintSoft, color: category.tint }}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold text-ink dark:text-white">
                          {t(tool.nameKey)}
                        </span>
                        <span className="block truncate text-[11px] text-muted dark:text-white/40">
                          {t(tool.descKey)}
                        </span>
                      </span>
                      <span className="hidden text-[10px] font-bold tracking-wide text-muted uppercase sm:block dark:text-white/30">
                        {t(category.nameKey)}
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-muted rtl:-scale-x-100 dark:text-white/30" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[10px] font-semibold text-muted dark:border-white/10 dark:text-white/30">
          <span>{t('searchDialog.hint')}</span>
          <span className="flex items-center gap-2">
            {categories.map((category) => (
              <span key={category.id} className="size-1.5 rounded-full" style={{ background: category.tint }} />
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}
