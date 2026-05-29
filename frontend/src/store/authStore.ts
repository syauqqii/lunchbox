import { create } from 'zustand'
import { Admin } from '@/types'

interface AuthState {
  token: string | null
  admin: Admin | null
  isAdmin: boolean
  login: (token: string, admin: Admin) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem('lb_token'),
  admin: (() => {
    try { return JSON.parse(localStorage.getItem('lb_admin') || 'null') } catch { return null }
  })(),
  isAdmin: !!localStorage.getItem('lb_token'),

  login: (token, admin) => {
    localStorage.setItem('lb_token', token)
    localStorage.setItem('lb_admin', JSON.stringify(admin))
    set({ token, admin, isAdmin: true })
  },

  logout: () => {
    localStorage.removeItem('lb_token')
    localStorage.removeItem('lb_admin')
    set({ token: null, admin: null, isAdmin: false })
  },
}))
