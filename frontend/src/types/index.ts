export interface Admin {
  id: number
  email: string
  name: string
  created_at: string
}

export interface Buyer {
  id: number
  name: string
  active: boolean
  created_at: string
}

export interface Session {
  id: number
  title: string
  date: string
  status: 'open' | 'closed'
  close_reason?: string
  created_at: string
}

export interface OrderItem {
  id?: number
  order_id?: number
  menu_name: string
  variants: string[]
  notes: string
  quantity: number
  price: number
  category: 'food' | 'drink'
}

export interface Order {
  id: number
  session_id: number
  buyer_id: number
  buyer_name: string
  payment_amount: number
  change_returned: boolean
  status: 'ordered' | 'bought' | 'on_delivery' | 'arrived' | 'distributed'
  items: OrderItem[]
  created_at: string
  updated_at: string
}

export interface GroupedEntry {
  buyer_name: string
  variants: string[]
  notes: string
  quantity: number
}

export interface GroupedItem {
  menu_name: string
  entries: GroupedEntry[]
  total: number
}

export interface HistoryLog {
  id: number
  session_id: number
  buyer_id: number
  buyer_name_snapshot: string
  session_title_snapshot: string
  items_snapshot: OrderItem[]
  payment_amount: number
  change_returned: boolean
  created_at: string
}

export interface MenuSuggestion {
  id: number
  name: string
  use_count: number
}

export interface WSMessage {
  event: string
  payload: unknown
}
