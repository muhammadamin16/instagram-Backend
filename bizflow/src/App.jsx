import { Suspense, useEffect } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { Skeleton, Toast } from './components/ui'
import { useLanguage, useTheme } from './store'
import AppRoutes from './routes/AppRoutes'
import i18n from './i18n'

function ScrollOnNavigation() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const dark = useTheme((state) => state.dark)
  const language = useLanguage((state) => state.language)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    document.documentElement.lang = language
    i18n.changeLanguage(language)
  }, [language])

  return (
    <BrowserRouter>
      <a className="skip-link" href="#main-content">
        Asosiy tarkibga o‘tish
      </a>
      <ScrollOnNavigation />
      <Suspense fallback={<Skeleton />}>
        <AppRoutes />
      </Suspense>
      <Toast />
    </BrowserRouter>
  )
}
