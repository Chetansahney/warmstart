// Transparent, explainable ranking. Each point of score comes from a named reason,
// so the UI can show *why* someone is ranked and the email can only use those reasons.
import { PEOPLE } from './data'
import { canonCompany, canonSchool, isIIM, isIIT } from './normalize'
import type { Person, Profile, Ranked, Reason } from './types'

const W = {
  sameSchool: 40, // strongest warm hook: alumni reply far more often
  sameCompany: 32, // shared employer
  schoolFamily: 10, // "fellow IITian" — weak but real
  sector: 12, // per matching interest, capped
  skill: 3, // per overlapping tech tag, capped
  city: 6,
  stage: 6,
}

const lc = (s: string) => s.toLowerCase()

export function scorePerson(p: Person, me: Profile): Ranked {
  const reasons: Reason[] = []
  const mySchools = me.education.map(canonSchool)
  const myCos = me.companies.map(canonCompany)

  for (const s of p.education.map(canonSchool)) {
    if (mySchools.includes(s)) reasons.push({ kind: 'school', label: s, detail: `You both studied at ${s}`, weight: W.sameSchool })
  }
  if (!reasons.some((r) => r.kind === 'school')) {
    const fam = p.education.find((s) => (isIIT(s) && mySchools.some(isIIT)) || (isIIM(s) && mySchools.some(isIIM)))
    if (fam) reasons.push({ kind: 'network', label: isIIT(fam) ? 'IIT network' : 'IIM network', detail: `Fellow ${isIIT(fam) ? 'IIT' : 'IIM'} alum (${fam})`, weight: W.schoolFamily })
  }

  for (const c of p.pastCompanies.map(canonCompany)) {
    if (myCos.includes(c)) reasons.push({ kind: 'company', label: c, detail: `You both worked at ${c}`, weight: W.sameCompany })
  }
  if (myCos.includes(p.startup.name)) reasons.push({ kind: 'company', label: p.startup.name, detail: `You've worked at ${p.startup.name}`, weight: W.sameCompany })

  const sectors = p.startup.sectors.filter((s) => me.interests.map(lc).includes(lc(s)))
  sectors.slice(0, 2).forEach((s) => reasons.push({ kind: 'sector', label: s, detail: `${p.startup.name} is in ${s}, which you're interested in`, weight: W.sector }))

  const mySkills = me.skills.map(lc)
  const skills = p.startup.techTags.filter((t) => mySkills.includes(lc(t)) || (t === 'ml' && mySkills.includes('machine learning')))
  if (skills.length) reasons.push({ kind: 'skill', label: skills.slice(0, 3).join(', '), detail: `Your skills match their stack: ${skills.join(', ')}`, weight: Math.min(skills.length, 4) * W.skill })

  if (me.preferredCities.some((c) => p.startup.city.includes(c) || p.location.includes(c)))
    reasons.push({ kind: 'city', label: p.startup.city, detail: `Based in ${p.startup.city}, where you want to work`, weight: W.city })
  if (me.hometown && (p.location.includes(me.hometown) || p.startup.city === me.hometown))
    reasons.push({ kind: 'city', label: me.hometown, detail: `Connected to your hometown, ${me.hometown}`, weight: W.city })

  if (me.preferredStages.includes(p.startup.stage))
    reasons.push({ kind: 'stage', label: `${p.startup.stage} stage`, detail: `${p.startup.stage}-stage company, which you prefer`, weight: W.stage })

  reasons.sort((a, b) => b.weight - a.weight)
  const score = reasons.reduce((s, r) => s + r.weight, 0)
  return { person: p, score, reasons }
}

export function rankPeople(me: Profile): Ranked[] {
  return PEOPLE.map((p) => scorePerson(p, me)).sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name))
}

/** 0-100 for display; the top possible realistic score is ~110. */
export const matchPct = (score: number) => Math.min(99, Math.round((score / 90) * 100))
