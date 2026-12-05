import { useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft, Briefcase, Building2, CheckCircle2, ExternalLink, GraduationCap, Loader2, Mail, MapPin, Star, XCircle } from 'lucide-react'
import { Avatar, Empty, ReasonChip } from '../components/ui'
import { personById } from '../lib/data'
import { candidates, lookupMx, providerNote, type MxResult } from '../lib/emailFinder'
import { matchPct, scorePerson } from '../lib/match'
import { go } from '../lib/router'
import { STATUS_META, useStore } from '../lib/store'

export default function PersonView({ id }: { id: string }) {
  const { state, dispatch } = useStore()
  const p = personById(id)
  const ranked = useMemo(() => (p && state.profile ? scorePerson(p, state.profile) : null), [p, state.profile])
  const [mx, setMx] = useState<MxResult | null>(null)
  const [checking, setChecking] = useState(false)

  if (!p) return <Empty title="Person not found" />
  const s = p.startup
  const cands = candidates(p.name, s.domain)
  const o = state.outreach[p.id]
  const starred = state.shortlist.includes(p.id)

  const check = async () => {
    setChecking(true)
    setMx(await lookupMx(s.domain))
    setChecking(false)
  }

  return (
    <div>
      <button className="mb-4 flex cursor-pointer items-center gap-1 text-sm text-stone-500 hover:text-stone-800" onClick={() => go('/people')}>
        <ArrowLeft size={15} /> Back to People
      </button>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex flex-wrap items-start gap-4">
              <Avatar name={p.name} size={64} />
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-semibold">{p.name}</h1>
                <div className="text-stone-600">{p.role} · {s.name}</div>
                <div className="mt-1 flex items-center gap-1 text-sm text-stone-500"><MapPin size={13} /> {p.location}</div>
              </div>
              <div className="flex gap-2">
                <button className="btn-ghost" onClick={() => dispatch({ type: 'toggleShortlist', personId: p.id })}>
                  <Star size={15} className={starred ? 'fill-brand-500 text-brand-500' : ''} /> {starred ? 'Shortlisted' : 'Shortlist'}
                </button>
                <button className="btn-primary" onClick={() => go(`/compose/${p.id}`)}>
                  <Mail size={15} /> {state.drafts[p.id] ? 'Open draft' : 'Draft email'}
                </button>
              </div>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-stone-700">{p.bio}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <a className="chip bg-stone-100 text-stone-600 hover:bg-stone-200" target="_blank" rel="noreferrer" href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${p.name} ${s.name}`)}`}>
                LinkedIn search <ExternalLink size={11} />
              </a>
              <a className="chip bg-stone-100 text-stone-600 hover:bg-stone-200" target="_blank" rel="noreferrer" href={`https://${s.domain}`}>
                {s.domain} <ExternalLink size={11} />
              </a>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="mb-4 font-semibold">Experience & background</h2>
            <Timeline icon={<Building2 size={15} />} title={p.role} sub={`${s.name} · ${s.founded}–present`} />
            {p.pastCompanies.map((c) => <Timeline key={c} icon={<Briefcase size={15} />} title={c} sub="Previously" />)}
            {p.education.map((e) => <Timeline key={e} icon={<GraduationCap size={15} />} title={e} sub="Education" />)}
            {p.pastCompanies.length + p.education.length === 0 && <div className="text-sm text-stone-500">No prior roles or schools in our dataset for this person.</div>}
          </div>

          <div className="card p-6">
            <h2 className="font-semibold">About {s.name}</h2>
            <p className="mt-2 text-sm text-stone-700">{s.oneLiner}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <Stat k="HQ" v={s.city} /><Stat k="Founded" v={String(s.founded)} /><Stat k="Stage" v={s.stage} /><Stat k="Founders" v={String(s.founders.length)} />
            </dl>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {s.sectors.map((x) => <span key={x} className="chip bg-emerald-50 text-emerald-700">{x}</span>)}
              {s.techTags.map((x) => <span key={x} className="chip bg-sky-50 text-sky-700">{x}</span>)}
            </div>
            <div className="mt-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600"><b>Why it's on the list:</b> {s.whyWorkHere}</div>
          </div>
        </div>

        <div className="space-y-6">
          {ranked && (
            <div className="card p-5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold">Why they're ranked for you</h2>
                <span className="text-lg font-semibold text-brand-600">{matchPct(ranked.score)}%</span>
              </div>
              <ul className="mt-3 space-y-2">
                {ranked.reasons.map((r, i) => (
                  <li key={i} className="flex items-start justify-between gap-2 text-sm">
                    <div><ReasonChip r={r} /><div className="mt-1 text-xs text-stone-500">{r.detail}</div></div>
                    <span className="text-xs text-stone-400">+{r.weight}</span>
                  </li>
                ))}
                {ranked.reasons.length === 0 && <li className="text-sm text-stone-500">Nothing in common yet; the email will lean on the company itself.</li>}
              </ul>
            </div>
          )}

          <div className="card p-5">
            <h2 className="font-semibold">Finding their email</h2>
            <p className="mt-1 text-xs text-stone-500">Likely addresses from common startup patterns, ranked by how often each pattern is used. Unverified until checked.</p>
            <ul className="mt-3 space-y-1.5">
              {cands.slice(0, 5).map((c) => (
                <li key={c.email} className="flex items-center justify-between rounded-md bg-stone-50 px-2.5 py-1.5 font-mono text-xs">
                  <span className="truncate">{c.email}</span>
                  <span className="text-stone-400">{Math.round(c.prior * 100)}%</span>
                </li>
              ))}
            </ul>
            <button className="btn-ghost mt-3 w-full" onClick={check} disabled={checking}>
              {checking ? <Loader2 size={15} className="animate-spin" /> : null} Check the domain's mail server (MX)
            </button>
            {mx && (
              <div className={`mt-3 rounded-lg p-3 text-xs ${mx.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
                <div className="flex items-center gap-1 font-semibold">
                  {mx.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {mx.ok ? `Accepts mail · ${mx.provider}` : mx.error ? 'Lookup failed' : 'No MX record'}
                </div>
                {mx.hosts.length > 0 && <div className="mt-1 font-mono break-all opacity-80">{mx.hosts.slice(0, 3).join(', ')}</div>}
                {mx.ok && <div className="mt-2">{providerNote(mx.provider)}</div>}
              </div>
            )}
            <p className="mt-3 text-xs text-stone-500">The SMTP mailbox check runs from a server script (<code>scripts/verify-emails.mjs</code>). Browsers can't open port 25.</p>
          </div>

          {o && (
            <div className="card p-5">
              <h2 className="font-semibold">Outreach</h2>
              <span className={`chip mt-2 ${STATUS_META[o.status].color}`}>{STATUS_META[o.status].label}</span>
              <ul className="mt-3 space-y-1 text-xs text-stone-500">
                {o.history.map((h, i) => <li key={i}>{STATUS_META[h.status].label} · {new Date(h.at).toLocaleString()}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Timeline({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div className="flex gap-3 border-l-2 border-stone-100 pb-4 pl-4 last:pb-0">
      <div className="-ml-[27px] flex h-6 w-6 items-center justify-center rounded-full bg-white text-stone-500 ring-2 ring-stone-100">{icon}</div>
      <div><div className="text-sm font-medium">{title}</div><div className="text-xs text-stone-500">{sub}</div></div>
    </div>
  )
}

function Stat({ k, v }: { k: string; v: string }) {
  return <div><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>
}
