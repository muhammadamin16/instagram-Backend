export function Badge({ children, tone = 'neutral' }) {
  return (
    <span className={'badge ' + tone}>
      <i />
      {children}
    </span>
  )
}
export function statusTone(status) {
  return (
    {
      Yangi: 'blue',
      Tasdiqlangan: 'purple',
      Tayyorlanmoqda: 'amber',
      Yetkazilmoqda: 'amber',
      Yakunlangan: 'green',
      'Bekor qilingan': 'red',
      Faol: 'green',
      Arxiv: 'neutral',
      VIP: 'purple',
    }[status] ?? 'neutral'
  )
}
