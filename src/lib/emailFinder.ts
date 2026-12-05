// Founder email finding, step 1 + 2 of the pipeline described in METHODOLOGY.md:
//   1. generate candidates from common corporate patterns
//   2. check the domain accepts mail (MX) and who hosts it — live, via DNS-over-HTTPS
// Step 3 (SMTP RCPT probe + catch-all test) needs port 25, so it lives in
// scripts/verify-emails.mjs, not the browser.

export interface Candidate {
  email: string
  pattern: string
  prior: number // rough share of startups using this pattern (see methodology)
}

const clean = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')

// Priors are rough industry rules of thumb for small/mid companies, used only for ordering.
const PATTERNS: { pattern: string; prior: number; make: (f: string, l: string) => string }[] = [
  { pattern: '{first}', prior: 0.45, make: (f) => f },
  { pattern: '{first}.{last}', prior: 0.2, make: (f, l) => `${f}.${l}` },
  { pattern: '{first}{last}', prior: 0.08, make: (f, l) => `${f}${l}` },
  { pattern: '{f}{last}', prior: 0.08, make: (f, l) => `${f[0]}${l}` },
  { pattern: '{first}{l}', prior: 0.05, make: (f, l) => `${f}${l[0]}` },
  { pattern: '{f}.{last}', prior: 0.04, make: (f, l) => `${f[0]}.${l}` },
  { pattern: '{first}_{last}', prior: 0.02, make: (f, l) => `${f}_${l}` },
]

export function candidates(fullName: string, domain: string): Candidate[] {
  const parts = fullName.split(/\s+/).map(clean).filter(Boolean)
  const f = parts[0]
  const l = parts[parts.length - 1] ?? ''
  if (!f) return []
  return PATTERNS.filter((p) => l || !p.pattern.includes('last'))
    .map((p) => ({ email: `${p.make(f, l)}@${domain}`, pattern: p.pattern, prior: p.prior }))
    .filter((c, i, arr) => arr.findIndex((x) => x.email === c.email) === i)
}

export interface MxResult {
  ok: boolean
  hosts: string[]
  provider: string
  error?: string
}

export async function lookupMx(domain: string): Promise<MxResult> {
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, {
      headers: { accept: 'application/dns-json' },
    })
    const json = (await res.json()) as { Answer?: { data: string }[] }
    const hosts = (json.Answer ?? []).map((a) => a.data.split(' ').pop()!.replace(/\.$/, '').toLowerCase())
    return { ok: hosts.length > 0, hosts, provider: providerOf(hosts) }
  } catch (e) {
    return { ok: false, hosts: [], provider: 'unknown', error: String(e) }
  }
}

export function providerOf(hosts: string[]): string {
  const h = hosts.join(' ')
  if (/google|googlemail/.test(h)) return 'Google Workspace'
  if (/outlook|microsoft/.test(h)) return 'Microsoft 365'
  if (/zoho/.test(h)) return 'Zoho Mail'
  if (/pphosted|proofpoint/.test(h)) return 'Proofpoint (gateway)'
  if (/mimecast/.test(h)) return 'Mimecast (gateway)'
  if (/amazonaws|awsapps/.test(h)) return 'Amazon WorkMail/SES'
  return hosts.length ? 'Other / self-hosted' : 'No MX'
}

/** What we can honestly say about deliverability given the provider. */
export function providerNote(provider: string): string {
  switch (provider) {
    case 'Google Workspace':
      return 'Google normally rejects unknown mailboxes at RCPT (550 5.1.1), so an SMTP check is informative, unless the domain routes unknown users to a catch-all. Probe slowly; Google rate-limits.'
    case 'Microsoft 365':
      return 'Microsoft 365 often behaves as accept-all for SMTP probes, so RCPT checks are weak signal; rely on pattern evidence.'
    case 'Zoho Mail':
      return 'Zoho usually rejects unknown recipients at RCPT, so SMTP checks are informative.'
    default:
      return 'Gateways (Proofpoint/Mimecast) often accept everything; treat as catch-all and use pattern evidence.'
  }
}
