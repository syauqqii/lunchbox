import { useSessionStore } from '@/store/sessionStore'
import { cn } from '@/lib/utils'

export function WSStatusIndicator() {
  const status = useSessionStore((s) => s.wsStatus)

  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={cn('h-2 w-2 rounded-full', {
          'bg-green-500': status === 'connected',
          'bg-yellow-500 animate-pulse': status === 'reconnecting',
          'bg-red-500': status === 'disconnected',
        })}
      />
      <span className="hidden sm:inline">
        {status === 'connected' ? 'Live' : status === 'reconnecting' ? 'Reconnecting...' : 'Offline'}
      </span>
    </div>
  )
}
