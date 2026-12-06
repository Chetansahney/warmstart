// Canonicalisation so "IITB", "IIT-Bombay" and "Indian Institute of Technology, Bombay"
// all compare equal. Matching quality depends far more on this than on any model.

const SCHOOL_ALIASES: Record<string, string[]> = {
  'IIT Bombay': ['iitb', 'iit bombay', 'iit mumbai', 'indian institute of technology bombay'],
  'IIT Delhi': ['iitd', 'iit delhi', 'indian institute of technology delhi'],
  'IIT Madras': ['iitm', 'iit madras', 'iit chennai', 'indian institute of technology madras'],
  'IIT Kanpur': ['iitk', 'iit kanpur', 'indian institute of technology kanpur'],
  'IIT Kharagpur': ['iitkgp', 'iit kgp', 'iit kharagpur', 'indian institute of technology kharagpur'],
  'IIT Roorkee': ['iitr', 'iit roorkee', 'indian institute of technology roorkee'],
  'IIT Guwahati': ['iitg', 'iit guwahati', 'indian institute of technology guwahati'],
  'IIT Hyderabad': ['iith', 'iit hyderabad', 'indian institute of technology hyderabad'],
  'IIT BHU': ['iit bhu', 'iit varanasi', 'indian institute of technology varanasi', 'iit (bhu)'],
  'IIT Bhubaneswar': ['iit bhubaneswar', 'iitbbs', 'indian institute of technology bhubaneswar'],
  'IIT Indore': ['iit indore', 'indian institute of technology indore'],
  'IIT Dhanbad': ['iit dhanbad', 'iit ism', 'ism dhanbad', 'indian institute of technology (ism) dhanbad'],
  'BITS Pilani': ['bits pilani', 'birla institute of technology and science', 'bits goa', 'bits hyderabad', 'bits, pilani'],
  'BIT Mesra': ['bit mesra', 'birla institute of technology mesra', 'birla institute of technology, mesra'],
  'IIIT Allahabad': ['iiit allahabad', 'iiita', 'indian institute of information technology allahabad'],
  'NIT Calicut': ['nit calicut', 'nitc', 'national institute of technology calicut'],
  'NIT Rourkela': ['nit rourkela', 'nitr', 'national institute of technology rourkela'],
  'NIT Kurukshetra': ['nit kurukshetra', 'national institute of technology kurukshetra'],
  'MNNIT Allahabad': ['mnnit', 'motilal nehru national institute of technology'],
  'Jadavpur University': ['jadavpur'],
  'Thapar Institute': ['thapar'],
  'VJTI Mumbai': ['vjti', 'veermata jijabai'],
  'COEP Pune': ['coep', 'college of engineering pune'],
  'PEC Chandigarh': ['pec chandigarh', 'punjab engineering college'],
  'IIT Patna': ['iit patna', 'indian institute of technology patna'],
  'IIT Gandhinagar': ['iit gandhinagar', 'indian institute of technology gandhinagar'],
  'IIT Ropar': ['iit ropar', 'indian institute of technology ropar'],
  'IIT Mandi': ['iit mandi', 'indian institute of technology mandi'],
  'IIT Jodhpur': ['iit jodhpur', 'indian institute of technology jodhpur'],
  'Amity University': ['amity university'],
  'LPU': ['lovely professional university', 'lpu'],
  'IIM Lucknow': ['iiml', 'iim lucknow', 'indian institute of management lucknow'],
  'IIM Kozhikode': ['iimk', 'iim kozhikode', 'indian institute of management kozhikode'],
  'NIT Surathkal': ['nit surathkal', 'nitk', 'national institute of technology karnataka'],
  'NIT Trichy': ['nit trichy', 'nitt', 'national institute of technology tiruchirappalli'],
  'NIT Warangal': ['nit warangal', 'nitw', 'national institute of technology warangal'],
  'IIIT Hyderabad': ['iiit hyderabad', 'iiith', 'international institute of information technology hyderabad'],
  'IIIT Delhi': ['iiit delhi', 'iiitd', 'indraprastha institute of information technology'],
  'IIIT Bangalore': ['iiit bangalore', 'iiitb'],
  'DTU': ['dtu', 'delhi technological university', 'delhi college of engineering', 'dce'],
  'NSUT': ['nsut', 'nsit', 'netaji subhas'],
  'VIT': ['vit', 'vellore institute of technology'],
  'Manipal': ['manipal', 'manipal institute of technology'],
  'SRM': ['srm', 'srm institute of science and technology'],
  'IIM Ahmedabad': ['iima', 'iim ahmedabad', 'indian institute of management ahmedabad'],
  'IIM Bangalore': ['iimb', 'iim bangalore', 'indian institute of management bangalore'],
  'IIM Calcutta': ['iimc', 'iim calcutta', 'indian institute of management calcutta'],
  'ISB': ['isb', 'indian school of business'],
  'Delhi University': ['delhi university', 'university of delhi', 'srcc', "st. stephen's", 'st stephens'],
  'University of Mumbai': ['university of mumbai', 'mumbai university', 'bombay university'],
  'Osmania University': ['osmania'],
  'Wilson College': ['wilson college'],
  'AIIMS Delhi': ['aiims', 'all india institute of medical sciences'],
  'HBTU Kanpur': ['hbtu', 'hbti', 'harcourt butler'],
  'Stanford University': ['stanford'],
  'Carnegie Mellon University': ['carnegie mellon', 'cmu'],
  'Princeton University': ['princeton'],
  'Columbia University': ['columbia university', 'columbia business school'],
  'Harvard Business School': ['harvard business school', 'hbs'],
  'Wharton': ['wharton', 'university of pennsylvania', 'upenn'],
  'UC Berkeley': ['uc berkeley', 'berkeley'],
  'ETH Zurich': ['eth zurich', 'eth zürich'],
  'INSEAD': ['insead'],
  'McGill University': ['mcgill'],
  'Nanyang Technological University': ['nanyang technological', 'ntu singapore'],
}

