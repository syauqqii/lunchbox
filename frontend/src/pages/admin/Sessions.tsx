import { useEffect, useState } from 'react'
import { AdminLayout } from '@/components/AdminLayout'
import { useSessionStore } from '@/store/sessionStore'
import { Session } from '@/types'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { formatDate } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

export default function AdminSessions() {
  const { t } = useTranslation()
  const { sessions, fetchSessions } = useSessionStore()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [closeReason, setCloseReason] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => { fetchSessions() }, [])

  const createSession = async () => {
    if (!title.trim()) return
    setCreating(true)
    try {
      await api.post('/api/sessions', { title, date })
      setTitle('')
      fetchSessions()
    } finally {
      setCreating(false)
    }
  }

  const closeSession = async (id: number) => {
    if (!closeReason.trim()) { alert(t('session.closeReasonRequired')); return }
    await api.patch(`/api/sessions/${id}`, { status: 'closed', close_reason: closeReason })
    setCloseReason('')
    fetchSessions()
  }

  const openSession = async (id: number) => {
    await api.patch(`/api/sessions/${id}`, { status: 'open' })
    fetchSessions()
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t('nav.sessions')}</h1>

        {/* Create form */}
        <Card>
          <CardContent className="pt-4 space-y-3">
            <h2 className="font-semibold">{t('session.new')}</h2>
            <div className="flex gap-2">
              <Input placeholder={t('session.title')} value={title} onChange={(e) => setTitle(e.target.value)} />
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
            </div>
            <Button onClick={createSession} disabled={creating}>{t('session.create')}</Button>
          </CardContent>
        </Card>

        {/* List */}
        <div className="space-y-3">
          {sessions.map((s) => (
            <SessionRow
              key={s.id}
              session={s}
              closeReason={closeReason}
              setCloseReason={setCloseReason}
              onClose={() => closeSession(s.id)}
              onOpen={() => openSession(s.id)}
              t={t}
            />
          ))}
        </div>
      </div>
    </AdminLayout>
  )
}

function SessionRow({ session, closeReason, setCloseReason, onClose, onOpen, t }: {
  session: Session
  closeReason: string
  setCloseReason: (v: string) => void
  onClose: () => void
  onOpen: () => void
  t: (key: string) => string
}) {
  const [showClose, setShowClose] = useState(false)
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">{session.title}</p>
            <p className="text-sm text-muted-foreground">{formatDate(session.date)}</p>
            {session.close_reason && <p className="text-xs text-muted-foreground mt-1">{session.close_reason}</p>}
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-1 rounded-full ${session.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
              {t(`session.status.${session.status}`)}
            </span>
            {session.status === 'open' ? (
              <Button size="sm" variant="outline" onClick={() => setShowClose(!showClose)}>
                {t('session.close')}
              </Button>
            ) : (
              <Button size="sm" variant="outline" onClick={onOpen}>{t('session.reopen')}</Button>
            )}
          </div>
        </div>
        {showClose && (
          <div className="mt-3 flex gap-2">
            <Input
              placeholder={t('session.closeReason')}
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
            />
            <Button size="sm" variant="destructive" onClick={() => { onClose(); setShowClose(false) }}>
              {t('common.confirm')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
