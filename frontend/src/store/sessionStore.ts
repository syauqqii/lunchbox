import { create } from 'zustand'
import { Session, Order, GroupedItem } from '@/types'
import api from '@/lib/api'

interface SessionState {
  sessions: Session[]
  currentSession: Session | null
  orders: Order[]
  groupedItems: GroupedItem[]
  wsStatus: 'connected' | 'reconnecting' | 'disconnected'

  fetchSessions: () => Promise<void>
  setCurrentSession: (s: Session) => void
  fetchOrders: (sessionId: number) => Promise<void>
  fetchGrouped: (sessionId: number) => Promise<void>
  setWsStatus: (s: 'connected' | 'reconnecting' | 'disconnected') => void

  // WS handlers
  onOrderCreated: (order: Order) => void
  onOrderUpdated: (order: Order) => void
  onOrderDeleted: (orderId: string) => void
  onOrderStatus: (payload: { order_id: string; status: Order['status'] }) => void
  onOrderChange: (payload: { order_id: string; change_returned: boolean }) => void
  onSessionUpdated: (session: Session) => void
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],
  currentSession: null,
  orders: [],
  groupedItems: [],
  wsStatus: 'disconnected',

  fetchSessions: async () => {
    const res = await api.get('/api/sessions')
    set({ sessions: res.data })
  },

  setCurrentSession: (s) => set({ currentSession: s }),

  fetchOrders: async (sessionId) => {
    const res = await api.get(`/api/sessions/${sessionId}/orders`)
    set({ orders: res.data })
  },

  fetchGrouped: async (sessionId) => {
    const res = await api.get(`/api/sessions/${sessionId}/orders/grouped`)
    set({ groupedItems: res.data })
  },

  setWsStatus: (s) => set({ wsStatus: s }),

  onOrderCreated: (order) => {
    set((state) => ({ orders: [...state.orders, order] }))
    const sid = get().currentSession?.id
    if (sid) get().fetchGrouped(sid)
  },

  onOrderUpdated: (order) => {
    set((state) => ({
      orders: state.orders.map((o) => (o.id === order.id ? order : o)),
    }))
    const sid = get().currentSession?.id
    if (sid) get().fetchGrouped(sid)
  },

  onOrderDeleted: (orderId) => {
    set((state) => ({
      orders: state.orders.filter((o) => String(o.id) !== String(orderId)),
    }))
    const sid = get().currentSession?.id
    if (sid) get().fetchGrouped(sid)
  },

  onOrderStatus: ({ order_id, status }) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        String(o.id) === String(order_id) ? { ...o, status } : o
      ),
    }))
  },

  onOrderChange: ({ order_id, change_returned }) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        String(o.id) === String(order_id) ? { ...o, change_returned } : o
      ),
    }))
  },

  onSessionUpdated: (session) => {
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === session.id ? session : s)),
      currentSession:
        state.currentSession?.id === session.id ? session : state.currentSession,
    }))
  },
}))
