import { Camera as Instagram } from 'lucide-react'
import { Card } from '../ui'

export const plans = [
  [
    'Free',
    '0',
    ['Buyurtmalar va mijozlar', 'Mahsulot katalogi', 'Asosiy analitika'],
  ],
  [
    'Pro',
    '199 000',
    ['Instagram avtomatizatsiyasi', 'AI Assistant', 'Kengaytirilgan analitika'],
  ],
  [
    'Business',
    '499 000',
    ['Bir nechta biznes', 'Jamoa boshqaruvi', 'Kengaytirilgan hisobotlar'],
  ],
]
export function PlanCards({ action }) {
  return (
    <div className="plan-grid">
      {plans.map(([name, price, features]) => (
        <Card
          key={name}
          title={name}
          className={name === 'Pro' ? 'featured-plan' : ''}
        >
          <div className="plan-price">
            {price}
            <small> so‘m / oy</small>
          </div>
          <ul>
            {features.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {action(name)}
        </Card>
      ))}
    </div>
  )
}
