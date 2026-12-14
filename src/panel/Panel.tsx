import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ChartColumn, ExternalLink, LogOut, RotateCcw, Users } from 'lucide-react'
import { resetDemo } from '../lib/store'
import { Agenda } from './Agenda'
import { Resumo } from './Resumo'
import { Clientes } from './Clientes'
import './panel.css'

const AUTH_KEY = 'seuze:auth'
const DEMO = { user: 'seuze', pass: 'navalha87' }

type Tab = 'agenda' | 'resumo' | 'clientes'
const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'resumo', label: 'Resumo', icon: ChartColumn },
  { id: 'clientes', label: 'Clientes', icon: Users },
]

export function Panel() {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(AUTH_KEY) === '1')
  const [tab, setTab] = useState<Tab>('agenda')

  if (!authed) {
    return (
      <Login
        onLogin={() => {
          sessionStorage.setItem(AUTH_KEY, '1')
          setAuthed(true)
        }}
      />
    )
  }

  const logout = () => {
    sessionStorage.removeItem(AUTH_KEY)
    setAuthed(false)
  }
  const restore = () => {
    if (confirm('Restaurar os agendamentos de exemplo? Tudo o que você criou nesta demo será apagado.')) resetDemo()
  }

  return (
    <div className="pn">
      <aside className="pn-side">
        <Link to="/" className="plate pn-plate" aria-label="Ver o site da barbearia">
          <small>Barbearia</small>
          Seu Zé
        </Link>
        <nav className="pn-tabs" aria-label="Seções do painel">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className="pn-tab"
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
            >
              <t.icon size={20} aria-hidden />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="pn-side-foot">
          <Link to="/" className="pn-link">
            <ExternalLink size={16} aria-hidden /> Ver o site
          </Link>
          <button type="button" className="pn-link" onClick={restore}>
            <RotateCcw size={16} aria-hidden /> Restaurar demo
          </button>
          <button type="button" className="pn-link" onClick={logout}>
            <LogOut size={16} aria-hidden /> Sair
          </button>
        </div>
      </aside>
      <main className="pn-main">
        {tab === 'agenda' && <Agenda />}
        {tab === 'resumo' && <Resumo />}
        {tab === 'clientes' && <Clientes />}
      </main>
    </div>
  )
}

function Login({ onLogin }: { onLogin: () => void }) {
  const [user, setUser] = useState(DEMO.user)
  const [pass, setPass] = useState(DEMO.pass)
  const [error, setError] = useState('')

  return (
    <div className="login">
      <form
        className="login-card"
        onSubmit={(e) => {
          e.preventDefault()
          if (user.trim().toLowerCase() === DEMO.user && pass === DEMO.pass) onLogin()
          else setError('Usuário ou senha não conferem. Na demo, use os dados já preenchidos.')
        }}
      >
        <span className="plate login-plate">
          <small>Barbearia</small>
          Seu Zé
        </span>
        <h1 className="display">Painel do barbeiro</h1>
        <p className="muted">
          Demonstração: os dados de acesso já estão preenchidos e os agendamentos ficam salvos só neste navegador.
        </p>
        <div className="field">
          <label htmlFor="u">Usuário</label>
          <input id="u" className="input" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" />
        </div>
        <div className="field">
          <label htmlFor="p">Senha</label>
          <input
            id="p"
            className="input"
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            autoComplete="current-password"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'login-err' : undefined}
          />
        </div>
        {error && (
          <p id="login-err" className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-blue" type="submit">
          Entrar
        </button>
        <Link to="/" className="pn-back">
          ← Voltar para o site
        </Link>
      </form>
    </div>
  )
}
