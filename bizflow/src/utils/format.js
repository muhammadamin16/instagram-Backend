export const number = (value) =>
  new Intl.NumberFormat('uz-UZ').format(Math.round(value || 0))
export const money = (value) => number(value) + ' so‘m'
export const date = (value) =>
  value
    ? new Intl.DateTimeFormat('uz-UZ', {
        day: 'numeric',
        month: 'short',
      }).format(new Date(value))
    : '—'
export const time = (value) =>
  value
    ? new Intl.DateTimeFormat('uz-UZ', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : ''
export const initials = (value) =>
  value
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase())
    .join('') || '?'
export const total = (order) =>
  Math.max(
    0,
    order.lines.reduce((sum, line) => sum + line.price * line.qty, 0) +
      Number(order.shipping || 0) -
      Number(order.discount || 0),
  )
export function csv(filename, rows) {
  const contents = rows
    .map((row) =>
      row
        .map((value) => {
          const text = String(value ?? '')
          return (
            '"' +
            (/^[=+@\-\t\r]/.test(text) ? "'" : '') +
            text.replaceAll('"', '""') +
            '"'
          )
        })
        .join(','),
    )
    .join('\r\n')
  const url = URL.createObjectURL(
    new Blob(['\ufeff', contents], { type: 'text/csv;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
