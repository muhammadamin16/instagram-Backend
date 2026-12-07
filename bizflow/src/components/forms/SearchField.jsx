import { Search } from 'lucide-react'
export function SearchField({ value, onChange, placeholder = 'Qidirish…' }) {
  return (
    <label className="filter-search">
      <Search size={16} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
