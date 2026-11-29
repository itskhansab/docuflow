import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import ur from './locales/ur.json'
import ar from './locales/ar.json'
import es from './locales/es.json'
import fr from './locales/fr.json'

export const languages = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' as const },
  { code: 'ur', label: 'Urdu', native: 'اردو', dir: 'rtl' as const },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' as const },
  { code: 'es', label: 'Spanish', native: 'Español', dir: 'ltr' as const },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' as const },
]

export const rtlLanguages = new Set(['ur', 'ar'])

export function getStoredLanguage(): string {
  try {
    const stored = localStorage.getItem('docuflow-language')
    if (stored && languages.some((language) => language.code === stored)) return stored
  } catch {
    // Storage may be unavailable in private modes.
  }
  const browser = navigator.language.split('-')[0]
  return languages.some((language) => language.code === browser) ? browser : 'en'
}

export function applyDocumentLanguage(code: string) {
  const dir = rtlLanguages.has(code) ? 'rtl' : 'ltr'
  document.documentElement.lang = code
  document.documentElement.dir = dir
  document.documentElement.dataset.lang = code
}

const initialLanguage = getStoredLanguage()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ur: { translation: ur },
    ar: { translation: ar },
    es: { translation: es },
    fr: { translation: fr },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnObjects: false,
  react: { useSuspense: false },
})

applyDocumentLanguage(initialLanguage)

i18n.on('languageChanged', (language) => {
  applyDocumentLanguage(language)
  try {
    localStorage.setItem('docuflow-language', language)
  } catch {
    // Ignore unavailable storage.
  }
})

export default i18n
