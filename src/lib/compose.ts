// Grounded email composer. Every sentence is built from a fact in either the user's
// profile or the person's record, so the draft can't invent a connection.
import { firstName } from './data'
import type { Draft, Profile, Ranked } from './types'

const pick = <T,>(arr: T[], i: number) => arr[i % arr.length]
const lowerFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s)
// Lower-case the first word only when it's a common word or a past-tense verb
// ("Final-year student…", "Designed a…"), never a name ("Masters of Science", "Google").
const GENERIC = /^(final|first|second|third|fourth|pre-final|student|undergraduate|graduate|software|recent|aspiring|backend|frontend|full-stack|data|product|computer|engineering|a|an|the|currently|incoming)\b/i
const IRREGULAR = /^(Built|Led|Won|Ran|Wrote|Made|Grew|Taught|Drove|Took|Cut|Set|Began|Sold|Brought|Found|Spent|Held|Got|Gave|Won|Built)$/
const softLower = (s: string) => {
  const w = s.split(/\s/)[0] ?? ''
  return GENERIC.test(w) || /^[A-Z][a-z]+ed$/.test(w) || IRREGULAR.test(w) ? lowerFirst(s) : s
}
const trimDot = (s: string) => s.replace(/[.\s]+$/, '')

const PRETTY: Record<string, string> = {
  go: 'Go', python: 'Python', java: 'Java', javascript: 'JavaScript', typescript: 'TypeScript', react: 'React', node: 'Node.js', ml: 'ML', llm: 'LLMs',
  postgres: 'Postgres', backend: 'backend systems', frontend: 'frontend', 'full stack': 'full-stack development', devops: 'DevOps', aws: 'AWS', gcp: 'GCP', kubernetes: 'Kubernetes', 'c++': 'C++', 'machine learning': 'machine learning', nlp: 'NLP', sql: 'SQL', kotlin: 'Kotlin', swift: 'Swift', flutter: 'Flutter', android: 'Android', ios: 'iOS', php: 'PHP', ruby: 'Ruby', rust: 'Rust', haskell: 'Haskell', graphql: 'GraphQL', pytorch: 'PyTorch', docker: 'Docker',
}
const SECTOR: Record<string, string> = { ai: 'AI', devtools: 'developer tools', 'b2b saas': 'B2B SaaS', ev: 'EVs', d2c: 'D2C brands', edtech: 'edtech', 'quick commerce': 'quick commerce', bharat: 'products for Bharat' }
const sector = (x: string) => SECTOR[x] ?? x
export const pretty = (list: string) => list.split(', ').map((x) => PRETTY[x] ?? x).join(', ')

export function composeEmail(r: Ranked, me: Profile, variant = 0): Draft {
  const p = r.person
  const s = p.startup
  const first = firstName(p.name)
  const top = r.reasons[0]
  const facts: string[] = []
  const myName = me.name || 'there'

  // 1. Hook — the single strongest shared fact.
  let hook: string
  switch (top?.kind) {
    case 'school':
      hook = pick(
        [
          `Fellow ${top.label} person here: I saw that you studied at ${top.label} before building ${s.name}, so I wanted to reach out directly.`,
          `I'm from ${top.label} too, and seeing a ${top.label} alum build ${s.name} is a big part of why I'm writing.`,
        ],
        variant,
      )
      facts.push(`Shared school: ${top.label}`)
      break
    case 'company':
      if (top.label === s.name) {
        hook = pick(
          [`I've already worked at ${s.name}, and it's the team I most want to come back to.`, `My time at ${s.name} is a big part of why I'm writing: I'd love to come back and contribute more.`],
          variant,
        )
        facts.push(`You worked at ${s.name}`)
        break
      }
      hook = pick(
        [
          `I noticed you were at ${top.label} before ${s.name}. I spent time there too, so I've seen a bit of that playbook up close.`,
          `We have ${top.label} in common: I worked there as well, and I've been curious how that experience shaped ${s.name}.`,
        ],
        variant,
      )
      facts.push(`Shared company: ${top.label}`)
      break
    case 'network':
      hook = pick(
        [`As a fellow ${top.label.replace(' network', '')} student, I've been following how you built ${s.name}.`, `Writing as someone from the ${top.label}: ${s.name} is one of the companies I most admire.`],
        variant,
      )
      facts.push(top.detail)
      break
    case 'sector':
      hook = pick(
        [
          `I've been spending a lot of time on ${sector(top.label)}, and ${s.name} keeps coming up as the team doing it best.`,
          `${sector(top.label)[0].toUpperCase() + sector(top.label).slice(1)} is the space I want to build in, and ${s.name} is high on my list.`,
        ],
        variant,
      )
      facts.push(`Shared interest: ${top.label}`)
      break
    default:
      hook = `I've been following ${s.name}: ${lowerFirst(trimDot(s.oneLiner))}.`
      facts.push(`Company: ${s.oneLiner}`)
  }

  // 2. Who I am — headline + one real achievement, verbatim from the CV.
  const intro = me.headline ? `I'm ${myName}, ${/^(a|an|the)\s/i.test(me.headline) ? '' : 'a '}${softLower(trimDot(me.headline))}.` : `I'm ${myName}.`
  const proof = me.projects[variant % Math.max(me.projects.length, 1)]
  const proofLine = proof ? ` Most recently: ${softLower(trimDot(proof))}.` : ''
  if (proof) facts.push(`Your work: ${proof}`)

  // 3. Why them — dataset fact about the company + skill overlap.
  const skillR = r.reasons.find((x) => x.kind === 'skill')
  const why = skillR
    ? `I work mostly with ${pretty(skillR.label)}, which lines up with what your team builds, and ${s.name}'s focus (${lowerFirst(trimDot(s.oneLiner))}) is exactly the kind of problem I want to work on.`
    : `What draws me to ${s.name} is the work itself: ${lowerFirst(trimDot(s.oneLiner))}.`
  if (skillR) facts.push(`Skill overlap: ${skillR.label}`)

  // 4. A small, specific ask.
  const ask = pick(
    [
      `I'm looking for ${me.lookingFor}. Would you be open to a 15-minute call, or pointing me to the right person on your team? My resume is attached.`,
      `I'm exploring ${me.lookingFor} and would love to contribute at ${s.name}. If it makes sense, could we find 15 minutes to chat? I've attached my resume.`,
    ],
    variant,
  )

  const sign = `Thanks,\n${myName}${me.email ? `\n${me.email}` : ''}`
  const body = `Hi ${first},\n\n${hook}\n\n${intro}${proofLine}\n\n${why}\n\n${ask}\n\n${sign}`

  const subjects =
    top?.kind === 'school'
      ? [`${top.label} student → ${s.name}`, `Fellow ${top.label} alum, quick question about ${s.name}`]
      : top?.kind === 'company' && top.label === s.name
        ? [`From my time at ${s.name}: hoping to come back`, `Coming back to ${s.name}?`]
        : top?.kind === 'company'
        ? [`Ex-${top.label} → interested in ${s.name}`, `From one ${top.label} alum to another`]
        : [`${myName.split(' ')[0]} → ${s.name}: ${me.lookingFor}`, `Quick question about ${s.name}`]

  return { subject: pick(subjects, variant), body, facts, updatedAt: Date.now() }
}

