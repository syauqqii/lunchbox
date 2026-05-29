import { useEffect, useState } from 'react'
import { AdminLayout } from '@/components/AdminLayout'
import { Admin } from '@/types'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/store/authStore'

export default function AdminAccounts() {
  const { t } = useTranslation()
  const { admin: me } = useAuthStore()
  const [admins, setAdmins] = useState<Admin[]>([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const fetch = () => api.get('/api/admins').then((r) => setAdmins(r.data))
  useEffect(() => { fetch() }, [])

  const create = async () => {
    if (!email || !password || !name) { setError(t('accounts.allFieldsRequired')); return }
    try {
      await api.post('/api/admins', { email, password, name })
      setEmail(''); setPassword(''); setName(''); setError('')
      fetch()
    } catch (e: unknown) {
      setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error || t('common.error'))
    }
  }

  const remove = async (id: number) => {
    if (!confirm(t('accounts.confirmDelete'))) return
    await api.delete(`/api/admins/${id}`)
    fetch()
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t('nav.accounts')}</h1>

        <Card>
          <CardContent className="pt-4 space-y-3">
            <h2 className="font-semibold">{t('accounts.newAdmin')}</h2>
            <Input placeholder={t('auth.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input placeholder={t('accounts.fullName')} value={name} onChange={(e) => setName(e.target.value)} />
            <Input type="password" placeholder={t('auth.password')} value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="text-destructive text-sm">{error}</p>}
            <Button onClick={create}>{t('common.add')}</Button>
          </CardContent>
        </Card>

        <div className="space-y-2">
          {admins.map((a) => (
            <div key={a.id} className="flex items-center justify-between border rounded-md px-4 py-3">
              <div>
                <p className="font-medium">{a.name}</p>
                <p className="text-sm text-muted-foreground">{a.email}</p>
              </div>
              {a.id !== me?.id && (
                <Button size="icon" variant="ghost" onClick={() => remove(a.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  )
}
