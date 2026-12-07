import { Link } from 'react-router-dom'
import { Badge, Card, Heading } from '../../../components/ui'
import './BotSetup.css'

export default function BotSetup() {
  return (
    <div className="bot-setup">
      <Heading
        title="Bot"
        description="Botni sozlash va mavjud Instagram avtomatizatsiyasini boshqarish."
      />
      <Card
        title="Yangi bot"
        action={<Badge tone="amber">Talablar kutilmoqda</Badge>}
      >
        <p>
          Botning kanali, buyruqlari va ishlash tartibi kelgach, sozlamalar shu
          bo‘limga qo‘shiladi.
        </p>
      </Card>
      <Card title="Instagram avtomatizatsiyasi">
        <p>
          Kommentariya va Direct qoidalarini biznes kabinetidan sozlash mumkin.
        </p>
        <Link className="button secondary" to="/app/automations">
          Avtomatizatsiyani ochish
        </Link>
      </Card>
    </div>
  )
}