/**
 * Truth check: flag proper nouns in the draft that appear in neither the user's
 * profile nor the person's record. Catches LLM (or human) inventions.
 */
export function ungroundedTerms(text: string, r: Ranked, me: Profile): string[] {
  const corpus = [
    me.name, me.email, me.headline, me.lookingFor, me.hometown, ...me.education, ...me.companies, ...me.skills, ...me.interests, ...me.projects, ...me.preferredCities,
    r.person.name, r.person.role, r.person.bio, r.person.location, ...r.person.education, ...r.person.pastCompanies,
    r.person.startup.name, r.person.startup.oneLiner, r.person.startup.whyWorkHere, r.person.startup.city, ...r.person.startup.sectors, ...r.person.startup.techTags,
  ]
    .join(' ')
    .toLowerCase()
  const COMMON = new Set(['hi', 'hello', 'dear', 'thanks', 'thank', 'best', 'regards', 'i', "i'm", 'i’m', 'my', 'we', 'would', 'could', 'if', 'as', 'what', 'the', 'most', 'writing', 'fellow', 'quick', 'from', 'ex', 'resume', 'cheers', 'looking', 'happy', 'also', 'and', 'it', 'your', 'you', 'that', 'this', 'recently', 'currently', 'warm'])
  const TEMPLATE_NUMBERS = new Set(['15']) // "15-minute call" comes from our own template
  const out = new Set<string>()
  // Sentence-initial words are capitalised anyway, so only check mid-sentence caps and anything with digits.
  // A word may contain inner dots (Node.js, Housing.com) but a full stop ends it.
  const WORD = String.raw`[A-Z][\w&'-]*(?:\.(?=\w)[\w&'-]+)*`
  const re = new RegExp(String.raw`(?<=[a-z,;:] )(${WORD}(?: ${WORD})*)|\b(\d[\d,]*(?:\.\d+)?\+?%?)`, 'g')
  for (const m of text.matchAll(re)) {
    // "Lenskart's" → "Lenskart"; contractions ("I've") are never claims.
    const term = (m[1] ?? m[2]).replace(/[.,]+$/, '').replace(/['’]s$/, '')
    if (!term || COMMON.has(term.toLowerCase()) || TEMPLATE_NUMBERS.has(term) || /^I['’](ve|d|ll|m)$/.test(term)) continue
    const found = (t: string) => {
      const esc = t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return new RegExp(`(^|[^\\w])${esc}([^\\w]|$)`).test(corpus)
    }
    // Accept a plural of a grounded term ("LLMs" when the record says "llm").
    if (!found(term) && !(term.endsWith('s') && found(term.slice(0, -1)))) out.add(term)
  }
  return [...out]
}

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length
