import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './lib/theme'
import { SearchProvider } from './components/SearchProvider'
import { Layout, ScrollToHash } from './components/layout/Layout'
import { CanonicalUrl } from './components/seo/CanonicalUrl'
import Home from './pages/Home'
import ToolPage from './pages/ToolPage'
import PrivacyPage from './pages/PrivacyPage'
import SecurityPage from './pages/SecurityPage'
import AboutPage from './pages/AboutPage'
import FaqPage from './pages/FaqPage'
import TermsPage from './pages/TermsPage'
import NotFound from './pages/NotFound'

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <SearchProvider>
          <ScrollToHash />
          <CanonicalUrl />
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/tools" element={<Navigate to="/#tools" replace />} />
              <Route path="/tools/:slug" element={<ToolPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/security" element={<SecurityPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Layout>
        </SearchProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
