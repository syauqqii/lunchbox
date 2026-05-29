import { Badge } from './ui/badge'
import { Order } from '@/types'
import { useTranslation } from 'react-i18next'

const statusVariant: Record<Order['status'], 'default' | 'secondary' | 'warning' | 'success' | 'outline'> = {
  ordered: 'outline',
  bought: 'secondary',
  on_delivery: 'warning',
  arrived: 'default',
  distributed: 'success',
}

export function OrderStatusBadge({ status }: { status: Order['status'] }) {
  const { t } = useTranslation()
  return <Badge variant={statusVariant[status]}>{t(`status.${status}`)}</Badge>
}
