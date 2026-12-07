import { Link } from 'react-router-dom'
import { CircleHelp } from 'lucide-react'
import { Card, Heading } from '../../components/ui'

export function Help() {
  return (
    <>
      <Heading
        title="Yordam markazi"
        description="BizFlow’dan foydalanish bo‘yicha qo‘llanmalar."
      />
      <div className="feature-grid">
        {[
          [
            'Integratsiyalar',
            'Instagram akkauntini ulash yoki yangilash.',
            'integrations',
          ],
          ['Xabarlar', 'Suhbatlar bilan ishlash va AI pauzasi.', 'inbox'],
          [
            'AI bilimlar bazasi',
            'Qoidalar, biznes ma’lumotlari va limitlar.',
            'knowledge',
          ],
        ].map(([title, text, path]) => (
          <Card key={title} title={title}>
            <CircleHelp size={24} />
            <p>{text}</p>
            <Link className="button secondary" to={'/app/' + path}>
              Bo‘limni ochish
            </Link>
          </Card>
        ))}
      </div>
    </>
  )
}
