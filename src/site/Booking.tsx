import { useMemo, useState, type FormEvent } from 'react'
import { CalendarCheck, Check, MessageCircle, RotateCcw } from 'lucide-react'
import { barberById, barbers, brl, serviceById, services, shop, whatsappLink } from '../lib/data'
import { addDays, isOpen, longDate, toKey } from '../lib/dates'
import { createBooking, freeSlots, useBookings, type Booking } from '../lib/store'

const DAYS_AHEAD = 14

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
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
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<Booking | null>(null)

  const days = useMemo(() => {
    const t = new Date()
    return Array.from({ length: DAYS_AHEAD }, (_, i) => toKey(addDays(t, i)))
  }, [])

  const slots = serviceId && date ? freeSlots(date, barberId, serviceId) : []
  const service = serviceId ? serviceById(serviceId) : null

  const pickService = (id: string) => {
    setServiceId(id)
    setTime('')
  }
  const pickBarber = (id: string) => {
    setBarberId(id)
    setTime('')
  }
  const pickDate = (d: string) => {
    setDate(d)
    setTime('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs: typeof errors = {}
    if (name.trim().length < 2) errs.name = 'Escreva seu nome.'
    if (phone.replace(/\D/g, '').length < 10) errs.phone = 'Use um WhatsApp com DDD, ex.: (21) 99999-9999.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSending(true)
    try {
      const b = await createBooking({
        date,
        time,
        serviceId,
        barberId,
        client: name.trim(),
        phone,
        source: 'site',
      })
      setDone(b)
    } catch (err) {
      setErrors({ form: (err as Error).message })
      setTime('')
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
  }

  if (done) {
    const svc = serviceById(done.serviceId)
    const msg = `Olá! Agendei pelo site: ${svc.name} com ${barberById(done.barberId).name}, ${longDate(done.date)} às ${done.time}. Nome: ${done.client}.`
    return (
      <div className="booking booking-done" role="status">
        <span className="done-icon">
          <CalendarCheck size={28} strokeWidth={2} />
        </span>
        <h3 className="display">Horário marcado!</h3>
        <p>
          <strong>{svc.name}</strong> com <strong>{barberById(done.barberId).name}</strong>
          <br />
          {longDate(done.date)} às <strong>{done.time}</strong> · {brl(svc.price)}
        </p>
        <p className="muted">Chegue uns 5 minutinhos antes. Se precisar remarcar, é só chamar no WhatsApp.</p>
        <div className="done-actions">
          <a className="btn btn-red" href={whatsappLink(msg)} target="_blank" rel="noreferrer">
            <MessageCircle size={18} />
            Avisar no WhatsApp
          </a>
          <button type="button" className="btn btn-line" onClick={reset}>
            <RotateCcw size={16} />
            Marcar outro horário
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="booking" onSubmit={submit} noValidate>
      <div className="booking-steps">
        <fieldset className="step">
          <legend>
            <span className="step-n">1</span> Escolha o serviço
          </legend>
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
        </fieldset>

        <fieldset className="step" disabled={!serviceId}>
          <legend>
            <span className="step-n">2</span> Com quem?
          </legend>
          <div className="opt-row">
            <label className="opt opt-chip">
              <input type="radio" name="barber" checked={barberId === 'any'} onChange={() => pickBarber('any')} />
              <span className="opt-body">Tanto faz</span>
            </label>
            {barbers.map((b) => (
              <label key={b.id} className="opt opt-chip">
                <input type="radio" name="barber" checked={barberId === b.id} onChange={() => pickBarber(b.id)} />
                <span className="opt-body">
                  <span className="avatar" style={{ background: b.color }}>
                    {b.initials}
                  </span>
                  {b.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="step" disabled={!serviceId}>
          <legend>
            <span className="step-n">3</span> Qual dia?
          </legend>
          <div className="days" role="radiogroup">
            {days.map((d) => {
              const open = isOpen(d)
              const dt = new Date(d + 'T12:00')
              return (
                <label key={d} className={`day ${open ? '' : 'day-closed'}`}>
                  <input type="radio" name="date" disabled={!open} checked={date === d} onChange={() => pickDate(d)} />
                  <span className="day-body">
                    <span className="day-wd">{dt.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                    <span className="day-n">{dt.getDate()}</span>
                    <span className="day-m">{open ? dt.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') : 'fechado'}</span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="step" disabled={!date}>
          <legend>
            <span className="step-n">4</span> Horário
          </legend>
          {!date ? (
            <p className="muted">Escolha um dia para ver os horários livres.</p>
          ) : slots.length === 0 ? (
            <p className="muted">
              Esse dia já está cheio{barberId !== 'any' ? ` para ${barberById(barberId).name}` : ''}. Tente outro dia
              {barberId !== 'any' ? ' ou escolha “Tanto faz”' : ''}.
            </p>
          ) : (
            <div className="slots">
              {slots.map((t) => (
                <label key={t} className="slot">
                  <input type="radio" name="time" checked={time === t} onChange={() => setTime(t)} />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="step" disabled={!time}>
          <legend>
            <span className="step-n">5</span> Seus dados
          </legend>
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
        </fieldset>
      </div>

      <aside className="summary" aria-live="polite">
        <h3 className="display">Seu horário</h3>
        <dl>
          <div>
            <dt>Serviço</dt>
            <dd>{service ? service.name : '—'}</dd>
          </div>
          <div>
            <dt>Barbeiro</dt>
            <dd>{barberId === 'any' ? 'Quem estiver livre' : barberById(barberId).name}</dd>
          </div>
          <div>
            <dt>Quando</dt>
            <dd>{date ? `${longDate(date)}${time ? ` · ${time}` : ''}` : '—'}</dd>
          </div>
          <div className="total">
            <dt>Total</dt>
            <dd>{service ? brl(service.price) : '—'}</dd>
          </div>
        </dl>
        {errors.form && <p className="error">{errors.form}</p>}
        <button className="btn btn-red" type="submit" disabled={!time || sending}>
          {sending ? <span className="spinner" aria-hidden="true" /> : <Check size={18} />}
          {sending ? 'Marcando…' : 'Confirmar agendamento'}
        </button>
        <p className="fine">Pagamento na barbearia: Pix, cartão ou dinheiro. {shop.name} não cobra nada para marcar.</p>
      </aside>
    </form>
  )
}
