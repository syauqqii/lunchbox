import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionStore } from '@/store/sessionStore'
import { Session } from '@/types'
import { formatDate } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'

export default function Home() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { sessions, fetchSessions } = useSessionStore()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSessions().finally(() => setLoading(false))
  }, [fetchSessions])

  const openSessions = sessions.filter((s) => s.status === 'open')
  const closedSessions = sessions.filter((s) => s.status === 'closed')

  if (loading) return <div className="flex h-screen items-center justify-center">{t('common.loading')}</div>

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">🍱 Lunchbox</h1>
        <p className="text-muted-foreground mb-8">{t('home.subtitle')}</p>

        {openSessions.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-3 text-green-600">{t('home.openSessions')}</h2>
            <div className="space-y-3">
              {openSessions.map((s) => (
                <SessionCard key={s.id} session={s} onClick={() => navigate(`/session/${s.id}`)} />
              ))}
            </div>
          </section>
        )}

        {closedSessions.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold mb-3 text-muted-foreground">{t('home.pastSessions')}</h2>
            <div className="space-y-3">
              {closedSessions.slice(0, 5).map((s) => (
                <SessionCard key={s.id} session={s} onClick={() => navigate(`/session/${s.id}`)} />
              ))}
            </div>
          </section>
        )}

        {sessions.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('home.noSessions')}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

function SessionCard({ session, onClick }: { session: Session; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={onClick}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{session.title}</CardTitle>
          <span className={`text-xs px-2 py-1 rounded-full ${session.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
            {t(`session.status.${session.status}`)}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{formatDate(session.date)}</p>
        {session.close_reason && (
          <p className="text-xs text-muted-foreground mt-1">{session.close_reason}</p>
        )}
        <Button variant="outline" size="sm" className="mt-3">{t('home.enter')}</Button>
      </CardContent>
    </Card>
  )
}
