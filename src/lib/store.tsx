import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { Draft, Outreach, Profile, Status } from './types'

export interface State {
  profile: Profile | null
  drafts: Record<string, Draft>
  outreach: Record<string, Outreach>
  shortlist: string[]
}

type Action =
  | { type: 'setProfile'; profile: Profile }
  | { type: 'saveDraft'; personId: string; draft: Draft }
  | { type: 'toggleShortlist'; personId: string }
  | { type: 'setStatus'; personId: string; status: Status; note?: string; sentTo?: string }
  | { type: 'setNotes'; personId: string; notes: string }
  | { type: 'setFollowUp'; personId: string; at?: number }
  | { type: 'reset' }

const KEY = 'warmstart:v1'
const empty: State = { profile: null, drafts: {}, outreach: {}, shortlist: [] }
const DAY = 86_400_000

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty, ...JSON.parse(raw) } : empty
  } catch {
    return empty
  }
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'setProfile':
      return { ...s, profile: a.profile }
    case 'saveDraft': {
      const prev = s.outreach[a.personId]
      const outreach = prev
        ? s.outreach
        : { ...s.outreach, [a.personId]: { status: 'drafted' as Status, history: [{ status: 'drafted' as Status, at: Date.now() }], notes: '' } }
      return { ...s, drafts: { ...s.drafts, [a.personId]: a.draft }, outreach }
    }
    case 'toggleShortlist':
      return {
        ...s,
        shortlist: s.shortlist.includes(a.personId) ? s.shortlist.filter((x) => x !== a.personId) : [...s.shortlist, a.personId],
      }
    case 'setStatus': {
      const prev = s.outreach[a.personId] ?? { status: 'drafted', history: [], notes: '' }
      const now = Date.now()
      // Sending (or following up) schedules a nudge 4 days out, the usual cold-email cadence.
      const followUpAt = a.status === 'sent' || a.status === 'followed_up' ? now + 4 * DAY : a.status === 'drafted' ? prev.followUpAt : undefined
      return {
        ...s,
        outreach: {
          ...s.outreach,
          [a.personId]: {
            ...prev,
            status: a.status,
            followUpAt,
            sentTo: a.sentTo ?? prev.sentTo,
            history: [...prev.history, { status: a.status, at: now, note: a.note }],
          },
        },
      }
    }
    case 'setNotes': {
      const prev = s.outreach[a.personId] ?? { status: 'drafted', history: [], notes: '' }
      return { ...s, outreach: { ...s.outreach, [a.personId]: { ...prev, notes: a.notes } } }
    }
    case 'setFollowUp': {
      const prev = s.outreach[a.personId]
      if (!prev) return s
      return { ...s, outreach: { ...s.outreach, [a.personId]: { ...prev, followUpAt: a.at } } }
    }
    case 'reset':
      return empty
  }
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* private mode: state just won't persist */
    }
  }, [state])
  const value = useMemo(() => ({ state, dispatch }), [state])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore outside provider')
  return c
}

export const STATUS_META: Record<Status, { label: string; color: string }> = {
  drafted: { label: 'Drafted', color: 'bg-stone-100 text-stone-700' },
  sent: { label: 'Sent', color: 'bg-blue-100 text-blue-700' },
  followed_up: { label: 'Followed up', color: 'bg-violet-100 text-violet-700' },
  replied: { label: 'Replied', color: 'bg-emerald-100 text-emerald-700' },
  meeting: { label: 'Call booked', color: 'bg-amber-100 text-amber-800' },
  closed: { label: 'Closed', color: 'bg-stone-200 text-stone-500' },
}
