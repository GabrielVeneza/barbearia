import { useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode, type Ref } from 'react'
import { Check, Lock, MessageCircle, RotateCcw } from 'lucide-react'
import { barberById, barbers, brl, serviceById, services, shop, whatsappLink } from '../lib/data'
import { addDays, isOpen, longDate, toKey, toMin } from '../lib/dates'
import { createBooking, freeSlots, useBookings, type Booking } from '../lib/store'
import { Photo } from './Photo'

const DAYS_AHEAD = 14

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

const periods = [
  { label: 'Manhã', test: (m: number) => m < 12 * 60 },
  { label: 'Tarde', test: (m: number) => m >= 12 * 60 && m < 18 * 60 },
  { label: 'Noite', test: (m: number) => m >= 18 * 60 },
]

/** Rola até o próximo passo só se ele estiver fora de vista. */
function bringIntoView(el: HTMLElement | null) {
  if (!el) return
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect()
    if (r.top > window.innerHeight * 0.72 || r.top < 0) {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: window.scrollY + r.top - 110, behavior: reduce ? 'auto' : 'smooth' })
    }
  })
}

/** Valor do resumo que "assenta" de novo a cada mudança. */
function Val({ v }: { v: ReactNode }) {
  return (
    <span key={String(v)} className="val">
      {v}
    </span>
  )
}

function Step({
  n,
  title,
  done,
  locked,
  lockedHint,
  children,
  stepRef,
}: {
  n: number
  title: string
  done: boolean
  locked: boolean
  lockedHint: string
  children: ReactNode
  stepRef?: Ref<HTMLFieldSetElement>
}) {
  return (
    <fieldset ref={stepRef} className={`step ${done ? 'step-done' : ''} ${locked ? 'step-locked' : ''}`} disabled={locked}>
      <legend>
        <span className="step-n" aria-hidden="true">
          {done ? <Check size={16} strokeWidth={3} /> : n}
        </span>
        {title}
      </legend>
      <div className="step-body">
        <div className="step-inner">{locked ? <p className="step-hint"><Lock size={14} aria-hidden="true" /> {lockedHint}</p> : children}</div>
      </div>
    </fieldset>
  )
}

