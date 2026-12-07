import { ChevronDown } from 'lucide-react'
import { useLanguage } from '../../store'

export function Language() {
  const language = useLanguage((s) => s.language)
  const select = useLanguage((s) => s.select)
  return (
    <label className="language">
      <span className="sr-only">Language</span>
      <select value={language} onChange={(e) => select(e.target.value)}>
        <option value="uz">UZ</option>
        <option value="ru">RU</option>
        <option value="en">EN</option>
      </select>
      <ChevronDown size={13} />
    </label>
  )
}
