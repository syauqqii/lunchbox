import { useState } from 'react'
import { Session, Buyer, Order, OrderItem } from '@/types'
import { useSessionStore } from '@/store/sessionStore'
import api from '@/lib/api'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Card, CardContent } from './ui/card'
import { MenuAutocomplete } from './MenuAutocomplete'
import { OrderStatusBadge } from './OrderStatusBadge'
import { formatCurrency } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { Trash2, Plus, Edit } from 'lucide-react'

interface Props {
  session: Session
  selectedBuyer: Buyer | null
  isAdmin: boolean
}

const emptyItem = (): OrderItem => ({
  menu_name: '', variants: [], notes: '', quantity: 1, price: 0, category: 'food',
})

export function OrderForm({ session, selectedBuyer, isAdmin }: Props) {
  const { t } = useTranslation()
  const { orders, fetchOrders, fetchGrouped } = useSessionStore()
  const [items, setItems] = useState<OrderItem[]>([emptyItem()])
  const [payment, setPayment] = useState(0)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const myOrder = selectedBuyer
    ? orders.find((o) => o.buyer_id === selectedBuyer.id)
    : null

  const canEdit = session.status === 'open'

  const startEdit = (order: Order) => {
    setEditingId(order.id)
    setItems(order.items.length > 0 ? order.items : [emptyItem()])
    setPayment(order.payment_amount)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setItems([emptyItem()])
    setPayment(0)
    setError('')
  }

  const addItem = () => setItems((prev) => [...prev, emptyItem()])
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i))

  const updateItem = (i: number, field: keyof OrderItem, value: unknown) => {
    setItems((prev) => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item))
  }

  const submit = async () => {
    if (!selectedBuyer && !isAdmin) { setError(t('order.selectBuyerFirst')); return }
    if (items.some((item) => !item.menu_name.trim())) { setError(t('order.menuRequired')); return }

    setLoading(true)
    setError('')
    try {
      if (editingId) {
        await api.put(`/api/orders/${editingId}`, { payment_amount: payment, items })
      } else {
        await api.post('/api/orders', {
          session_id: session.id,
          buyer_id: selectedBuyer!.id,
          payment_amount: payment,
          items,
        })
      }
      cancelEdit()
      fetchOrders(session.id)
      fetchGrouped(session.id)
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error || t('common.error'))
    } finally {
      setLoading(false)
    }
  }

  const deleteOrder = async (id: number) => {
    if (!confirm(t('order.confirmDelete'))) return
    await api.delete(`/api/orders/${id}`)
    fetchOrders(session.id)
    fetchGrouped(session.id)
  }

  const updateStatus = async (id: number, status: Order['status']) => {
    await api.patch(`/api/orders/${id}/status`, { status })
  }

  const toggleChange = async (order: Order) => {
    await api.patch(`/api/orders/${order.id}/change`, { change_returned: !order.change_returned })
  }

  const showForm = canEdit && (isAdmin || !myOrder || editingId !== null)

  return (
    <div className="space-y-4">
      {/* My existing order */}
      {myOrder && editingId !== myOrder.id && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">{myOrder.buyer_name}</span>
                <OrderStatusBadge status={myOrder.status} />
              </div>
              {canEdit && (
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost" onClick={() => startEdit(myOrder)}><Edit className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => deleteOrder(myOrder.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              )}
            </div>
            {myOrder.items.map((item, i) => (
              <div key={i} className="text-sm border-b py-2 last:border-0">
                <div className="flex justify-between">
                  <span className="font-medium">{item.menu_name} ×{item.quantity}</span>
                  <span>{formatCurrency(item.price * item.quantity)}</span>
                </div>
                {item.variants.length > 0 && <p className="text-xs text-muted-foreground">{item.variants.join(', ')}</p>}
                {item.notes && <p className="text-xs italic text-muted-foreground">{item.notes}</p>}
              </div>
            ))}
            <div className="mt-3 flex justify-between text-sm">
              <span>{t('order.payment')}: {formatCurrency(myOrder.payment_amount)}</span>
              {isAdmin && (
                <label className="flex items-center gap-1 text-xs cursor-pointer">
                  <input type="checkbox" checked={myOrder.change_returned} onChange={() => toggleChange(myOrder)} />
                  {t('order.changeSettled')}
                </label>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Order form */}
      {showForm && (
        <Card>
          <CardContent className="pt-4 space-y-4">
            <h3 className="font-semibold">{editingId ? t('order.editOrder') : t('order.newOrder')}</h3>

            {items.map((item, i) => (
              <div key={i} className="space-y-2 p-3 border rounded-md">
                <div className="flex gap-2 items-center">
                  <MenuAutocomplete
                    className="flex-1"
                    value={item.menu_name}
                    onChange={(v) => updateItem(i, 'menu_name', v)}
                    placeholder={t('order.menuName')}
                  />
                  <select
                    className="border rounded px-2 h-10 text-sm bg-background"
                    value={item.category}
                    onChange={(e) => updateItem(i, 'category', e.target.value)}
                  >
                    <option value="food">{t('order.food')}</option>
                    <option value="drink">{t('order.drink')}</option>
                  </select>
                  {items.length > 1 && (
                    <Button size="icon" variant="ghost" onClick={() => removeItem(i)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(i, 'quantity', Number(e.target.value))}
                    className="w-20"
                    placeholder={t('order.qty')}
                  />
                  <Input
                    type="number"
                    min={0}
                    value={item.price || ''}
                    onChange={(e) => updateItem(i, 'price', Number(e.target.value))}
                    className="flex-1"
                    placeholder={t('order.price')}
                  />
                </div>
                <Input
                  value={item.variants.join(', ')}
                  onChange={(e) => updateItem(i, 'variants', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))}
                  placeholder={t('order.variants')}
                />
                <Input
                  value={item.notes}
                  onChange={(e) => updateItem(i, 'notes', e.target.value)}
                  placeholder={t('order.notes')}
                />
              </div>
            ))}

            <Button variant="outline" size="sm" className="w-full" onClick={addItem}>
              <Plus className="h-4 w-4 mr-1" /> {t('order.addItem')}
            </Button>

            <Input
              type="number"
              min={0}
              value={payment || ''}
              onChange={(e) => setPayment(Number(e.target.value))}
              placeholder={t('order.paymentAmount')}
            />

            {error && <p className="text-destructive text-sm">{error}</p>}

            <div className="flex gap-2">
              <Button className="flex-1" onClick={submit} disabled={loading}>
                {loading ? t('common.saving') : t('common.save')}
              </Button>
              {editingId && (
                <Button variant="outline" onClick={cancelEdit}>{t('common.cancel')}</Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Admin: all orders */}
      {isAdmin && (
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">{t('order.allOrders')}</h3>
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{order.buyer_name}</span>
                  <div className="flex items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    <select
                      className="text-xs border rounded px-1 py-0.5 bg-background"
                      value={order.status}
                      onChange={(e) => updateStatus(order.id, e.target.value as Order['status'])}
                    >
                      {['ordered','bought','on_delivery','arrived','distributed'].map((s) => (
                        <option key={s} value={s}>{t(`status.${s}`)}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {order.items.map((item, i) => (
                  <div key={i} className="text-sm">
                    {item.menu_name} ×{item.quantity} — {formatCurrency(item.price * item.quantity)}
                  </div>
                ))}
                <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                  <span>{t('order.payment')}: {formatCurrency(order.payment_amount)}</span>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={order.change_returned} onChange={() => toggleChange(order)} />
                    {t('order.changeSettled')}
                  </label>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
