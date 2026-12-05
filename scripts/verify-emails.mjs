#!/usr/bin/env node
// Founder email finder + verifier. Zero dependencies, zero cost.
//
//   node scripts/verify-emails.mjs                 # MX + provider for every founder, writes data/
//   node scripts/verify-emails.mjs --smtp          # also SMTP RCPT probe (needs outbound port 25)
//   node scripts/verify-emails.mjs --smtp --limit 5 --from probe@yourdomain.com
//
// SMTP probing never sends an email: it opens a session, asks RCPT TO, and QUITs before DATA.
// Most residential ISPs and cloud hosts block port 25; run it from a small VPS that allows it.
// Respect rate limits: one connection per domain, a few seconds apart.

import { promises as dns } from 'node:dns'
import net from 'node:net'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'

const args = process.argv.slice(2)
const flag = (n) => args.includes(`--${n}`)
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const SMTP = flag('smtp')
const LIMIT = Number(opt('limit', Infinity))
const FROM = opt('from', 'probe@example.com')

const startups = JSON.parse(await readFile(new URL('../src/data/startups.json', import.meta.url), 'utf8'))

const clean = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')
const PATTERNS = [
  ['{first}', (f) => f],
  ['{first}.{last}', (f, l) => `${f}.${l}`],
  ['{first}{last}', (f, l) => `${f}${l}`],
  ['{f}{last}', (f, l) => `${f[0]}${l}`],
  ['{first}{l}', (f, l) => `${f}${l[0]}`],
  ['{f}.{last}', (f, l) => `${f[0]}.${l}`],
]
function candidates(name, domain) {
  const parts = name.split(/\s+/).map(clean).filter(Boolean)
  const f = parts[0], l = parts.at(-1)
  return [...new Set(PATTERNS.map(([, mk]) => `${mk(f, l)}@${domain}`))]
}

function provider(hosts) {
  const h = hosts.join(' ')
  if (/google/.test(h)) return 'Google Workspace'
  if (/outlook|microsoft/.test(h)) return 'Microsoft 365'
  if (/zoho/.test(h)) return 'Zoho Mail'
  if (/pphosted/.test(h)) return 'Proofpoint'
  if (/mimecast/.test(h)) return 'Mimecast'
  return hosts.length ? 'Other' : 'No MX'
}

async function mx(domain) {
  try {
    const recs = await dns.resolveMx(domain)
    return recs.sort((a, b) => a.priority - b.priority).map((r) => r.exchange.toLowerCase())
  } catch {
    return []
  }
}

/** One SMTP session: RCPT each address, return code per address. Never sends DATA. */
function smtpProbe(host, addresses, timeoutMs = 12000) {
  return new Promise((resolve) => {
    const results = {}
    const queue = [`EHLO warmstart.local`, `MAIL FROM:<${FROM}>`, ...addresses.map((a) => `RCPT TO:<${a}>`), 'QUIT']
    let step = -1
    let buf = ''
    const sock = net.createConnection(25, host)
    const done = (err) => { sock.destroy(); resolve({ results, err }) }
    sock.setTimeout(timeoutMs, () => done('timeout (port 25 likely blocked)'))
    sock.on('error', (e) => done(e.code || String(e)))
    sock.on('data', (d) => {
      buf += d.toString()
      // wait for a complete (final) reply line: "250 ..." not "250-..."
      const lines = buf.split('\r\n').filter(Boolean)
      const last = lines.at(-1)
      if (!last || /^\d{3}-/.test(last)) return
      buf = ''
      const code = Number(last.slice(0, 3))
      if (step >= 2 && step < 2 + addresses.length) results[addresses[step - 2]] = code
      step++
      if (step < queue.length) sock.write(queue[step] + '\r\n')
      else done()
    })
  })
}

const rows = []
const domainCache = new Map()
let n = 0
for (const s of startups) {
  if (!domainCache.has(s.domain)) {
    const hosts = await mx(s.domain)
    let catchAll = null, smtpErr = null, codes = {}
    if (SMTP && hosts.length) {
      const all = s.founders.flatMap((f) => candidates(f.name, s.domain))
      const random = `zz-${randomBytes(5).toString('hex')}@${s.domain}`
      const r = await smtpProbe(hosts[0], [random, ...all])
      smtpErr = r.err ?? null
      codes = r.results
      if (r.results[random] !== undefined) catchAll = r.results[random] === 250
      await new Promise((r) => setTimeout(r, 3000)) // be polite
    }
    domainCache.set(s.domain, { hosts, provider: provider(hosts), catchAll, smtpErr, codes })
  }
  const d = domainCache.get(s.domain)
  for (const f of s.founders) {
    if (n++ >= LIMIT) break
    const cands = candidates(f.name, s.domain)
    let best = cands[0], status = d.hosts.length ? 'pattern-only' : 'no-mx'
    if (SMTP && !d.smtpErr) {
      const accepted = cands.filter((c) => d.codes[c] === 250)
      if (d.catchAll) status = 'catch-all (use pattern evidence)'
      else if (accepted.length) { best = accepted[0]; status = 'verified (RCPT 250)' }
      else status = 'rejected all patterns'
    } else if (SMTP && d.smtpErr) status = `smtp-unavailable: ${d.smtpErr}`
    rows.push({ company: s.name, founder: f.name, domain: s.domain, provider: d.provider, mx: d.hosts[0] ?? '', best_guess: best, status, candidates: cands.join(' ') })
  }
  process.stdout.write(`\r${n} founders processed`)
}

await mkdir(new URL('../data/', import.meta.url), { recursive: true })
const header = Object.keys(rows[0])
const csv = [header.join(','), ...rows.map((r) => header.map((h) => `"${String(r[h]).replace(/"/g, '""')}"`).join(','))].join('\n')
await writeFile(new URL('../data/email-verification.csv', import.meta.url), csv)

const tally = rows.reduce((a, r) => ((a[r.provider] = (a[r.provider] ?? 0) + 1), a), {})
const status = rows.reduce((a, r) => ((a[r.status] = (a[r.status] ?? 0) + 1), a), {})
console.log(`\n\nWrote data/email-verification.csv (${rows.length} founders, ${domainCache.size} domains)`)
console.log('By mail provider:', tally)
console.log('By status:', status)
