import { Link } from 'react-router-dom'
import { Camera as Instagram, Shield } from 'lucide-react'
import { Card, Logo } from '../../components/ui'

export function Legal({ privacy = false }) {
  return (
    <div className="center-page">
      <Link to="/">
        <Logo />
      </Link>
      <Card title={privacy ? 'Maxfiylik siyosati' : 'Foydalanish shartlari'}>
        <Shield size={24} />
        <p>
          {privacy
            ? 'Demo ish maydonida kiritilgan biznes ma’lumotlari shu brauzerda saqlanadi. Maxfiy yoki haqiqiy mijoz ma’lumotlarini demo rejimiga kiritmang. Jonli Instagram ma’lumotlari sozlangan backend orqali qayta ishlanadi.'
            : 'BizFlow demo ish maydoni interfeysni baholash uchun mo‘ljallangan. Demo narxlari va operatsiyalari haqiqiy to‘lov yoki buyurtma hisoblanmaydi. Instagram ulanishida Meta platformasi shartlariga amal qiling.'}
        </p>
        <Link to="/">Bosh sahifaga qaytish</Link>
      </Card>
    </div>
  )
}
