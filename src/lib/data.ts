import raw from '../data/startups.json'
import type { Person, Startup } from './types'

export const STARTUPS = raw as Startup[]
export const PEOPLE: Person[] = STARTUPS.flatMap((s) => s.founders.map((f) => ({ ...f, startup: s })))
export const personById = (id: string) => PEOPLE.find((p) => p.id === id)

/** Every company name the dataset knows about — used to spot them in a CV. */
export const KNOWN_COMPANIES = [...new Set([...STARTUPS.map((s) => s.name), ...PEOPLE.flatMap((p) => p.pastCompanies)])]

export const firstName = (name: string) => name.split(' ')[0]
