import { useEffect, useRef } from 'react'
import { useSessionStore } from '@/store/sessionStore'
import { WSMessage } from '@/types'

const WS_URL = import.meta.env.VITE_WS_URL || `ws://${location.host}/ws`

let ws: WebSocket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let backoff = 1000

function clearReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
}

export function useWebSocket() {
  const store = useSessionStore()
  const storeRef = useRef(store)
  storeRef.current = store

  useEffect(() => {
    function connect() {
      storeRef.current.setWsStatus('reconnecting')
      ws = new WebSocket(WS_URL)

      ws.onopen = () => {
        backoff = 1000
        storeRef.current.setWsStatus('connected')
        clearReconnect()
      }

      ws.onmessage = (e) => {
        try {
          const msg: WSMessage = JSON.parse(e.data)
          const s = storeRef.current
          switch (msg.event) {
            case 'order.created':
              s.onOrderCreated(msg.payload as never)
              break
            case 'order.updated':
              s.onOrderUpdated(msg.payload as never)
              break
            case 'order.deleted':
              s.onOrderDeleted((msg.payload as { order_id: string }).order_id)
              break
            case 'order.status':
              s.onOrderStatus(msg.payload as never)
              break
            case 'order.change':
              s.onOrderChange(msg.payload as never)
              break
            case 'session.updated':
              s.onSessionUpdated(msg.payload as never)
              break
          }
        } catch {}
      }

      ws.onclose = () => {
        storeRef.current.setWsStatus('disconnected')
        backoff = Math.min(backoff * 2, 30000)
        reconnectTimer = setTimeout(connect, backoff)
      }

      ws.onerror = () => {
        ws?.close()
      }
    }

    if (!ws || ws.readyState === WebSocket.CLOSED) {
      connect()
    }

    return () => {
      clearReconnect()
      ws?.close()
    }
  }, [])
}
