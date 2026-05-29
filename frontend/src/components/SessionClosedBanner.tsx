import { Session } from '@/types'
import { formatDate } from '@/lib/utils'

interface Props {
  session: Session
}

export function SessionClosedBanner({ session }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 text-white p-8 text-center">
      <p className="text-2xl font-light mb-4 opacity-70">{formatDate(session.date)}</p>
      <h1 className="text-4xl md:text-6xl font-black uppercase tracking-widest">{session.title}</h1>
      {session.close_reason && (
        <p className="mt-6 text-lg opacity-60 max-w-md">{session.close_reason}</p>
      )}
      <p className="mt-10 text-sm opacity-40">Sesi ini telah ditutup</p>
    </div>
  )
}
