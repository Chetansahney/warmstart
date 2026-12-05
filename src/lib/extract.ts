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
        lines.push(line.trim())
        line = ''
      }
      line += item.str + ' '
      lastY = y
    }
    lines.push(line.trim())
    pages.push(lines.filter(Boolean).join('\n'))
  }
  return pages.join('\n')
}

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/
const CITIES = ['Bengaluru', 'Bangalore', 'Mumbai', 'Delhi', 'Gurugram', 'Gurgaon', 'Noida', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Chandigarh', 'Indore', 'Lucknow', 'Kochi']

export function extractProfile(text: string): Profile {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const email = text.match(EMAIL_RE)?.[0] ?? ''
  // Name: first short line that's mostly letters and isn't a header word.
  const name =
    lines.find((l) => /^[A-Za-z][A-Za-z .'-]{2,40}$/.test(l) && l.split(' ').length <= 4 && !/resume|curriculum|vitae|profile/i.test(l)) ?? ''

  const education = findAll(text, 'school')
  const lower = ` ${text.toLowerCase()} `
  const companies = new Set(findAll(text, 'company'))
  for (const c of KNOWN_COMPANIES) {
    if (c.length > 3 && lower.includes(` ${c.toLowerCase()}`)) companies.add(c)
  }
  const skills = findSkills(text)
  const interests = findSectors(text)
  const cityHits = CITIES.filter((c) => lower.includes(c.toLowerCase())).map((c) => (c === 'Bangalore' ? 'Bengaluru' : c === 'Gurgaon' ? 'Gurugram' : c))

  // Achievements: bullet-ish lines that contain a number or a strong verb — these are the
  // only "claims" an email is allowed to make about the sender.
  const projects = lines
    .filter((l) => l.length > 30 && l.length < 180)
    .filter((l) => /(built|shipped|launched|led|won|created|designed|developed|scaled|founded|published|reduced|increased)/i.test(l))
    .filter((l) => /\d/.test(l) || /(built|shipped|launched|founded|won)/i.test(l))
    .map((l) => l.replace(/^[•●▪\-–*\s]+/, ''))
    .slice(0, 5)

  const school = education[0]
  const headline = school ? `Student at ${school}` : ''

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