const COMPANY_ALIASES: Record<string, string[]> = {
  Google: ['google', 'alphabet', 'deepmind'],
  Microsoft: ['microsoft', 'msft'],
  'Microsoft Research': ['microsoft research', 'msr india', 'msr'],
  Amazon: ['amazon'],
  Flipkart: ['flipkart'],
  Myntra: ['myntra'],
  Yahoo: ['yahoo'],
  Uber: ['uber'],
  Twitter: ['twitter'],
  Zoho: ['zoho'],
  Zomato: ['zomato'],
  Swiggy: ['swiggy'],
  Razorpay: ['razorpay'],
  PayU: ['payu'],
  Qualcomm: ['qualcomm'],
  Schlumberger: ['schlumberger', 'slb'],
  'Bain & Company': ['bain & company', 'bain and company', 'bain'],
  BCG: ['bcg', 'boston consulting group'],
  McKinsey: ['mckinsey'],
  ITC: ['itc limited', 'itc ltd', ' itc '],
  InMobi: ['inmobi'],
  Sony: ['sony'],
  'IBM Research': ['ibm research', 'ibm'],
  'Hindustan Unilever': ['hindustan unilever', 'hul', 'unilever'],
  'Kotak Mahindra': ['kotak'],
  'Goldman Sachs': ['goldman sachs'],
  'Housing.com': ['housing.com'],
  UIDAI: ['uidai', 'aadhaar'],
  AI4Bharat: ['ai4bharat'],
  Freshworks: ['freshworks', 'freshdesk'],
  Nutanix: ['nutanix'],
  Bosch: ['bosch'],
  Atlassian: ['atlassian'],
  BrowserStack: ['browserstack'],
  Samsung: ['samsung'],
  'Coca-Cola': ['coca-cola', 'coca cola'],
}

