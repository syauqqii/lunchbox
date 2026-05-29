import { AdminLayout } from '@/components/AdminLayout'
import { useSettingsStore } from '@/store/settingsStore'
import { useTranslation } from 'react-i18next'
import i18n from '@/i18n'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function AdminSettings() {
  const { t } = useTranslation()
  const { theme, darkMode, language, setTheme, setDarkMode, setLanguage } = useSettingsStore()

  const changeLanguage = (lang: 'id' | 'en' | 'ja' | 'zh') => {
    setLanguage(lang)
    i18n.changeLanguage(lang)
  }

  const changeDarkMode = (v: boolean) => {
    setDarkMode(v)
    if (v) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-lg">
        <h1 className="text-2xl font-bold">{t('nav.settings')}</h1>

        <Card>
          <CardHeader><CardTitle className="text-base">{t('settings.language')}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {(['id', 'en', 'ja', 'zh'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => changeLanguage(l)}
                  className={`px-4 py-2 rounded-md border text-sm ${language === l ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}
                >
                  {l === 'id' ? '🇮🇩 Indonesia' : l === 'en' ? '🇺🇸 English' : l === 'ja' ? '🇯🇵 日本語' : '🇨🇳 中文'}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">{t('settings.theme')}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {(['orange', 'blue', 'green'] as const).map((th) => (
                <button
                  key={th}
                  onClick={() => setTheme(th)}
                  className={`px-4 py-2 rounded-md border text-sm capitalize ${theme === th ? 'ring-2 ring-primary' : ''}`}
                >
                  {t(`settings.theme_${th}`)}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">{t('settings.darkMode')}</CardTitle></CardHeader>
          <CardContent>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={darkMode}
                onChange={(e) => changeDarkMode(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">{t('settings.enableDarkMode')}</span>
            </label>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
