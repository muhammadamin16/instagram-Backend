import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import uz from './locales/uz.json'
import en from './locales/en.json'
import ru from './locales/ru.json'
i18next.use(initReactI18next).init({lng:'uz',fallbackLng:'uz',resources:{uz:{translation:uz},en:{translation:en},ru:{translation:ru}},interpolation:{escapeValue:false}})
export default i18next

const labels = new Map(Object.entries(uz).filter(([, value]) => !value.includes("{{")).map(([key, value]) => [value,key]))
export const copy = (t, value) => typeof value === "string" && labels.has(value) ? t(labels.get(value)) : value
