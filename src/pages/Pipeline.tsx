import { useState } from 'react'
import { Bell, Download, LayoutGrid, List } from 'lucide-react'
import { Avatar, Empty, PageHeader } from '../components/ui'
import { personById } from '../lib/data'
import { go } from '../lib/router'
import { STATUS_META, useStore } from '../lib/store'
import type { Status } from '../lib/types'

const COLUMNS: Status[] = ['drafted', 'sent', 'followed_up', 'replied', 'meeting', 'closed']
const fmt = (t?: number) => (t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '—')

export default function Pipeline() {
  const { state, dispatch } = useStore()
  const [view, setView] = useState<'board' | 'table'>('board')
  const entries = Object.entries(state.outreach)
    .map(([id, o]) => ({ id, o, p: personById(id) }))
    .filter((e) => e.p)
    .sort((a, b) => (b.o.history.at(-1)?.at ?? 0) - (a.o.history.at(-1)?.at ?? 0))

  if (entries.length === 0) return <Empty title="Nothing in your pipeline yet">Draft an email from the <a className="text-brand-600 underline" href="#/people">People</a> page and it shows up here.</Empty>

  const count = (s: Status) => entries.filter((e) => e.o.status === s).length
  const contacted = entries.filter((e) => e.o.status !== 'drafted').length
  const replied = count('replied') + count('meeting')
  const due = entries.filter((e) => e.o.followUpAt && e.o.followUpAt < Date.now() && (e.o.status === 'sent' || e.o.status === 'followed_up'))

  const exportCsv = () => {
    const rows = [['name', 'company', 'role', 'status', 'last_update', 'follow_up', 'sent_to', 'subject', 'notes']]
    for (const { id, o, p } of entries) {
      rows.push([p!.name, p!.startup.name, p!.role, o.status, new Date(o.history.at(-1)!.at).toISOString(), o.followUpAt ? new Date(o.followUpAt).toISOString() : '', o.sentTo ?? '', state.drafts[id]?.subject ?? '', o.notes])
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'warmstart-outreach.csv'
    a.click()
  }

  return (
    <div>
      <PageHeader
        step="Step 4"
        title="Pipeline"
        subtitle="Who you've contacted and what happened next. Sending schedules a follow-up nudge for 4 days later."
        right={
          <div className="flex gap-2">
            <div className="flex rounded-lg border border-stone-300 bg-white p-0.5">
              <button className={`rounded-md p-1.5 ${view === 'board' ? 'bg-stone-100' : ''}`} onClick={() => setView('board')} title="Board"><LayoutGrid size={16} /></button>
              <button className={`rounded-md p-1.5 ${view === 'table' ? 'bg-stone-100' : ''}`} onClick={() => setView('table')} title="Table"><List size={16} /></button>
            </div>
            <button className="btn-ghost" onClick={exportCsv}><Download size={15} /> Export CSV</button>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="In pipeline" value={entries.length} />
        <Kpi label="Contacted" value={contacted} />
        <Kpi label="Reply rate" value={contacted ? `${Math.round((replied / contacted) * 100)}%` : '—'} />
        <Kpi label="Follow-ups due" value={due.length} highlight={due.length > 0} />
      </div>

      {due.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <Bell size={15} /> Follow up with: {due.map((d) => <a key={d.id} className="font-medium underline" href={`#/compose/${d.id}`}>{d.p!.name}</a>)}
        </div>
      )}

      {view === 'board' ? (
        <div className="grid grid-cols-[repeat(6,minmax(160px,1fr))] gap-3 overflow-x-auto pb-2">
          {COLUMNS.map((col) => (
            <div key={col} className="min-w-0 rounded-xl bg-stone-100/70 p-2">
              <div className="mb-2 flex items-center justify-between px-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
                {STATUS_META[col].label}<span>{count(col)}</span>
              </div>
              <div className="space-y-2">
                {entries.filter((e) => e.o.status === col).map(({ id, o, p }) => (
                  <div key={id} className="card p-3">
                    <div className="flex cursor-pointer items-center gap-2" onClick={() => go(`/person/${id}`)}>
                      <Avatar name={p!.name} size={26} />
                      <div className="min-w-0"><div className="truncate text-sm font-medium">{p!.name}</div><div className="truncate text-xs text-stone-500">{p!.startup.name}</div></div>
                    </div>
                    {o.followUpAt && <div className="mt-2 text-[11px] text-stone-500">Follow up {fmt(o.followUpAt)}</div>}
                    <select className="input mt-2 w-full py-1 text-xs" value={o.status} onChange={(e) => dispatch({ type: 'setStatus', personId: id, status: e.target.value as Status })}>
                      {COLUMNS.map((c) => <option key={c} value={c}>{STATUS_META[c].label}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr><th className="px-4 py-2.5">Person</th><th>Status</th><th>Last update</th><th>Follow-up</th><th className="w-1/3">Notes</th></tr>
            </thead>
            <tbody>
              {entries.map(({ id, o, p }) => (
                <tr key={id} className="border-t border-stone-100 align-top">
                  <td className="px-4 py-3"><a className="font-medium hover:underline" href={`#/compose/${id}`}>{p!.name}</a><div className="text-xs text-stone-500">{p!.startup.name}</div></td>
                  <td className="py-3">
                    <select className="input w-auto py-1 text-xs" value={o.status} onChange={(e) => dispatch({ type: 'setStatus', personId: id, status: e.target.value as Status })}>
                      {COLUMNS.map((c) => <option key={c} value={c}>{STATUS_META[c].label}</option>)}
                    </select>
                  </td>
                  <td className="py-3 text-stone-600">{fmt(o.history.at(-1)?.at)}</td>
                  <td className="py-3 text-stone-600">{fmt(o.followUpAt)}</td>
                  <td className="py-2 pr-4"><textarea className="input h-14 text-xs" value={o.notes} placeholder="e.g. replied, asked for portfolio" onChange={(e) => dispatch({ type: 'setNotes', personId: id, notes: e.target.value })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Kpi({ label, value, highlight }: { label: string; value: number | string; highlight?: boolean }) {
  return (
    <div className={`card p-4 ${highlight ? 'ring-2 ring-amber-300' : ''}`}>
      <div className="text-xs text-stone-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  )
}