export const SKILLS = [
  'python', 'java', 'javascript', 'typescript', 'go', 'golang', 'rust', 'c++', 'c#', 'kotlin', 'swift', 'ruby', 'php', 'haskell', 'scala', 'sql',
  'react', 'next.js', 'node', 'node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'graphql', 'rest',
  'android', 'ios', 'flutter', 'react native', 'frontend', 'backend', 'full stack', 'full-stack',
  'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'devops', 'linux', 'postgres', 'postgresql', 'mongodb', 'redis', 'kafka',
  'machine learning', 'ml', 'deep learning', 'nlp', 'llm', 'computer vision', 'pytorch', 'tensorflow', 'data science', 'data engineering',
  'recommendation systems', 'distributed systems', 'embedded', 'iot', 'figma', 'design', 'product', 'growth', 'operations', 'open source',
]

export const SECTOR_KEYWORDS: Record<string, string[]> = {
  fintech: ['fintech', 'payments', 'banking', 'upi', 'lending', 'credit', 'finance', 'trading', 'investing'],
  ai: ['ai', 'artificial intelligence', 'llm', 'genai', 'generative', 'machine learning', 'ml', 'nlp', 'agents'],
  devtools: ['devtools', 'developer tools', 'developer platform', 'sdk', 'open source', 'open-source', 'infrastructure'],
  'b2b saas': ['saas', 'b2b', 'enterprise software'],
  consumer: ['consumer', 'b2c', 'social media', 'social network'],
  'quick commerce': ['quick commerce', 'q-commerce', 'grocery delivery', 'instant delivery'],
  'e-commerce': ['e-commerce', 'ecommerce', 'marketplace', 'retail'],
  edtech: ['edtech', 'education technology', 'e-learning', 'online learning', 'teaching'],
  health: ['healthtech', 'healthcare', 'health tech', 'fitness', 'medical', 'hospital'],
  ev: ['ev', 'electric vehicle', 'mobility', 'climate', 'energy'],
  d2c: ['d2c', 'brand', 'beauty'],
  bharat: ['bharat', 'tier-2', 'vernacular', 'indic', 'rural'],
}

const norm = (s: string) => s.toLowerCase().replace(/[,.()]/g, ' ').replace(/\s+/g, ' ').trim()

function canonical(value: string, table: Record<string, string[]>): string {
  const v = ` ${norm(value)} `
  for (const [canon, aliases] of Object.entries(table)) {
    if (norm(canon) === v.trim()) return canon
    for (const a of aliases) if (v.includes(` ${norm(a)} `)) return canon
  }
  return value.trim()
}

export const canonSchool = (s: string) => canonical(s, SCHOOL_ALIASES)
export const canonCompany = (s: string) => canonical(s, COMPANY_ALIASES)

/** Find every known school / company mentioned anywhere in free text. */
export function findAll(text: string, kind: 'school' | 'company'): string[] {
  const t = ` ${norm(text)} `
  const table = kind === 'school' ? SCHOOL_ALIASES : COMPANY_ALIASES
  const out = new Set<string>()
  for (const [canon, aliases] of Object.entries(table)) {
    for (const a of [canon, ...aliases]) {
      if (t.includes(` ${norm(a)} `)) { out.add(canon); break }
    }
  }
  // "Microsoft Research" implies Microsoft; keep both is fine. Drop bare "Bain" false positives in names is acceptable.
  return [...out]
}

export function findSkills(text: string): string[] {
  const t = ` ${text.toLowerCase().replace(/[,;:|/()•·]/g, ' ').replace(/\.(?=\s|$)/g, ' ')} `
  const out = new Set<string>()
  for (const s of SKILLS) {
    const esc = s.replace(/[.+#]/g, (c) => `\\${c}`)
    if (new RegExp(`(^|\\s)${esc}(\\s|$)`).test(t)) out.add(s === 'golang' ? 'go' : s === 'node.js' ? 'node' : s === 'postgresql' ? 'postgres' : s)
  }
  return [...out]
}

export function findSectors(text: string): string[] {
  const t = ` ${text.toLowerCase()} `
  return Object.entries(SECTOR_KEYWORDS)
    .filter(([, kws]) => kws.some((k) => new RegExp(`[^a-z]${k.replace(/[-.]/g, '\\$&')}[^a-z]`).test(t)))
    .map(([s]) => s)
}

export const isIIT = (s: string) => /^IIT /.test(s)
export const isIIM = (s: string) => /^IIM /.test(s)
