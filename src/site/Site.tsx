import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, MapPin, Menu, MessageCircle, X } from 'lucide-react'
import { barbers, brl, hours, services, shop, weekdayNames, whatsappLink } from '../lib/data'
import { toMin } from '../lib/dates'
import { BarberPole } from './BarberPole'
import { BookingSection } from './Booking'
import './site.css'

function openStatus() {
  const now = new Date()
  const h = hours[now.getDay()]
  const m = now.getHours() * 60 + now.getMinutes()
  if (h && m >= toMin(h[0]) && m < toMin(h[1])) return { open: true, text: `Aberto agora · fecha às ${h[1].replace(':00', 'h')}` }
  for (let i = 1; i <= 7; i++) {
    const d = (now.getDay() + i) % 7
    const next = hours[d]
    if (h && i === 1 && m < toMin(h[0])) return { open: false, text: `Fechado · abre hoje às ${h[0].replace(':00', 'h')}` }
    if (next) {
      const when = i === 1 ? 'amanhã' : weekdayNames[d].toLowerCase()
      return { open: false, text: `Fechado · abre ${when} às ${next[0].replace(':00', 'h')}` }
    }
  }
  return { open: false, text: 'Fechado' }
}

const nav = [
  { href: '#precos', label: 'Preços' },
  { href: '#agendar', label: 'Agendar' },
  { href: '#casa', label: 'A casa' },
  { href: '#contato', label: 'Contato' },
]

export function Site() {
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const status = openStatus()

  useEffect(() => {
    document.title = `${shop.name} · Méier, Rio de Janeiro`
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  const today = new Date().getDay()

  return (
    <div className="site">
      <header className={`top ${scrolled ? 'top-scrolled' : ''}`}>
        <a href="#inicio" className="plate top-plate" aria-label={`${shop.name}, início`}>
          <small>Barbearia</small>
          Seu Zé
        </a>
        <nav className={`top-nav ${menu ? 'open' : ''}`} aria-label="Principal">
          {nav.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setMenu(false)}>
              {n.label}
            </a>
          ))}
          <a href="#agendar" className="btn btn-red btn-sm" onClick={() => setMenu(false)}>
            Agendar horário
          </a>
        </nav>
        <button
          type="button"
          className="menu-btn"
          aria-expanded={menu}
          aria-label={menu ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setMenu((v) => !v)}
        >
          {menu ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-inner">
            <div className="hero-text">
              <p className={`status ${status.open ? 'status-open' : ''}`}>
                <span className="dot" aria-hidden="true" />
                {status.text}
              </p>
              <h1 className="display hero-title">
                Corte na régua,
                <br />
                papo bom
                <br />e hora marcada.
              </h1>
              <p className="hero-sub">
                Desde {shop.since} no {shop.neighborhood}. Navalha afiada, toalha quente e cadeira de couro. Marque pelo
                site em menos de um minuto, sem fila e sem espera.
              </p>
              <div className="hero-actions">
                <a href="#agendar" className="btn btn-red">
                  Agendar horário
                </a>
                <a href="#precos" className="btn btn-line">
                  Ver preços
                </a>
              </div>
            </div>
            <BarberPole className="hero-pole" />
          </div>
        </section>

        <div className="tiles" aria-hidden="true" />

        <section className="section" id="precos">
          <div className="wrap">
            <h2 className="display section-title">Tabela de preços</h2>
            <ul className="prices">
              {services.map((s) => (
                <li key={s.id} className="price-row">
                  <div className="price-line">
                    <span className="price-name">{s.name}</span>
                    <span className="leader" aria-hidden="true" />
                    <span className="price-value">{brl(s.price)}</span>
                  </div>
                  <p className="price-desc">
                    {s.description} <span className="muted">· {s.minutes} min</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section section-white" id="agendar">
          <div className="wrap">
            <h2 className="display section-title">Agende seu horário</h2>
            <p className="section-sub">Escolha o serviço, o barbeiro e o horário. A confirmação chega na hora.</p>
            <BookingSection />
          </div>
        </section>

        <section className="section" id="casa">
          <div className="wrap casa">
            <div>
              <h2 className="display section-title">A casa</h2>
              <p className="casa-text">
                O Seu Zé abriu as portas em {shop.since}, numa esquina do {shop.neighborhood}, com uma cadeira e uma
                navalha. Hoje são três cadeiras, o mesmo rádio ligado e a mesma regra: cada cliente sai daqui do jeito que
                pediu, e com uma história nova para contar.
              </p>
            </div>
            <ul className="team">
              {barbers.map((b) => (
                <li key={b.id} className="barber">
                  <span className="avatar avatar-lg" style={{ background: b.color }} aria-hidden="true">
                    {b.initials}
                  </span>
                  <div>
                    <h3>{b.name}</h3>
                    <p className="muted">{b.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section contato" id="contato">
          <div className="wrap contato-grid">
            <div>
              <h2 className="display section-title">Passa aqui</h2>
              <p className="contato-line">
                <MapPin size={20} aria-hidden="true" />
                {shop.address}
              </p>
              <p className="contato-line">
                <Clock size={20} aria-hidden="true" />
                {status.text}
              </p>
              <a
                className="btn btn-red"
                href={whatsappLink('Olá, Seu Zé! Queria tirar uma dúvida.')}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} />
                Chamar no WhatsApp
              </a>
            </div>
            <table className="hours">
              <caption className="sr-only">Horário de funcionamento</caption>
              <tbody>
                {[2, 3, 4, 5, 6, 0, 1].map((d) => (
                  <tr key={d} className={d === today ? 'today' : ''}>
                    <th scope="row">
                      {weekdayNames[d]}
                      {d === today && <span className="today-tag">hoje</span>}
                    </th>
                    <td>{hours[d] ? `${hours[d]![0]} às ${hours[d]![1]}` : 'Fechado'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-inner">
          <span className="plate foot-plate">
            <small>Barbearia</small>
            Seu Zé
          </span>
          <p>
            Projeto de demonstração: a barbearia é fictícia e os agendamentos ficam salvos só neste navegador.{' '}
            Criado por{' '}
            <a href={shop.portfolio} target="_blank" rel="noreferrer">
              Gabriel Oliveira
            </a>
            .
          </p>
          <Link to="/painel" className="btn btn-line btn-sm">
            Painel do barbeiro
          </Link>
        </div>
      </footer>
    </div>
  )
}
