import { useState } from 'react'
import { Bell, CreditCard, ShieldCheck, Wallet } from 'lucide-react'
import {
  Button,
  Card,
  Confirm,
  Empty,
  Heading,
  Metric,
} from '../../components/ui'
import { useSetting, useToast } from '../../store'
import { live } from '../../services/api'
import { PlanCards } from '../../components/billing/PlanCards'

export function Billing() {
  const [interval, setInterval] = useState('monthly'),
    [plan, changePlan] = useSetting('plan', 'Free'),
    [pending, setPending] = useState(null)
  const toast = useToast((s) => s.show)
  return (
    <>
      <Heading
        title="Tariflar va to‘lovlar"
        description="Demo tarif va limitlar. To‘lov provayderi ulanmagan."
        actions={
          <select
            aria-label="To‘lov davri"
            value={interval}
            onChange={(e) => setInterval(e.target.value)}
          >
            <option value="monthly">Oylik</option>
            <option value="annual">Yillik</option>
          </select>
        }
      />
      <div className="metric-grid">
        <Metric label="Joriy demo tarif" value={plan} icon={CreditCard} />
        <Metric
          label="AI limiti"
          value={
            plan === 'Free' ? '1 000' : plan === 'Pro' ? '10 000' : '50 000'
          }
          icon={ShieldCheck}
        />
        <Metric
          label="Xabar limiti"
          value={plan === 'Free' ? '100' : plan === 'Pro' ? '2 000' : '10 000'}
          icon={Bell}
        />
        <Metric label="Obuna muddati" value="—" icon={Wallet} />
      </div>
      <PlanCards
        action={(name) => (
          <Button
            kind={name === plan ? 'secondary' : 'primary'}
            disabled={live || name === plan}
            onClick={() => setPending(name)}
          >
            {name === plan
              ? 'Joriy tarif'
              : interval === 'annual'
                ? 'Yillik demo tarif'
                : 'Tarifni tanlash'}
          </Button>
        )}
      />
      <Card title="To‘lovlar tarixi">
        <Empty text="To‘lov tarixi mavjud emas." />
      </Card>
      {pending && (
        <Confirm
          title={pending + ' demo tarifini tanlash'}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            changePlan(pending)
            setPending(null)
            toast('Demo tarif yangilandi')
          }}
        />
      )}
    </>
  )
}
