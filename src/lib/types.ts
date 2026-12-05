export interface Founder {
  id: string
  name: string
  role: string
  education: string[]
  pastCompanies: string[]
  location: string
  bio: string
}

export interface Startup {
  id: string
  name: string
  domain: string
  city: string
  founded: number
  stage: 'Early' | 'Growth' | 'Late' | 'Listed' | string
  sectors: string[]
  techTags: string[]
  oneLiner: string
  whyWorkHere: string
  founders: Founder[]
}

/** A founder joined with their company — the unit we rank and email. */
export interface Person extends Founder {
  startup: Startup
}

export interface Profile {
  name: string
  email: string
  headline: string // e.g. "Final-year CS student at IIT Roorkee"
  education: string[]
  companies: string[]
  skills: string[]
  interests: string[] // sectors the user cares about
  projects: string[] // one-line achievements, used verbatim in emails
  hometown: string
  preferredCities: string[]
  preferredStages: string[]
  lookingFor: string // e.g. "a 6-month SDE internship"
  rawText?: string
}

export type ReasonKind = 'school' | 'company' | 'sector' | 'skill' | 'city' | 'stage' | 'network'

export interface Reason {
  kind: ReasonKind
  label: string // short chip text e.g. "IIT Roorkee"
  detail: string // sentence-ish explanation
  weight: number
}

export interface Ranked {
  person: Person
  score: number
  reasons: Reason[]
}

export type Status = 'drafted' | 'sent' | 'followed_up' | 'replied' | 'meeting' | 'closed'

export interface Draft {
  subject: string
  body: string
  facts: string[] // the facts this draft was grounded on
  updatedAt: number
  polished?: boolean
}

export interface Outreach {
  status: Status
  history: { status: Status; at: number; note?: string }[]
  notes: string
  followUpAt?: number
  sentTo?: string // the address the test send actually went to
}
