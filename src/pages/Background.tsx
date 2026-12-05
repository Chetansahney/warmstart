import { useRef, useState, type ReactNode } from 'react'
import { ArrowRight, FileText, Loader2, Sparkles, Upload } from 'lucide-react'
import { PageHeader, TagInput } from '../components/ui'
import { DEMO_PROFILE, extractProfile, pdfToText } from '../lib/extract'
import { go } from '../lib/router'
import { useStore } from '../lib/store'
import type { Profile } from '../lib/types'

const BLANK: Profile = {
  name: '', email: '', headline: '', education: [], companies: [], skills: [], interests: [], projects: [],
  hometown: '', preferredCities: [], preferredStages: [], lookingFor: 'an internship',
}
const STAGES = ['Early', 'Growth', 'Late', 'Listed']
const SECTOR_SUGGESTIONS = ['fintech', 'ai', 'devtools', 'b2b saas', 'consumer', 'quick commerce', 'e-commerce', 'edtech', 'health', 'ev', 'd2c', 'bharat']

export default function Background() {
  const { state, dispatch } = useStore()
  const [p, setP] = useState<Profile>(state.profile ?? BLANK)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [fileName, setFileName] = useState('')
  const [pasted, setPasted] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))

  const ingest = (text: string) => {
    const ex = extractProfile(text)
    // Merge: keep anything the user already typed, add what the CV gave us.
    setP((cur) => ({
      ...ex,
      name: ex.name || cur.name,
      email: ex.email || cur.email,
      headline: cur.headline || ex.headline,
      lookingFor: cur.lookingFor || ex.lookingFor,
      hometown: cur.hometown,
      preferredStages: cur.preferredStages,
      interests: [...new Set([...cur.interests, ...ex.interests])],
    }))
  }

  const onFile = async (f?: File) => {
    if (!f) return
    setErr('')
    setBusy(true)
    setFileName(f.name)
    try {
      const text = f.type === 'application/pdf' || f.name.endsWith('.pdf') ? await pdfToText(f) : await f.text()
      if (text.trim().length < 50) throw new Error('No text layer found (scanned PDF?). Paste the text instead.')
      ingest(text)
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    dispatch({ type: 'setProfile', profile: p })
    go('/people')
  }
  const ready = p.name && (p.education.length || p.companies.length || p.interests.length)

  return (
    <div>
      <PageHeader
        step="Step 1"
        title="Add your background"
        subtitle="Upload your CV and answer a few questions. Parsing happens in your browser; your CV never leaves this device."
        right={
          <button className="btn-ghost" onClick={() => setP({ ...DEMO_PROFILE, email: p.email })}>
            <Sparkles size={15} /> Load demo profile
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div
            className="card flex cursor-pointer flex-col items-center gap-2 border-2 border-dashed px-6 py-10 text-center hover:border-brand-500"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              onFile(e.dataTransfer.files[0])
            }}
          >
            {busy ? <Loader2 className="animate-spin text-brand-600" /> : <Upload className="text-brand-600" />}
            <div className="font-medium">{fileName || 'Drop your CV (PDF) here, or click to upload'}</div>
            <div className="text-xs text-stone-500">PDF or .txt · text-based PDFs work best</div>
            <input ref={fileRef} type="file" accept=".pdf,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          {err && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</div>}

          <details className="card p-4">
            <summary className="cursor-pointer text-sm font-medium text-stone-600">Or paste your CV / LinkedIn "About" text</summary>
            <textarea className="input mt-3 h-32" value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Paste text here…" />
            <button className="btn-ghost mt-2" disabled={!pasted.trim()} onClick={() => ingest(pasted)}>
              <FileText size={15} /> Extract facts
            </button>
          </details>

          <div className="card space-y-4 p-5">
            <div className="text-sm font-semibold">A few questions</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Your name</label>
                <input className="input" value={p.name} onChange={(e) => set('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Your email (test sends go here)</label>
                <input className="input" type="email" value={p.email} onChange={(e) => set('email', e.target.value)} placeholder="you@gmail.com" />
              </div>
            </div>
            <div>
              <label className="label">One-line headline</label>
              <input className="input" value={p.headline} onChange={(e) => set('headline', e.target.value)} placeholder="Final-year CS student at IIT Roorkee" />
            </div>
            <div>
              <label className="label">What are you looking for?</label>
              <input className="input" value={p.lookingFor} onChange={(e) => set('lookingFor', e.target.value)} placeholder="a 6-month SDE internship" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Hometown</label>
                <input className="input" value={p.hometown} onChange={(e) => set('hometown', e.target.value)} placeholder="Jaipur" />
              </div>
              <div>
                <label className="label">Cities you'd work in</label>
                <TagInput value={p.preferredCities} onChange={(v) => set('preferredCities', v)} placeholder="Bengaluru, Mumbai…" />
              </div>
            </div>
            <div>
              <label className="label">Sectors you care about</label>
              <TagInput value={p.interests} onChange={(v) => set('interests', v)} placeholder="fintech, ai…" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SECTOR_SUGGESTIONS.filter((s) => !p.interests.includes(s)).map((s) => (
                  <button key={s} className="chip cursor-pointer bg-stone-100 text-stone-600 hover:bg-brand-50 hover:text-brand-700" onClick={() => set('interests', [...p.interests, s])}>
                    + {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Company stage you prefer</label>
              <div className="flex flex-wrap gap-2">
                {STAGES.map((s) => {
                  const on = p.preferredStages.includes(s)
                  return (
                    <button
                      key={s}
                      className={`chip cursor-pointer px-3 py-1 ${on ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-600'}`}
                      onClick={() => set('preferredStages', on ? p.preferredStages.filter((x) => x !== s) : [...p.preferredStages, s])}
                    >
                      {s}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="card h-fit space-y-4 p-5 lg:sticky lg:top-8">
          <div>
            <div className="text-sm font-semibold">What Warmstart read</div>
            <div className="text-xs text-stone-500">Edit anything. Only these facts are used to rank people and write emails.</div>
          </div>
          <Field label="Education"><TagInput value={p.education} onChange={(v) => set('education', v)} placeholder="IIT Roorkee" /></Field>
          <Field label="Companies"><TagInput value={p.companies} onChange={(v) => set('companies', v)} placeholder="Flipkart" /></Field>
          <Field label="Skills"><TagInput value={p.skills} onChange={(v) => set('skills', v)} placeholder="python, react…" /></Field>
          <Field label="Things you've done (used verbatim in emails)">
            <textarea
              className="input h-28"
              value={p.projects.join('\n')}
              onChange={(e) => set('projects', e.target.value.split('\n'))}
              onBlur={() => set('projects', p.projects.map((x) => x.trim()).filter(Boolean))}
              placeholder="One achievement per line"
            />
          </Field>
          <button className="btn-primary w-full" disabled={!ready} onClick={save}>
            Find the right people <ArrowRight size={15} />
          </button>
          {!ready && <div className="text-center text-xs text-stone-500">Add your name and at least one school, company or interest.</div>}
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}
