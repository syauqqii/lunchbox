import { useEffect, useState } from 'react'
import { AdminLayout } from '@/components/AdminLayout'
import { Buyer } from '@/types'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Trash2, UserCheck, UserX } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function AdminBuyers() {
  const { t } = useTranslation()
  const [buyers, setBuyers] = useState<Buyer[]>([])
  const [name, setName] = useState('')

  const fetch = () => api.get('/api/buyers').then((r) => setBuyers(r.data))

  useEffect(() => { fetch() }, [])

  const create = async () => {
    if (!name.trim()) return
    await api.post('/api/buyers', { name })
    setName('')
    fetch()
  }

  const toggle = async (b: Buyer) => {
    await api.put(`/api/buyers/${b.id}`, { active: !b.active })
    fetch()
  }

  const remove = async (id: number) => {
    if (!confirm(t('buyer.confirmDelete'))) return
    await api.delete(`/api/buyers/${id}`)
    fetch()
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t('nav.buyers')}</h1>

        <Card>
          <CardContent className="pt-4 flex gap-2">
            <Input placeholder={t('buyer.name')} value={name} onChange={(e) => setName(e.target.value)} />
            <Button onClick={create}>{t('common.add')}</Button>
          </CardContent>
        </Card>

        <div className="space-y-2">
          {buyers.map((b) => (
            <div key={b.id} className="flex items-center justify-between border rounded-md px-4 py-3">
              <span className={`font-medium ${!b.active ? 'line-through text-muted-foreground' : ''}`}>{b.name}</span>
              <div className="flex gap-2">
                <Button size="icon" variant="ghost" onClick={() => toggle(b)} title={b.active ? t('buyer.deactivate') : t('buyer.activate')}>
                  {b.active ? <UserCheck className="h-4 w-4 text-green-600" /> : <UserX className="h-4 w-4 text-muted-foreground" />}
                </Button>
                <Button size="icon" variant="ghost" onClick={() => remove(b.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  )
}
