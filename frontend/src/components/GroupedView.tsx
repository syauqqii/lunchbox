import { useSessionStore } from '@/store/sessionStore'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { useTranslation } from 'react-i18next'

export function GroupedView({ sessionId }: { sessionId: number }) {
  const { t } = useTranslation()
  const { groupedItems, fetchGrouped } = useSessionStore()

  const refresh = () => fetchGrouped(sessionId)

  if (!groupedItems.length) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>{t('grouped.empty')}</p>
        <button className="mt-2 text-sm underline" onClick={refresh}>{t('common.refresh')}</button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold">{t('grouped.title')}</h2>
        <button className="text-sm text-primary underline" onClick={refresh}>{t('common.refresh')}</button>
      </div>
      {groupedItems.map((group) => (
        <Card key={group.menu_name}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">{group.menu_name}</CardTitle>
              <Badge variant="secondary">×{group.total}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {group.entries.map((entry, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <span className="font-medium min-w-20">{entry.buyer_name}</span>
                  <span className="text-muted-foreground">
                    ×{entry.quantity}
                    {entry.variants.length > 0 && ` · ${entry.variants.join(', ')}`}
                    {entry.notes && ` · "${entry.notes}"`}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