export function BookingSection() {
  useBookings() // re-render when the store changes (another tab booked a slot)
  const [serviceId, setServiceId] = useState('')
  const [barberId, setBarberId] = useState('any')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({})
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<Booking | null>(null)
  const barberRef = useRef<HTMLFieldSetElement>(null)
  const timeRef = useRef<HTMLFieldSetElement>(null)
  const dataRef = useRef<HTMLFieldSetElement>(null)

  const days = useMemo(() => {
    const t = new Date()
    return Array.from({ length: DAYS_AHEAD }, (_, i) => toKey(addDays(t, i)))
  }, [])

  const slots = serviceId && date ? freeSlots(date, barberId, serviceId) : []
  const service = serviceId ? serviceById(serviceId) : null

  /** Mantém o horário escolhido se ele continuar livre; senão avisa que caiu. */
  function keepTime(nextService: string, nextBarber: string, nextDate: string) {
    if (!time) return
    const still = nextService && nextDate ? freeSlots(nextDate, nextBarber, nextService).includes(time) : false
    if (!still) {
      setTime('')
      setNotice(`O horário das ${time} não está livre com essa escolha. Escolha outro.`)
    }
  }

  const pickService = (id: string) => {
    const first = !serviceId
    setServiceId(id)
    keepTime(id, barberId, date)
    if (first) bringIntoView(barberRef.current)
  }
  const pickBarber = (id: string) => {
    setBarberId(id)
    keepTime(serviceId, id, date)
  }
  const pickDate = (d: string) => {
    setDate(d)
    setNotice('')
    keepTime(serviceId, barberId, d)
    bringIntoView(timeRef.current)
  }
  const pickTime = (t: string) => {
    const first = !time
    setTime(t)
    setNotice('')
    setErrors((e) => ({ ...e, form: undefined }))
    if (first) bringIntoView(dataRef.current)
  }

  const missing = !serviceId ? 'serviço' : !date ? 'dia' : !time ? 'horário' : ''

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (missing) return
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = 'Escreva seu nome.'
    if (phone.replace(/\D/g, '').length < 10) errs.phone = 'Use um WhatsApp com DDD, ex.: (21) 99999-9999.'
    setErrors(errs)
    if (Object.keys(errs).length) {
      bringIntoView(dataRef.current)
      return
    }
    setSending(true)
    try {
      const b = await createBooking({ date, time, serviceId, barberId, client: name.trim(), phone, source: 'site' })
      setDone(b)
      requestAnimationFrame(() => document.getElementById('agendar')?.scrollIntoView({ block: 'start' }))
    } catch (err) {
      setErrors({ form: (err as Error).message })
      setNotice((err as Error).message)
      setTime('')
      bringIntoView(timeRef.current)
    } finally {
      setSending(false)
    }
  }

  function reset() {
    setDone(null)
    setServiceId('')
    setBarberId('any')
    setDate('')
    setTime('')
    setNotice('')
  }

  if (done) {
    const svc = serviceById(done.serviceId)
    const barber = barberById(done.barberId)
    const msg = `Olá! Agendei pelo site: ${svc.name} com ${barber.name}, ${longDate(done.date)} às ${done.time}. Nome: ${done.client}.`
    return (
      <div className="booking-done" role="status">
        <div className="ticket">
          <div className="ticket-head">
            <span className="plate ticket-plate">
              <small>Barbearia</small>
              Seu Zé
            </span>
            <span className="ticket-n">Nº {done.id.slice(-4).toUpperCase()}</span>
          </div>
          <h3 className="display ticket-title">Horário marcado!</h3>
          <dl className="ticket-rows">
            <div>
              <dt>Serviço</dt>
              <dd>{svc.name}</dd>
            </div>
            <div>
              <dt>Barbeiro</dt>
              <dd>{barber.name}</dd>
            </div>
            <div>
              <dt>Quando</dt>
              <dd>
                {longDate(done.date)} · {done.time}
              </dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{brl(svc.price)}</dd>
            </div>
          </dl>
          <span className="stamp" aria-hidden="true">
            Confirmado
          </span>
          <p className="ticket-note">Chegue uns 5 minutinhos antes. Se precisar remarcar, é só chamar no WhatsApp.</p>
        </div>
        <div className="done-actions">
          <a className="btn btn-red btn-lg" href={whatsappLink(msg)} target="_blank" rel="noreferrer">
            <MessageCircle size={18} aria-hidden="true" />
            Avisar no WhatsApp
          </a>
          <button type="button" className="btn btn-line btn-lg" onClick={reset}>
            <RotateCcw size={16} aria-hidden="true" />
            Marcar outro horário
          </button>
        </div>
      </div>
    )
  }

  const submitLabel = sending ? 'Marcando…' : missing ? `Falta: ${missing}` : 'Confirmar agendamento'

  return (
    <form className="booking" onSubmit={submit} noValidate>
      <div className="booking-steps">
        <Step n={1} title="Escolha o serviço" done={!!serviceId} locked={false} lockedHint="">
          <div className="opt-grid">
            {services.map((s) => (
              <label key={s.id} className="opt">
                <input type="radio" name="service" value={s.id} checked={serviceId === s.id} onChange={() => pickService(s.id)} />
                <span className="opt-body">
                  <span className="opt-title">{s.name}</span>
                  <span className="opt-meta">
                    {brl(s.price)} · {s.minutes} min
                  </span>
                </span>
              </label>
            ))}
          </div>
        </Step>

        <Step n={2} title="Com quem?" done={!!serviceId} locked={!serviceId} lockedHint="Escolha um serviço primeiro." stepRef={barberRef}>
          <div className="barber-pick">
            <label className="opt opt-barber">
              <input type="radio" name="barber" checked={barberId === 'any'} onChange={() => pickBarber('any')} />
              <span className="opt-body">
                <span className="pick-any" aria-hidden="true">?</span>
                <span className="opt-title">Tanto faz</span>
                <span className="opt-meta">Quem estiver livre</span>
              </span>
            </label>
            {barbers.map((b) => (
              <label key={b.id} className="opt opt-barber" style={{ '--tone': b.color } as CSSProperties}>
                <input type="radio" name="barber" checked={barberId === b.id} onChange={() => pickBarber(b.id)} />
                <span className="opt-body">
                  <Photo src={b.photo} alt="" label={b.initials} className="pick-photo" />
                  <span className="opt-title">{b.name}</span>
                  <span className="opt-meta">{b.role.split(' · ').pop()}</span>
                </span>
              </label>
            ))}
          </div>
        </Step>

        <Step n={3} title="Qual dia?" done={!!date} locked={!serviceId} lockedHint="Escolha um serviço primeiro.">
          <div className="days-wrap">
            <div className="days">
              {days.map((d) => {
                const open = isOpen(d)
                const dt = new Date(d + 'T12:00')
                return (
                  <label key={d} className={`day ${open ? '' : 'day-closed'}`}>
                    <input type="radio" name="date" disabled={!open} checked={date === d} onChange={() => pickDate(d)} />
                    <span className="day-body">
                      <span className="day-wd">{dt.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                      <span className="day-n">{dt.getDate()}</span>
                      <span className="day-m">
                        {open ? dt.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') : 'fechado'}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        </Step>

        <Step n={4} title="Horário" done={!!time} locked={!date} lockedHint="Escolha um dia para ver os horários livres." stepRef={timeRef}>
          {notice && (
            <p className="notice" role="alert">
              {notice}
            </p>
          )}
          {slots.length === 0 ? (
            <p className="muted">
              Esse dia já está cheio{barberId !== 'any' ? ` para ${barberById(barberId).name}` : ''}. Tente outro dia
              {barberId !== 'any' ? ' ou escolha “Tanto faz”' : ''}.
            </p>
          ) : (
            <div className="periods">
              {periods.map((p) => {
                const list = slots.filter((t) => p.test(toMin(t)))
                if (!list.length) return null
                return (
                  <div key={p.label} className="period">
                    <p className="period-label">{p.label}</p>
                    <div className="slots">
                      {list.map((t) => (
                        <label key={t} className="slot">
                          <input type="radio" name="time" checked={time === t} onChange={() => pickTime(t)} />
                          <span>{t}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Step>

        <Step n={5} title="Seus dados" done={false} locked={!time} lockedHint="Escolha um horário para continuar." stepRef={dataRef}>
          <div className="fields">
            <div className="field">
              <label htmlFor="bk-name">Nome</label>
              <input
                id="bk-name"
                className="input"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'bk-name-err' : undefined}
              />
              {errors.name && (
                <span id="bk-name-err" className="error">
                  {errors.name}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="bk-phone">WhatsApp</label>
              <input
                id="bk-phone"
                className="input"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(21) 99999-9999"
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'bk-phone-err' : undefined}
              />
              {errors.phone && (
                <span id="bk-phone-err" className="error">
                  {errors.phone}
                </span>
              )}
            </div>
          </div>
        </Step>
      </div>

      <aside className="summary" aria-live="polite">
        <h3 className="display">Seu horário</h3>
        <dl>
          <div>
            <dt>Serviço</dt>
            <dd>
              <Val v={service ? service.name : '—'} />
            </dd>
          </div>
          <div>
            <dt>Barbeiro</dt>
            <dd>
              <Val v={barberId === 'any' ? 'Quem estiver livre' : barberById(barberId).name} />
            </dd>
          </div>
          <div>
            <dt>Quando</dt>
            <dd>
              <Val v={date ? `${longDate(date)}${time ? ` · ${time}` : ''}` : '—'} />
            </dd>
          </div>
          <div className="total">
            <dt>Total</dt>
            <dd>
              <Val v={service ? brl(service.price) : '—'} />
            </dd>
          </div>
        </dl>
        {errors.form && <p className="error">{errors.form}</p>}
        <button className="btn btn-red summary-submit" type="submit" disabled={!!missing || sending}>
          {sending ? <span className="spinner" aria-hidden="true" /> : !missing && <Check size={18} aria-hidden="true" />}
          {submitLabel}
        </button>
        <p className="fine">Pagamento na barbearia: Pix, cartão ou dinheiro. {shop.name} não cobra nada para marcar.</p>
      </aside>

      {serviceId && (
        <div className="mbar">
          <div className="mbar-info">
            <span className="mbar-main">
              <Val v={service ? service.name : ''} />
            </span>
            <span className="mbar-sub">
              <Val v={time ? `${longDate(date).split(',')[0]} · ${time}` : `Falta: ${missing}`} />
            </span>
          </div>
          <button className="btn btn-red" type="submit" disabled={!!missing || sending}>
            {sending ? <span className="spinner" aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
            {sending ? 'Marcando…' : 'Confirmar'}
          </button>
        </div>
      )}
    </form>
  )
}
