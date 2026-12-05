import { Database, Mail, Send, UserRound, Users, KanbanSquare } from 'lucide-react'
import { useStore } from './lib/store'
import { useRoute } from './lib/router'
import Background from './pages/Background'
import People from './pages/People'
import PersonView from './pages/PersonView'
import Compose from './pages/Compose'
import Pipeline from './pages/Pipeline'
import DatabasePage from './pages/DatabasePage'

const NAV = [
  { path: '/', match: '', label: 'Your background', icon: UserRound, step: 1 },
  { path: '/people', match: 'people', label: 'People', icon: Users, step: 2 },
  { path: '/compose', match: 'compose', label: 'Review & send', icon: Send, step: 3 },
  { path: '/pipeline', match: 'pipeline', label: 'Pipeline', icon: KanbanSquare, step: 4 },
  { path: '/database', match: 'database', label: 'Startup database', icon: Database },
]

export default function App() {
  const route = useRoute()
  const { state } = useStore()
  const section = route[0] ?? ''
  const active = section === 'person' ? 'people' : section

  let page
  if (section === 'people') page = <People />
  else if (section === 'person' && route[1]) page = <PersonView id={route[1]} />
  else if (section === 'compose') page = <Compose id={route[1]} />
  else if (section === 'pipeline') page = <Pipeline />
  else if (section === 'database') page = <DatabasePage />
  else page = <Background />

  const sentCount = Object.values(state.outreach).filter((o) => o.status !== 'drafted').length

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-stone-200 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center gap-2 px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Mail size={17} />
          </div>
          <div>
            <div className="font-semibold leading-tight">Warmstart</div>
            <div className="text-[11px] text-stone-500">cold emails that start warm</div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {NAV.map((n) => {
            const on = active === n.match
            const Icon = n.icon
            return (
              <a
                key={n.path}
                href={`#${n.path}`}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${on ? 'bg-brand-50 font-medium text-brand-700' : 'text-stone-600 hover:bg-stone-100'}`}
              >
                <Icon size={16} />
                <span className="whitespace-nowrap">{n.label}</span>
                {n.match === 'pipeline' && sentCount > 0 && <span className="ml-auto rounded-full bg-brand-600 px-1.5 text-[10px] font-semibold text-white">{sentCount}</span>}
              </a>
            )
          })}
        </nav>
        <div className="mx-3 mt-6 hidden rounded-lg bg-amber-50 p-3 text-xs text-amber-900 md:block">
          <b>Test mode is on.</b> Every email goes to your own address, never to a founder.
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{page}</main>
    </div>
  )
}
