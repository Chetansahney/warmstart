import { useState, type ReactNode } from 'react'
import { Briefcase, GraduationCap, MapPin, Sparkles, Tag, Users, Wrench, X } from 'lucide-react'
import type { Reason } from '../lib/types'

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('')
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue} 55% 45%)` }}
    >
      {initials}
    </div>
  )
}

const REASON_STYLE: Record<Reason['kind'], { cls: string; icon: ReactNode }> = {
  school: { cls: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200', icon: <GraduationCap size={12} /> },
  network: { cls: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100', icon: <Users size={12} /> },
  company: { cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200', icon: <Briefcase size={12} /> },
  sector: { cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', icon: <Sparkles size={12} /> },
  skill: { cls: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200', icon: <Wrench size={12} /> },
  city: { cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', icon: <MapPin size={12} /> },
  stage: { cls: 'bg-stone-100 text-stone-600 ring-1 ring-stone-200', icon: <Tag size={12} /> },
}

export function ReasonChip({ r }: { r: Reason }) {
  const s = REASON_STYLE[r.kind]
  return (
    <span className={`chip ${s.cls}`} title={r.detail}>
      {s.icon}
      {r.label}
    </span>
  )
}

export function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const v = draft.trim()
    if (v && !value.includes(v)) onChange([...value, v])
    setDraft('')
  }
  return (
    <div className="input flex min-h-10 flex-wrap items-center gap-1.5 py-1.5">
      {value.map((v) => (
        <span key={v} className="chip bg-stone-100 text-stone-700">
          {v}
          <button className="cursor-pointer text-stone-400 hover:text-stone-700" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        className="min-w-24 flex-1 bg-transparent text-sm outline-none"
        value={draft}
        placeholder={value.length ? '' : placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
        }}
        onBlur={add}
      />
    </div>
  )
}

export function PageHeader({ step, title, subtitle, right }: { step?: string; title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {step && <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">{step}</div>}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-stone-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="text-base font-medium">{title}</div>
      <div className="text-sm text-stone-500">{children}</div>
    </div>
  )
}
