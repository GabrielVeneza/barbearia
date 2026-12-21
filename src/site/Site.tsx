import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, Menu, MessageCircle, X } from 'lucide-react'
import { barbers, brl, gallery, hours, services, shop, weekdayNames, whatsappLink } from '../lib/data'
import { addDays, toKey, toMin } from '../lib/dates'
import { freeSlots, useBookings } from '../lib/store'
import { BarberPole } from './BarberPole'
import { BookingSection } from './Booking'
import { Photo } from './Photo'
import './site.css'

const h = (t: string) => t.replace(':00', 'h')

function openStatus() {
  const now = new Date()
  const today = hours[now.getDay()]
  const m = now.getHours() * 60 + now.getMinutes()
  if (today && m >= toMin(today[0]) && m < toMin(today[1])) return { open: true, text: `Aberto agora · fecha às ${h(today[1])}` }
  if (today && m < toMin(today[0])) return { open: false, text: `Fechado · abre hoje às ${h(today[0])}` }
  for (let i = 1; i <= 7; i++) {
    const d = (now.getDay() + i) % 7
    const next = hours[d]
    if (next) {
      const when = i === 1 ? 'amanhã' : weekdayNames[d].toLowerCase()
      return { open: false, text: `Fechado · abre ${when} às ${h(next[0])}` }
    }
  }
  return { open: false, text: 'Fechado' }
}

/** Primeiro horário livre para um corte, com qualquer barbeiro. */
function nextFreeSlot() {
  const t = new Date()
  for (let i = 0; i < 14; i++) {
    const key = toKey(addDays(t, i))
    const [first] = freeSlots(key, 'any', 'corte')
    if (first) return { when: i === 0 ? 'hoje' : i === 1 ? 'amanhã' : weekdayNames[addDays(t, i).getDay()].toLowerCase(), time: h(first) }
  }
  return null
}

/** Revela elementos [data-reveal] quando entram na tela. Sem JS, tudo já aparece. */
function useReveal() {
  useEffect(() => {
    const root = document.documentElement
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    root.classList.add('reveal-on')
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      root.classList.remove('reveal-on')
    }
  }, [])
}

const nav = [
  { href: '#precos', label: 'Preços' },
  { href: '#agendar', label: 'Agendar' },
  { href: '#casa', label: 'A casa' },
  { href: '#contato', label: 'Contato' },
]

