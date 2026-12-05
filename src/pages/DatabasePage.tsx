import { useState } from 'react'
import { CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { PEOPLE, STARTUPS } from '../lib/data'
import { lookupMx, type MxResult } from '../lib/emailFinder'

const STEPS = [
  ['1. Name + domain', 'Founder names and company domains come from our hand-built database (company site, LinkedIn, press).'],
  ['2. Pattern candidates', 'Generate first@, first.last@, flast@ and similar, ordered by how common each pattern is at startups.'],
  ['3. MX check', 'A DNS lookup confirms the domain accepts mail and shows the provider (Google, Microsoft, Zoho). Free and runs live below.'],
  ['4. SMTP + catch-all', 'A server script asks the mail server whether each mailbox exists (RCPT TO, no email sent) and tests a random address to detect catch-all domains.'],
  ['5. Evidence', 'Cross-check against addresses published on the web (company site, GitHub commits, press releases) to learn the domain pattern.'],
  ['6. Confidence', 'verified, likely (catch-all + pattern evidence), or unknown. Only verified/likely are sendable.'],
]

export default function DatabasePage() {
  const [mx, setMx] = useState<Record<string, MxResult | 'loading'>>({})
  const [running, setRunning] = useState(false)

  const checkAll = async () => {
    setRunning(true)
    for (const s of STARTUPS) {
      setMx((m) => ({ ...m, [s.domain]: 'loading' }))
      const r = await lookupMx(s.domain)
      setMx((m) => ({ ...m, [s.domain]: r }))
    }
    setRunning(false)
  }
  const done = Object.values(mx).filter((v) => v !== 'loading') as MxResult[]
  const byProvider = done.reduce<Record<string, number>>((acc, r) => ((acc[r.provider] = (acc[r.provider] ?? 0) + 1), acc), {})

  return (
    <div>
      <PageHeader
        title="Startup database"
        subtitle={`${STARTUPS.length} Indian startups and ${PEOPLE.length} founders, hand-picked as places I'd want to work: strong engineering culture, real ownership for early hires, and products used at scale.`}
        right={
          <button className="btn-primary" onClick={checkAll} disabled={running}>
            {running && <Loader2 size={15} className="animate-spin" />} Check all mail servers live
          </button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map(([t, d]) => (
          <div key={t} className="card p-4">
            <div className="text-sm font-semibold">{t}</div>
            <div className="mt-1 text-xs text-stone-500">{d}</div>
          </div>
        ))}
      </div>

      {done.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2 text-xs">
          {Object.entries(byProvider).map(([k, v]) => <span key={k} className="chip bg-white ring-1 ring-stone-200">{k}: <b>{v}</b></span>)}
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
            <tr><th className="px-4 py-2.5">Startup</th><th>Founders</th><th>Sectors</th><th>Stage</th><th className="pr-4">Mail server</th></tr>
          </thead>
          <tbody>
            {STARTUPS.map((s) => {
              const r = mx[s.domain]
              return (
                <tr key={s.id} className="border-t border-stone-100 align-top">
                  <td className="px-4 py-3"><div className="font-medium">{s.name}</div><div className="text-xs text-stone-500">{s.domain} · {s.city} · {s.founded}</div></td>
                  <td className="py-3">{s.founders.map((f) => <a key={f.id} href={`#/person/${f.id}`} className="block hover:underline">{f.name}</a>)}</td>
                  <td className="py-3"><div className="flex max-w-56 flex-wrap gap-1">{s.sectors.map((x) => <span key={x} className="chip bg-stone-100 text-stone-600">{x}</span>)}</div></td>
                  <td className="py-3">{s.stage}</td>
                  <td className="py-3 pr-4 text-xs">
                    {r === 'loading' ? <Loader2 size={14} className="animate-spin" /> : r ? (
                      <span className={`flex items-center gap-1 ${r.ok ? 'text-emerald-700' : 'text-red-600'}`}>{r.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{r.provider}</span>
                    ) : <span className="text-stone-400">not checked</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-stone-500">Founder facts come from public sources and are kept conservative: blank fields mean we couldn't confirm them, not that they don't exist.</p>
    </div>
  )
}
