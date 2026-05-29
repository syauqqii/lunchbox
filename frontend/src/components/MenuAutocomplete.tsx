import { useState, useEffect, useRef, useCallback } from 'react'
import api from '@/lib/api'
import { MenuSuggestion } from '@/types'
import { Input } from './ui/input'
import { cn } from '@/lib/utils'

interface Props {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}

export function MenuAutocomplete({ value, onChange, placeholder, className }: Props) {
  const [suggestions, setSuggestions] = useState<MenuSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const fetch = useCallback((q: string) => {
    if (q.length < 2) { setSuggestions([]); setOpen(false); return }
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try {
        const res = await api.get(`/api/menu-suggestions?q=${encodeURIComponent(q)}`)
        setSuggestions(res.data)
        setOpen(res.data.length > 0)
      } catch {}
    }, 300)
  }, [])

  useEffect(() => { fetch(value) }, [value, fetch])

  return (
    <div className={cn('relative', className)}>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onFocus={() => value.length >= 2 && suggestions.length > 0 && setOpen(true)}
      />
      {open && (
        <ul className="absolute z-50 w-full mt-1 bg-card border rounded-md shadow-lg max-h-48 overflow-auto">
          {suggestions.map((s) => (
            <li
              key={s.id}
              className="px-3 py-2 text-sm cursor-pointer hover:bg-accent"
              onMouseDown={() => { onChange(s.name); setOpen(false) }}
            >
              {s.name}
              <span className="ml-2 text-xs text-muted-foreground">×{s.use_count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
