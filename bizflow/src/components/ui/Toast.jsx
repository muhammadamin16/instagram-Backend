import { useEffect } from 'react'
import { Check, CircleAlert, X } from 'lucide-react'
import { useToast } from '../../store'
import { IconButton } from './Buttons'

export function Toast() {
  const item = useToast((s) => s.item)
  const clear = useToast((s) => s.clear)
  useEffect(() => {
    if (!item) return
    const timer = setTimeout(clear, 4200)
    return () => clearTimeout(timer)
  }, [item, clear])
  return (
    item && (
      <div className={'toast ' + item.type} role="status">
        {item.type === 'error' ? (
          <CircleAlert size={17} />
        ) : (
          <Check size={17} />
        )}{' '}
        {item.text}
        <IconButton label="Yopish" icon={X} onClick={clear} />
      </div>
    )
  )
}
