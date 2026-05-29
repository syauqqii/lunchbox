import { useEffect, useState } from 'react'
import { AdminLayout } from '@/components/AdminLayout'
import { useSessionStore } from '@/store/sessionStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { Order } from '@/types'
import api from '@/lib/api'

export default function AdminDashboard() {
  const { t } = useTranslation()
  const { sessions, fetchSessions } = useSessionStore()
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [orders, setOrders] = useState<Order[]>([])

  useEffect(() => { fetchSessions() }, [])

  useEffect(() => {
    if (sessions.length && !selectedSessionId) {
      const open = sessions.find((s) => s.status === 'open')
      setSelectedSessionId(open?.id || sessions[0]?.id || null)
    }
  }, [sessions])

  useEffect(() => {
    if (!selectedSessionId) return
    api.get(`/api/sessions/${selectedSessionId}/orders`).then((r) => setOrders(r.data))
  }, [selectedSessionId])

  const uniqueBuyers = new Set(orders.map((o) => o.buyer_id)).size
  const totalFood = orders.flatMap((o) => o.items).filter((i) => i.category === 'food').reduce((a, i) => a + i.quantity, 0)
  const totalDrink = orders.flatMap((o) => o.items).filter((i) => i.category === 'drink').reduce((a, i) => a + i.quantity, 0)
  const totalSpend = orders.flatMap((o) => o.items).reduce((a, i) => a + i.price * i.quantity, 0)

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t('nav.dashboard')}</h1>
          <select
            className="border rounded px-3 py-1.5 text-sm bg-background"
            value={selectedSessionId || ''}
            onChange={(e) => setSelectedSessionId(Number(e.target.value))}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>{s.title} ({s.date})</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title={t('stats.participants')} value={uniqueBuyers} />
          <StatCard title={t('stats.food')} value={totalFood} />
          <StatCard title={t('stats.drink')} value={totalDrink} />
          <StatCard title={t('stats.spending')} value={formatCurrency(totalSpend)} />
        </div>

        {/* Mini grouped chart */}
        {orders.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">{t('stats.menuBreakdown')}</CardTitle></CardHeader>
            <CardContent>
              {Object.entries(
                orders.flatMap((o) => o.items).reduce<Record<string, number>>((acc, item) => {
                  acc[item.menu_name] = (acc[item.menu_name] || 0) + item.quantity
                  return acc
                }, {})
              )
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([name, count]) => (
                  <div key={name} className="flex items-center gap-3 py-1">
                    <span className="text-sm w-40 truncate">{name}</span>
                    <div className="flex-1 bg-muted rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full"
                        style={{ width: `${Math.min((count / (totalFood + totalDrink)) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-8 text-right">×{count}</span>
                  </div>
                ))}
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  )
}

function StatCard({ title, value }: { title: string; value: string | number }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle></CardHeader>
      <CardContent><div className="text-2xl font-bold">{value}</div></CardContent>
    </Card>
  )
}
