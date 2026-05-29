import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  theme: 'orange' | 'blue' | 'green'
  darkMode: boolean
  language: 'id' | 'en' | 'ja' | 'zh'
  setTheme: (t: SettingsState['theme']) => void
  setDarkMode: (v: boolean) => void
  setLanguage: (l: SettingsState['language']) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'orange',
      darkMode: false,
      language: 'id',
      setTheme: (theme) => set({ theme }),
      setDarkMode: (darkMode) => set({ darkMode }),
      setLanguage: (language) => set({ language }),
    }),
    { name: 'lb_settings' }
  )
)
