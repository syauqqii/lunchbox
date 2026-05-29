import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { HistoryLog } from '@/types'
import { Card, CardContent } from './ui/card'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

export function HistoryView({ sessionId }: { sessionId: number }) {
  const { t } = useTranslation()
  const [logs, setLogs] = useState<HistoryLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get(`/api/history?session_id=${sessionId}`)
      .then((r) => setLogs(r.data))
      .finally(() => setLoading(false))
  }, [sessionId])

  if (loading) return <div className="py-12 text-center text-muted-foreground">{t('common.loading')}</div>
  if (!logs.length) return <div className="py-12 text-center text-muted-foreground">{t('history.empty')}</div>

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">{t('history.title')}</h2>
      {logs.map((log) => {
        const items = Array.isArray(log.items_snapshot) ? log.items_snapshot : []
        return (
          <Card key={log.id}>
            <CardContent className="pt-4">
              <div className="flex justify-between mb-2">
                <span className="font-medium">{log.buyer_name_snapshot}</span>
                <span className="text-xs text-muted-foreground">{formatDate(log.created_at)}</span>
              </div>
              {items.map((item, i) => (
                <div key={i} className="text-sm text-muted-foreground">
                  {item.menu_name} ×{item.quantity}
                </div>
              ))}
              <p className="text-xs mt-2">{t('order.payment')}: {formatCurrency(log.payment_amount)}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
