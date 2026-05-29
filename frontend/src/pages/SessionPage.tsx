import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSessionStore } from '@/store/sessionStore'
import { useAuthStore } from '@/store/authStore'
import { Buyer } from '@/types'
import api from '@/lib/api'
import { SessionClosedBanner } from '@/components/SessionClosedBanner'
import { WSStatusIndicator } from '@/components/WSStatusIndicator'
import { OrderForm } from '@/components/OrderForm'
import { GroupedView } from '@/components/GroupedView'
import { HistoryView } from '@/components/HistoryView'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'

type Tab = 'order' | 'grouped' | 'history'

export default function SessionPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { sessions, currentSession, setCurrentSession, fetchOrders, fetchGrouped, fetchSessions } = useSessionStore()
  const { isAdmin } = useAuthStore()

  const [buyers, setBuyers] = useState<Buyer[]>([])
  const [selectedBuyer, setSelectedBuyer] = useState<Buyer | null>(null)
  const [tab, setTab] = useState<Tab>('order')

  useEffect(() => {
    if (!sessions.length) fetchSessions()
  }, [])

  useEffect(() => {
    const s = sessions.find((s) => s.id === Number(id))
    if (s) setCurrentSession(s)
  }, [sessions, id])

  useEffect(() => {
    if (!id) return
    fetchOrders(Number(id))
    fetchGrouped(Number(id))
    api.get('/api/buyers').then((r) => setBuyers(r.data.filter((b: Buyer) => b.active)))
  }, [id])

  if (!currentSession) return (
    <div className="flex h-screen items-center justify-center">{t('common.loading')}</div>
  )

  return (
    <div className="min-h-screen bg-background">
      {currentSession.status === 'closed' && tab === 'order' && !isAdmin && (
        <SessionClosedBanner session={currentSession} />
      )}

      <header className="border-b px-4 py-3 flex items-center justify-between sticky top-0 bg-background/95 backdrop-blur z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="text-muted-foreground hover:text-foreground">←</button>
          <div>
            <h1 className="font-bold leading-tight">{currentSession.title}</h1>
            <p className="text-xs text-muted-foreground">{currentSession.date}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <WSStatusIndicator />
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>Admin</Button>
          )}
        </div>
      </header>

      {/* Buyer selector (non-admin) */}
      {!isAdmin && (
        <div className="px-4 py-3 border-b bg-muted/30">
          <label className="text-sm font-medium mr-2">{t('session.whoAreYou')}</label>
          <select
            className="border rounded px-2 py-1 text-sm bg-background"
            value={selectedBuyer?.id || ''}
            onChange={(e) => {
              const b = buyers.find((b) => b.id === Number(e.target.value))
              setSelectedBuyer(b || null)
            }}
          >
            <option value="">{t('session.selectName')}</option>
            {buyers.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b px-4">
        {(['order', 'grouped', 'history'] as Tab[]).map((t_) => (
          <button
            key={t_}
            onClick={() => setTab(t_)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${tab === t_ ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            {t(`tabs.${t_}`)}
          </button>
        ))}
      </div>

      <div className="p-4 max-w-3xl mx-auto">
        {tab === 'order' && (
          <OrderForm
            session={currentSession}
            selectedBuyer={selectedBuyer}
            isAdmin={isAdmin}
          />
        )}
        {tab === 'grouped' && <GroupedView sessionId={Number(id)} />}
        {tab === 'history' && <HistoryView sessionId={Number(id)} />}
      </div>
    </div>
  )
}
