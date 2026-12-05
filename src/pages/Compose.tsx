import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Check, Copy, Cpu, Loader2, Mail, RefreshCw, Send, ShieldCheck } from 'lucide-react'
import { Avatar, Empty, PageHeader, ReasonChip } from '../components/ui'
import { composeEmail, ungroundedTerms, wordCount } from '../lib/compose'
import { personById } from '../lib/data'
import { loadModel, MODEL_ID, polish, webgpuAvailable } from '../lib/llm'
import { rankPeople, scorePerson } from '../lib/match'
import { go } from '../lib/router'
import { STATUS_META, useStore } from '../lib/store'

export default function Compose({ id }: { id?: string }) {
  const { state } = useStore()
  const me = state.profile

  // Queue = shortlist first, then anything already drafted, then top 5 ranked.
  const queue = useMemo(() => {
    if (!me) return []
    const ids = [...state.shortlist, ...Object.keys(state.drafts)]
    if (ids.length === 0) ids.push(...rankPeople(me).slice(0, 5).map((r) => r.person.id))
    return [...new Set(ids)].map(personById).filter((p) => !!p)
  }, [me, state.shortlist, state.drafts])

  if (!me) return <Empty title="Add your background first"><a className="text-brand-600 underline" href="#/">Start here</a>.</Empty>
  const current = id ?? queue[0]?.id
  if (!current) return <Empty title="No one in your queue">Shortlist people on the <a className="text-brand-600 underline" href="#/people">People</a> page.</Empty>

  return (
    <div>
      <PageHeader step="Step 3" title="Review and send" subtitle="Each draft is built only from facts you and the founder share. Edit freely, then send a test to yourself." />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="card h-fit overflow-hidden">
          <div className="border-b border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-stone-500">Queue · {queue.length}</div>
          {queue.map((p) => {
            const o = state.outreach[p.id]
            return (
              <button
                key={p.id}
                className={`flex w-full cursor-pointer items-center gap-2.5 border-b border-stone-100 px-3 py-2.5 text-left last:border-0 ${p.id === current ? 'bg-brand-50' : 'hover:bg-stone-50'}`}
                onClick={() => go(`/compose/${p.id}`)}
              >
                <Avatar name={p.name} size={28} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.name}</div>
                  <div className="truncate text-xs text-stone-500">{p.startup.name}</div>
                </div>
                {o && <span className={`h-2 w-2 shrink-0 rounded-full ${o.status === 'drafted' ? 'bg-stone-300' : 'bg-blue-500'}`} title={STATUS_META[o.status].label} />}
              </button>
            )
          })}
        </div>
        <Editor key={current} personId={current} nextId={queue[queue.findIndex((p) => p.id === current) + 1]?.id} />
      </div>
    </div>
  )
}

type LlmState = { phase: 'idle' | 'loading' | 'ready' | 'running' | 'error'; text?: string; pct?: number }