export function Site() {
  useBookings()
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [, tick] = useState(0)
  const status = openStatus()
  const next = nextFreeSlot()
  useReveal()

  useEffect(() => {
    document.title = `${shop.name} · Méier, Rio de Janeiro`
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const id = window.setInterval(() => tick((n) => n + 1), 60_000)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearInterval(id)
    }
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
          {nav.map((n, i) => (
            <a key={n.href} href={n.href} onClick={() => setMenu(false)} style={{ '--i': i } as CSSProperties}>
              {n.label}
            </a>
          ))}
          <a
            href="#agendar"
            className="btn btn-red btn-sm"
            onClick={() => setMenu(false)}
            style={{ '--i': nav.length } as CSSProperties}
          >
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
        <span className="scroll-pole" aria-hidden="true" />
      </header>

      <main>
        <section className="hero" id="inicio">
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-inner">
            <div className="hero-text">
              <p className={`status ${status.open ? 'status-open' : ''}`}>
                <span className="dot" aria-hidden="true" />
                {status.text}
              </p>
              <h1 className="display hero-title">
                <span className="line"><span>Corte na régua,</span></span>
                <span className="line"><span>papo bom</span></span>
                <span className="line"><span>e hora <em>marcada.</em></span></span>
              </h1>
              <p className="hero-sub">
                Desde {shop.since} no {shop.neighborhood}. Navalha afiada, toalha quente e cadeira de couro. Marque pelo
                site em menos de um minuto, sem fila e sem espera.
              </p>
              <div className="hero-actions">
                <a href="#agendar" className="btn btn-red btn-lg">
                  Agendar horário
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
                <a href="#precos" className="btn btn-line btn-lg">
                  Ver preços
                </a>
              </div>
              {next && (
                <a href="#agendar" className="next-slot">
                  <span className="next-label">Próximo horário livre</span>
                  <span className="next-time">
                    {next.when}, {next.time}
                  </span>
                </a>
              )}
            </div>
            <div className="hero-art">
              <span className="hero-since display" aria-hidden="true">
                {shop.since}
              </span>
              <BarberPole className="hero-pole" />
            </div>
          </div>
        </section>

        <div className="tiles" aria-hidden="true">
          <span className="tiles-track" />
        </div>

        <section className="section" id="precos">
          <div className="wrap">
            <div className="board" data-reveal>
              <h2 className="display board-title">Tabela de preços</h2>
              <ul className="prices">
                {services.map((s, i) => (
                  <li key={s.id} className="price-row" data-reveal style={{ '--i': i } as CSSProperties}>
                    <div className="price-line">
                      <span className="price-name">{s.name}</span>
                      <span className="leader" aria-hidden="true" />
                      <span className="price-value">{brl(s.price)}</span>
                    </div>
                    <p className="price-desc">
                      {s.description} <span className="price-min">· {s.minutes} min</span>
                    </p>
                  </li>
                ))}
              </ul>
              <p className="board-foot">Pix, cartão ou dinheiro · pagamento na casa</p>
            </div>
          </div>
        </section>

        <section className="section section-white" id="agendar">
          <div className="wrap">
            <header className="section-head" data-reveal>
              <h2 className="display section-title">Agende seu horário</h2>
              <p className="section-sub">Escolha o serviço, o barbeiro e o horário. A confirmação chega na hora.</p>
            </header>
            <BookingSection />
          </div>
        </section>

        <section className="section casa-section" id="casa">
          <div className="wrap">
            <div className="casa">
              <h2 className="display section-title casa-title" data-reveal>
                A casa
              </h2>
              <p className="casa-text" data-reveal>
                O Seu Zé abriu as portas em {shop.since}, numa esquina do {shop.neighborhood}, com uma cadeira e uma
                navalha. Hoje são três cadeiras, o mesmo rádio ligado e a mesma regra: cada cliente sai daqui do jeito que
                pediu, e com uma história nova para contar.
              </p>
            </div>
          </div>
          <ul className="gallery" aria-label="Fotos da barbearia">
            {gallery.map((g, i) => (
              <li key={g.caption} className="gallery-item" data-reveal style={{ '--i': i } as CSSProperties}>
                <figure>
                  <Photo src={g.src} alt={g.caption} />
                  <figcaption>{g.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
          <div className="wrap">
            <ul className="team">
              {barbers.map((b, i) => (
                <li key={b.id} className="barber" data-reveal style={{ '--i': i, '--tone': b.color } as CSSProperties}>
                  <Photo src={b.photo} alt={`Retrato de ${b.name}`} label={b.initials} className="barber-photo" />
                  <div className="barber-info">
                    <h3>{b.name}</h3>
                    <p>{b.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section contato" id="contato">
          <div className="wrap contato-grid">
            <div data-reveal>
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
                className="btn btn-red btn-lg"
                href={whatsappLink('Olá, Seu Zé! Queria tirar uma dúvida.')}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} aria-hidden="true" />
                Chamar no WhatsApp
              </a>
            </div>
            <div className="hours-board" data-reveal>
              <table className="hours">
                <caption className="sr-only">Horário de funcionamento</caption>
                <tbody>
                  {[2, 3, 4, 5, 6, 0, 1].map((d) => (
                    <tr key={d} className={`${d === today ? 'today' : ''} ${hours[d] ? '' : 'closed'}`}>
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
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-inner">
          <span className="plate foot-plate">
            <small>Barbearia</small>
            Seu Zé
          </span>
          <p className="foot-tag display">Corte na régua desde {shop.since}.</p>
          <p className="foot-fine">
            Projeto de demonstração: a barbearia é fictícia e os agendamentos ficam salvos só neste navegador. Criado por{' '}
            <a href={shop.portfolio} target="_blank" rel="noreferrer">
              Gabriel Oliveira
            </a>
            . <Link to="/painel">Painel do barbeiro</Link>
          </p>
          <p className="foot-fine foot-credits">
            Fotos ilustrativas do Wikimedia Commons (tratadas em duotom):{' '}
            {gallery
              .filter((g) => g.credit)
              .map((g, i, all) => (
                <span key={g.caption}>
                  <a href={g.credit!.source} target="_blank" rel="noreferrer">
                    {g.credit!.author}
                  </a>{' '}
                  (
                  <a href={g.credit!.licenseUrl} target="_blank" rel="noreferrer">
                    {g.credit!.license}
                  </a>
                  ){i < all.length - 1 ? ', ' : '.'}
                </span>
              ))}
          </p>
        </div>
      </footer>
    </div>
  )
}
