import { useMemo, useState } from 'react'
import { Mail, Search, Star } from 'lucide-react'
import { Avatar, Empty, PageHeader, ReasonChip } from '../components/ui'
import { STARTUPS } from '../lib/data'
import { matchPct, rankPeople } from '../lib/match'
import { go } from '../lib/router'
import { STATUS_META, useStore } from '../lib/store'

export default function People() {
  const { state, dispatch } = useStore()
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('')
  const [stage, setStage] = useState('')
  const [onlyShortlist, setOnlyShortlist] = useState(false)

  const ranked = useMemo(() => (state.profile ? rankPeople(state.profile) : []), [state.profile])
  const sectors = useMemo(() => [...new Set(STARTUPS.flatMap((s) => s.sectors))].sort(), [])

  if (!state.profile) return <Empty title="Add your background first">People are ranked by what they have in common with you. <a className="text-brand-600 underline" href="#/">Start here</a>.</Empty>

  const rows = ranked
    .map((r, i) => ({ ...r, rank: i + 1 }))
    .filter((r) => !sector || r.person.startup.sectors.includes(sector))
    .filter((r) => !stage || r.person.startup.stage === stage)
    .filter((r) => !onlyShortlist || state.shortlist.includes(r.person.id))
    .filter((r) => {
      if (!q) return true
      const t = `${r.person.name} ${r.person.startup.name} ${r.person.role} ${r.person.startup.city}`.toLowerCase()
      return t.includes(q.toLowerCase())
    })
  const withConnection = ranked.filter((r) => r.reasons.some((x) => x.kind === 'school' || x.kind === 'company')).length

  return (
    <div>
      <PageHeader
        step="Step 2"
        title={`People · ${ranked.length} ranked for you`}
        subtitle={`Founders of ${STARTUPS.length} Indian startups, ranked by what they share with you. ${withConnection} ${withConnection === 1 ? "shares" : "share"} a school or employer with you.`}
        right={
          state.shortlist.length > 0 && (
            <button className="btn-primary" onClick={() => go(`/compose/${state.shortlist[0]}`)}>
              <Mail size={15} /> Draft emails for {state.shortlist.length} shortlisted
            </button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search size={15} className="absolute top-2.5 left-3 text-stone-400" />
          <input className="input pl-9" placeholder="Search people, companies, cities" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={sector} onChange={(e) => setSector(e.target.value)}>
          <option value="">All sectors</option>
          {sectors.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="input w-auto" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">All stages</option>
          {['Early', 'Growth', 'Late', 'Listed'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`btn-ghost ${onlyShortlist ? 'border-brand-500 text-brand-700' : ''}`} onClick={() => setOnlyShortlist((x) => !x)}>
          <Star size={15} className={onlyShortlist ? 'fill-brand-500 text-brand-500' : ''} /> Shortlist ({state.shortlist.length})
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[48px_1.4fr_1fr_1.6fr_70px_90px] gap-3 border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-stone-500 md:grid">
          <div>Rank</div><div>Person</div><div>Company</div><div>Connection</div><div>Match</div><div></div>
        </div>
        {rows.map((r) => {
          const p = r.person
          const starred = state.shortlist.includes(p.id)
          const o = state.outreach[p.id]
          return (
            <div
              key={p.id}
              className="grid cursor-pointer grid-cols-[40px_1fr] gap-3 border-b border-stone-100 px-4 py-3 last:border-0 hover:bg-brand-50/40 md:grid-cols-[48px_1.4fr_1fr_1.6fr_70px_90px] md:items-center"
              onClick={() => go(`/person/${p.id}`)}
            >
              <div className="text-sm font-semibold text-stone-400">#{r.rank}</div>
              <div className="flex items-center gap-3">
                <Avatar name={p.name} size={36} />
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="truncate text-xs text-stone-500">{p.role}</div>
                </div>
              </div>
              <div className="col-start-2 text-sm md:col-start-auto">
                <div className="font-medium">{p.startup.name}</div>
                <div className="text-xs text-stone-500">{p.startup.city} · {p.startup.stage}</div>
              </div>
              <div className="col-start-2 flex flex-wrap gap-1 md:col-start-auto">
                {r.reasons.slice(0, 3).map((x, i) => <ReasonChip key={i} r={x} />)}
                {r.reasons.length === 0 && <span className="text-xs text-stone-400">No shared facts yet</span>}
              </div>
              <div className="col-start-2 md:col-start-auto">
                <div className="text-sm font-semibold">{matchPct(r.score)}%</div>
                <div className="mt-1 h-1.5 w-14 rounded-full bg-stone-100"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${matchPct(r.score)}%` }} /></div>
              </div>
              <div className="col-start-2 flex items-center gap-1 md:col-start-auto md:justify-end" onClick={(e) => e.stopPropagation()}>
                {o && <span className={`chip ${STATUS_META[o.status].color}`}>{STATUS_META[o.status].label}</span>}
                <button className="rounded p-1.5 hover:bg-stone-100" title="Shortlist" onClick={() => dispatch({ type: 'toggleShortlist', personId: p.id })}>
                  <Star size={16} className={starred ? 'fill-brand-500 text-brand-500' : 'text-stone-400'} />
                </button>
                <button className="rounded p-1.5 hover:bg-stone-100" title="Draft email" onClick={() => go(`/compose/${p.id}`)}>
                  <Mail size={16} className="text-stone-500" />
                </button>
              </div>
            </div>
          )
        })}
        {rows.length === 0 && <div className="p-8 text-center text-sm text-stone-500">No one matches these filters.</div>}
      </div>
    </div>
  )
}