function Editor({ personId, nextId }: { personId: string; nextId?: string }) {
  const { state, dispatch } = useStore()
  const me = state.profile!
  const person = personById(personId)!
  const ranked = useMemo(() => scorePerson(person, me), [person, me])
  const saved = state.drafts[personId]
  const [variant, setVariant] = useState(0)
  const [subject, setSubject] = useState(saved?.subject ?? '')
  const [body, setBody] = useState(saved?.body ?? '')
  const [facts, setFacts] = useState<string[]>(saved?.facts ?? [])
  const [llm, setLlm] = useState<LlmState>({ phase: 'idle' })
  const [copied, setCopied] = useState(false)
  const o = state.outreach[personId]

  const persist = (sub: string, b: string, f: string[], polished = false) =>
    dispatch({ type: 'saveDraft', personId, draft: { subject: sub, body: b, facts: f, updatedAt: Date.now(), polished } })

  const generate = (v: number) => {
    const d = composeEmail(ranked, me, v)
    setSubject(d.subject)
    setBody(d.body)
    setFacts(d.facts)
    persist(d.subject, d.body, d.facts)
  }

  useEffect(() => {
    if (!saved) generate(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flagged = useMemo(() => ungroundedTerms(`${subject}. ${body}`, ranked, me), [subject, body, ranked, me])

  const runPolish = async () => {
    try {
      if (llm.phase !== 'ready') {
        setLlm({ phase: 'loading', text: 'Downloading model…', pct: 0 })
        await loadModel((text, pct) => setLlm({ phase: 'loading', text, pct }))
      }
      setLlm({ phase: 'running' })
      const out = await polish(body, facts)
      if (out) {
        setBody(out)
        persist(subject, out, facts, true)
      }
      setLlm({ phase: 'ready' })
    } catch (e) {
      setLlm({ phase: 'error', text: e instanceof Error ? e.message : String(e) })
    }
  }

  // TEST MODE: the recipient is always the user's own address, never the founder.
  const to = me.email
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(`[TEST → ${person.name}] ${subject}`)}&body=${encodeURIComponent(body)}`
  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(`[TEST → ${person.name}] ${subject}`)}&body=${encodeURIComponent(body)}`

  const markSent = () => dispatch({ type: 'setStatus', personId, status: 'sent', sentTo: to, note: 'Test send to self' })

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name={person.name} />
          <div className="min-w-0 flex-1">
            <a className="font-semibold hover:underline" href={`#/person/${person.id}`}>{person.name}</a>
            <div className="text-sm text-stone-500">{person.role} · {person.startup.name}</div>
          </div>
          <div className="flex w-full flex-wrap gap-1 sm:w-auto">{ranked.reasons.slice(0, 3).map((r, i) => <ReasonChip key={i} r={r} />)}</div>
        </div>

        <div className="mt-5 space-y-3">
          <div className="grid grid-cols-[70px_1fr] items-center gap-2 text-sm">
            <span className="text-stone-500">To</span>
            <div className="flex flex-wrap items-center gap-2">
              {to ? <span className="chip bg-amber-50 text-amber-800 ring-1 ring-amber-200">{to} (you, test mode)</span> : <a href="#/" className="text-sm text-red-600 underline">Add your email in Step 1 to send a test</a>}
              <span className="text-xs text-stone-400 line-through" title="Founder's address is never used in test mode">{person.name.split(' ')[0].toLowerCase()}@{person.startup.domain}</span>
            </div>
            <span className="text-stone-500">Subject</span>
            <input className="input" value={subject} onChange={(e) => { setSubject(e.target.value); persist(e.target.value, body, facts) }} />
          </div>
          <textarea className="input h-80 font-[inherit] leading-relaxed" value={body} onChange={(e) => { setBody(e.target.value); persist(subject, e.target.value, facts) }} />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span>{wordCount(body)} words {wordCount(body) > 150 && <b className="text-amber-700">· aim for under 150</b>}</span>
            <span>Resume: attach it in your mail client before sending.</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => { const v = variant + 1; setVariant(v); generate(v) }}>
            <RefreshCw size={15} /> Regenerate
          </button>
          <button className="btn-ghost" onClick={runPolish} disabled={!webgpuAvailable() || llm.phase === 'loading' || llm.phase === 'running'} title={webgpuAvailable() ? `Runs ${MODEL_ID} in your browser` : 'Needs a WebGPU browser (Chrome/Edge)'}>
            {llm.phase === 'loading' || llm.phase === 'running' ? <Loader2 size={15} className="animate-spin" /> : <Cpu size={15} />} AI polish (local model)
          </button>
          <div className="flex-1" />
          <button className="btn-ghost" onClick={() => { navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
            {copied ? <Check size={15} /> : <Copy size={15} />} Copy
          </button>
          <a className={`btn-ghost ${!to ? 'pointer-events-none opacity-50' : ''}`} href={mailto} onClick={markSent}>
            <Mail size={15} /> Mail app
          </a>
          <a className={`btn-primary ${!to ? 'pointer-events-none opacity-50' : ''}`} href={gmailUrl} target="_blank" rel="noreferrer" onClick={markSent}>
            <Send size={15} /> Send test via Gmail
          </a>
        </div>
        {llm.phase === 'loading' && (
          <div className="mt-3 text-xs text-stone-500">
            <div className="h-1.5 rounded-full bg-stone-100"><div className="h-1.5 rounded-full bg-brand-500 transition-all" style={{ width: `${Math.round((llm.pct ?? 0) * 100)}%` }} /></div>
            <div className="mt-1 truncate">{llm.text} (first run downloads ~1 GB, then it's cached)</div>
          </div>
        )}
        {llm.phase === 'error' && <div className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">AI polish failed: {llm.text}</div>}
        {!webgpuAvailable() && <div className="mt-3 text-xs text-stone-500">AI polish needs WebGPU (desktop Chrome or Edge). The grounded draft works everywhere.</div>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center gap-2 font-semibold"><ShieldCheck size={16} className="text-emerald-600" /> Grounded on</div>
          <ul className="mt-2 space-y-1 text-sm text-stone-600">{facts.map((f) => <li key={f}>• {f}</li>)}</ul>
          {flagged.length > 0 ? (
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
              <div className="flex items-center gap-1 font-semibold"><AlertTriangle size={13} /> Check these: not found in your profile or their record</div>
              <div className="mt-1.5 flex flex-wrap gap-1">{flagged.map((t) => <span key={t} className="chip bg-white ring-1 ring-amber-200">{t}</span>)}</div>
            </div>
          ) : (
            <div className="mt-3 text-xs text-emerald-700">✓ Every name and number in this draft traces back to a known fact.</div>
          )}
        </div>
        <div className="card p-5">
          <div className="font-semibold">Status</div>
          {o ? <span className={`chip mt-2 ${STATUS_META[o.status].color}`}>{STATUS_META[o.status].label}</span> : <span className="chip mt-2 bg-stone-100">Not started</span>}
          {o?.sentTo && <div className="mt-2 text-xs text-stone-500">Test sent to {o.sentTo}</div>}
          <div className="mt-4 flex gap-2">
            {nextId && <button className="btn-ghost" onClick={() => go(`/compose/${nextId}`)}>Next person <ArrowRight size={15} /></button>}
            <button className="btn-ghost" onClick={() => go('/pipeline')}>Open pipeline</button>
          </div>
        </div>
      </div>
    </div>
  )
}
