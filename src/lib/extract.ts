// CV -> structured facts, fully in the browser. pdf.js reads the text layer;
// deterministic dictionaries pull out the facts. Nothing leaves the device.
import { KNOWN_COMPANIES } from './data'
import { findAll, findSectors, findSkills } from './normalize'
import type { Profile } from './types'

export async function pdfToText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    // Rebuild lines from y-positions so headings and bullets stay separate.
    let lastY: number | null = null
    let line = ''
    const lines: string[] = []
    for (const item of content.items as { str: string; transform: number[] }[]) {
      const y = Math.round(item.transform[5])
      if (lastY !== null && Math.abs(y - lastY) > 3) {
        lines.push(line)
        line = ''
      }
      line += item.str + ' '
      lastY = y
    }
    lines.push(line.trim())
    pages.push(lines.map(tidy).filter(Boolean).join('\n'))
  }
  return pages.join('\n')
}

/** pdf.js splits styled runs ("Rust", " , improving"); glue them back into normal prose. */
export const tidy = (l: string) =>
  l
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:%)!?])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/(\w) -(?=[a-z]{2})/g, '$1-')
    .trim()

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/
const CITIES = ['Bengaluru', 'Bangalore', 'Mumbai', 'Delhi', 'Gurugram', 'Gurgaon', 'Noida', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Chandigarh', 'Indore', 'Lucknow', 'Kochi']

// Section headings commonly used in Indian CVs. A heading line is short and matches one of these.
const SECTION_RE: [string, RegExp][] = [
  ['education', /^(education|academics?|academic (background|details|qualifications?)|qualifications?)$/i],
  ['experience', /^(work |professional |industry )?(experience|employment|internships?|work history)$/i],
  ['projects', /^(personal |academic |key |selected )?projects?$/i],
  ['skills', /^(technical |core |key )?skills( & tools| and tools)?$/i],
  ['other', /^(achievements?|awards?( & honors)?|honou?rs|certifications?|publications?|open source.*|extra.?curricular.*|positions? of responsibility|leadership|activities|profile|summary|objective|about( me)?|interests|hobbies|coursework|relevant coursework|volunteering)$/i],
]

/** Split a CV into named sections; text before the first heading is 'header'. */
export function sections(lines: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = { header: [] }
  let cur = 'header'
  for (const l of lines) {
    const bare = l.replace(/[:\s]+$/, '').trim()
    const hit = bare.length <= 40 ? SECTION_RE.find(([, re]) => re.test(bare)) : undefined
    if (hit) {
      cur = hit[0] === 'other' ? `other:${bare.toLowerCase()}` : hit[0]
      out[cur] ??= []
      continue
    }
    ;(out[cur] ??= []).push(l)
  }
  return out
}

// Phrases that contain a company name but aren't employment ("Google Summer of Code").
const NOT_EMPLOYMENT = /google summer of code|gsoc|google maps|google cloud|google colab|google analytics|google developer|amazon ml summer school|amazon web services|aws|microsoft azure|azure|microsoft office|meta llama|apple silicon/gi

const BULLET_RE = /^[•●▪◦▸►‣∙·\-–*]\s*/
const DATE_RE = /\b(19|20)\d{2}\b|present|current/i
const ROLE_RE = /intern|engineer|developer|analyst|manager|founder|associate|consultant|scientist|designer|researcher|lead|trainee|fellow|assistant/i

/** Merge wrapped bullet lines back into one line each. */
function joinWrapped(lines: string[]): string[] {
  const out: string[] = []
  for (const l of lines) {
    const prev = out.at(-1)
    const continues = prev !== undefined && BULLET_RE.test(prev) && !BULLET_RE.test(l) && !/[.!?]$/.test(prev) && !DATE_RE.test(l)
    if (continues) out[out.length - 1] = `${prev} ${l}`
    else out.push(l)
  }
  return out
}

/** "Swift Robotics | Node.js, Express … July 2026 – Oct 2026" → "Swift Robotics". */
function employerFromLine(l: string, next: string | undefined): string | null {
  if (BULLET_RE.test(l)) return null
  const head = l.split(/\s[|–—]\s|\s{2,}|,\s/)[0].replace(DATE_RE, '').trim()
  if (head.length < 2 || head.length > 40 || ROLE_RE.test(head)) return null
  const looksLikeEntry = DATE_RE.test(l) || (next !== undefined && ROLE_RE.test(next))
  return looksLikeEntry ? head : null
}

/** "Birla Institute of Technology, Mesra Ranchi, India" → canonical school, or its first clause. */
function schoolsFrom(lines: string[]): string[] {
  const out = new Set(findAll(lines.join('\n'), 'school'))
  if (out.size) return [...out]
  for (const l of lines) {
    if (/university|institute|college|school of|iit|nit|iiit|academy/i.test(l) && !/^(b\.?tech|m\.?tech|bachelor|master|b\.?e|m\.?s|ph\.?d|cgpa|gpa)/i.test(l)) {
      out.add(l.split(/,|\s[|–—]\s|\s{2,}|\(/)[0].replace(DATE_RE, '').trim())
      break
    }
  }
  return [...out].filter(Boolean)
}

export function extractProfile(text: string): Profile {
  const lines = text.split('\n').map(tidy).filter(Boolean)
  const sec = sections(lines)
  const email = text.match(EMAIL_RE)?.[0] ?? ''
  // Name: first short line that's mostly letters and isn't a header word.
  const name =
    lines.find((l) => /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(l) && l.split(' ').length <= 4 && !/resume|curriculum|vitae|profile/i.test(l)) ?? ''

  const education = sec.education?.length ? schoolsFrom(sec.education) : findAll(text, 'school')

  // Employers: only from the Experience section when the CV has one, so "Google Summer of Code"
  // or "AWS" in a skills list doesn't become a fake former employer.
  const expLines = sec.experience ?? []
  const companyText = (expLines.length ? expLines.join('\n') : text).replace(NOT_EMPLOYMENT, ' ')
  const companyLower = ` ${companyText.toLowerCase().replace(/[^a-z0-9.&+-]+/g, ' ')} `
  const companies = new Set(findAll(companyText, 'company'))
  for (const c of KNOWN_COMPANIES) {
    const k = c.toLowerCase().replace(/[^a-z0-9.&+-]+/g, ' ').trim()
    if (k.length > 3 && companyLower.includes(` ${k} `)) companies.add(c)
  }
  expLines.forEach((l, i) => {
    const e = employerFromLine(l, expLines[i + 1])
    if (e && ![...companies].some((c) => c.toLowerCase() === e.toLowerCase())) companies.add(e)
  })

  const lower = ` ${text.toLowerCase()} `
  const skills = findSkills(text)
  const interests = findSectors(text)
  const cityHits = CITIES.filter((c) => lower.includes(c.toLowerCase())).map((c) => (c === 'Bangalore' ? 'Bengaluru' : c === 'Gurgaon' ? 'Gurugram' : c))

  // Achievements: bullet-ish lines that contain a number or a strong verb. These are the
  // only "claims" an email is allowed to make about the sender, and they're used verbatim.
  const projects = Object.values(sec)
    .flatMap(joinWrapped)
    .map((l) => l.replace(BULLET_RE, '').trim())
    .filter((l) => l.length > 30 && l.length < 260)
    .filter((l) => /(built|shipped|launched|led|won|created|designed|developed|scaled|founded|published|reduced|increased|improved|optimi[sz]ed|engineered|deployed|contributed|resolved|selected|ranked|architected|automated)/i.test(l))
    .filter((l) => /\d/.test(l) || /(built|shipped|launched|founded|won|selected)/i.test(l))
    .sort((a, b) => Number(/\d/.test(b)) - Number(/\d/.test(a)))
    .slice(0, 5)

  const school = education[0]
  const degreeLine = (sec.education ?? []).find((l) => /(b\.?tech|m\.?tech|bachelor|master|m\.?sc|b\.?sc|\bb\.?e\b|mba|ph\.?d|dual degree|integrated)/i.test(l))
  const degree = degreeLine?.split(/\(|,|\s[|–—]\s|cgpa|gpa|\b(19|20)\d{2}\b/i)[0].trim()
  const headline = school ? (degree && degree.length <= 70 ? `${degree} student at ${school}` : `Student at ${school}`) : ''

  return {
    name,
    email,
    headline,
    education,
    companies: [...companies].filter((c) => !education.includes(c)),
    skills,
    interests,
    projects,
    hometown: '',
    preferredCities: [...new Set(cityHits)].slice(0, 3),
    preferredStages: [],
    lookingFor: 'an internship',
    rawText: text,
  }
}

export const DEMO_PROFILE: Profile = {
  name: 'Aarav Sharma',
  email: '',
  headline: 'Final-year B.Tech CSE student at IIT Roorkee',
  education: ['IIT Roorkee'],
  companies: ['Flipkart'],
  skills: ['python', 'typescript', 'react', 'node', 'go', 'postgres', 'llm'],
  interests: ['fintech', 'ai', 'devtools'],
  projects: [
    'Built an open-source UPI expense tracker used by 2,000+ students',
    'Interned at Flipkart on the payments reconciliation team, cutting a batch job from 40 to 6 minutes',
  ],
  hometown: 'Jaipur',
  preferredCities: ['Bengaluru'],
  preferredStages: ['Early', 'Growth'],
  lookingFor: 'a 6-month software engineering internship',
}
