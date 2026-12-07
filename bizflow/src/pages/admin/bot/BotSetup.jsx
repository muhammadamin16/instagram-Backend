import { Link } from 'react-router-dom'
import {
  Badge,
  Card,
  ErrorBox,
  Heading,
  Skeleton,
} from '../../../components/ui'
import { useRequest } from '../../../hooks/useRequest'
import { live, platformService } from '../../../services/api'
import './BotSetup.css'

export default function BotSetup() {
  const overview = useRequest(platformService.overview, live)
  return (
    <div className="bot-setup">
      <Heading
        title="Bot"
        description="Yangi akkauntlarni Telegram orqali tasdiqlash."
      />
      <Card title="Telegram tasdiqlash boti">
        {overview.loading ? (
          <Skeleton />
        ) : overview.error ? (
          <ErrorBox error={overview.error} retry={overview.retry} />
        ) : (
          <Badge tone={overview.data?.telegramVerification ? 'green' : 'amber'}>
            {overview.data?.telegramVerification
              ? 'Backend sozlamalari mavjud'
              : 'Backend sozlamalari kutilmoqda'}
          </Badge>
        )}
        <p>
          Ro‘yxatdan o‘tuvchi botda o‘z raqamini ulashadi va kelgan kodni
          BizFlow sahifasiga kiritadi.
        </p>
        <p>
          Serverda bot tokeni, username va webhook maxfiy kaliti kerak. Telegram
          webhook manzili backend URL’idan keyin <code>/webhooks/telegram</code>{' '}
          bo‘ladi.
        </p>
        <Link className="button secondary" to="/admin/integrations">
          Integratsiyalarni ochish
        </Link>
      </Card>
    </div>
  )
}
