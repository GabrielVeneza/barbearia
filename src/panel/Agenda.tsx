import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronLeft, ChevronRight, MessageCircle, Plus, X } from 'lucide-react'
import { barberById, barbers, brl, serviceById, services, whatsappLink } from '../lib/data'
import { addDays, fromKey, isOpen, longDate, slotsFor, toKey, toMin, todayKey } from '../lib/dates'
import { createBooking, freeSlots, updateStatus, useBookings } from '../lib/store'
import type { Booking, Status } from '../lib/store'
import { phoneMask, waNumber } from '../lib/format'
import { StatusBadge } from './shared'

type Draft = { barberId: string; time: string } | null

export function Agenda() {
  const all = useBookings()
  const [date, setDate] = useState(todayKey)
  const [openId, setOpenId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(null)

  const day = useMemo(() => all.filter((b) => b.date === date).sort((a, b) => a.time.localeCompare(b.time)), [all, date])
  const active = day.filter((b) => b.status !== 'cancelado')
  const cancelled = day.filter((b) => b.status === 'cancelado')
  const slots = slotsFor(date)
  const first = slots.length ? toMin(slots[0]) : 0
  const opened = openId ? all.find((b) => b.id === openId) ?? null : null
  const expected = active.filter((b) => b.status !== 'faltou').reduce((s, b) => s + serviceById(b.serviceId).price, 0)

  const shift = (n: number) => setDate(toKey(addDays(fromKey(date), n)))
  const now = new Date()
  const nowMin = date === todayKey() ? now.getHours() * 60 + now.getMinutes() : -1

  return (
    <section className="pn-page" aria-labelledby="agenda-h">
      <header className="pn-head">
        <div>
          <h1 id="agenda-h" className="display pn-title">
            Agenda
          </h1>
          <p className="pn-date">{longDate(date)}</p>
        </div>
        <div className="pn-head-actions">
          <div className="date-nav">
            <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label="Dia anterior">
              <ChevronLeft size={20} />
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDate(todayKey())} disabled={date === todayKey()}>
              Hoje
            </button>
            <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label="Próximo dia">
              <ChevronRight size={20} />
            </button>
            <input
              type="date"
              className="input input-date"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              aria-label="Escolher data"
            />
          </div>
          <button
            type="button"
            className="btn btn-sm btn-red"
            onClick={() => setDraft({ barberId: barbers[0].id, time: '' })}
            disabled={!isOpen(date)}
          >
            <Plus size={18} aria-hidden /> Novo agendamento
          </button>
        </div>
      </header>

      {!slots.length ? (
        <div className="empty">
          <p className="display">Barbearia fechada</p>
          <p className="muted">Domingo e segunda a casa descansa. Escolha outro dia.</p>
        </div>
      ) : (
        <>
          <dl className="day-stats">
            <div>
              <dt>Na agenda</dt>
              <dd>{active.length}</dd>
            </div>
            <div>
              <dt>Confirmados</dt>
              <dd>{active.filter((b) => b.status === 'confirmado').length}</dd>
            </div>
            <div>
              <dt>Previsto</dt>
              <dd>{brl(expected)}</dd>
            </div>
          </dl>

          <div className="cal-scroll">
            <div
              className="cal"
              style={{ '--rows': slots.length, '--cols': barbers.length } as CSSProperties}
              role="grid"
              aria-label={`Agenda de ${longDate(date)}`}
            >
              <div className="cal-corner" />
              {barbers.map((b, i) => (
                <div key={b.id} className="cal-barber" style={{ gridColumn: i + 2 }} role="columnheader">
                  <span className="avatar" style={{ background: b.color }} aria-hidden>
                    {b.initials}
                  </span>
                  {b.name}
                </div>
              ))}
              {slots.map((t, r) => (
                <div key={t} className="cal-time" style={{ gridRow: r + 2 }} role="rowheader">
                  {t.endsWith(':00') ? t : <span className="half">{t}</span>}
                </div>
              ))}
              {barbers.map((b, c) =>
                slots.map((t, r) => {
                  const taken = active.some((x) => x.barberId === b.id && toMin(x.time) <= toMin(t) && toMin(x.time) + serviceById(x.serviceId).minutes > toMin(t))
                  const past = toMin(t) + 30 <= nowMin || date < todayKey()
                  if (taken) return null
                  return (
                    <button
                      key={`${b.id}-${t}`}
                      type="button"
                      className="cal-free"
                      style={{ gridColumn: c + 2, gridRow: r + 2 }}
                      disabled={past}
                      onClick={() => setDraft({ barberId: b.id, time: t })}
                      aria-label={`Livre: ${b.name} às ${t}. Agendar`}
                    >
                      <Plus size={16} aria-hidden />
                    </button>
                  )
                }),
              )}
              {active.map((bk) => {
                const svc = serviceById(bk.serviceId)
                const col = barbers.findIndex((b) => b.id === bk.barberId)
                const row = (toMin(bk.time) - first) / 30
                return (
                  <button
                    key={bk.id}
                    type="button"
                    className={`cal-bk cal-${bk.status}`}
                    style={{
                      gridColumn: col + 2,
                      gridRow: `${row + 2} / span ${svc.minutes / 30}`,
                      '--who': barbers[col].color,
                    } as CSSProperties}
                    onClick={() => setOpenId(bk.id)}
                  >
                    <span className="cal-bk-top">
                      <strong>{bk.time}</strong> {bk.client}
                    </span>
                    <span className="cal-bk-svc">{svc.name}</span>
                  </button>
                )
              })}
              {nowMin >= first && nowMin < first + slots.length * 30 && (
                <div
                  className="cal-now"
                  style={{ '--at': (nowMin - first) / 30 } as CSSProperties}
                  aria-hidden
                />
              )}
            </div>
          </div>

          {cancelled.length > 0 && (
            <details className="cancelled">
              <summary>
                {cancelled.length} {cancelled.length === 1 ? 'cancelado' : 'cancelados'} neste dia
              </summary>
              <ul>
                {cancelled.map((b) => (
                  <li key={b.id}>
                    <button type="button" className="pn-link" onClick={() => setOpenId(b.id)}>
                      {b.time} · {b.client} · {serviceById(b.serviceId).name} com {barberById(b.barberId).name}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      {opened && <Detail booking={opened} onClose={() => setOpenId(null)} />}
      {draft && <NewBooking date={date} initial={draft} onClose={() => setDraft(null)} />}
    </section>
  )
}

/** <dialog> modal com fechamento por Esc e clique fora. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <div className="sheet-inner">
        <header className="sheet-head">
          <h2 className="display">{title}</h2>
          <button type="button" className="icon-btn" onClick={() => ref.current?.close()} aria-label="Fechar">
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

const actions: { to: Status; label: string; from: Status[]; cls: string }[] = [
  { to: 'confirmado', label: 'Confirmar', from: ['agendado'], cls: 'btn-blue' },
  { to: 'concluido', label: 'Concluir atendimento', from: ['agendado', 'confirmado', 'faltou'], cls: 'btn-green' },
  { to: 'faltou', label: 'Marcar falta', from: ['agendado', 'confirmado'], cls: 'btn-ghost' },
  { to: 'cancelado', label: 'Cancelar horário', from: ['agendado', 'confirmado'], cls: 'btn-ghost btn-danger' },
  { to: 'agendado', label: 'Reabrir', from: ['cancelado', 'concluido'], cls: 'btn-ghost' },
]

function Detail({ booking: b, onClose }: { booking: Booking; onClose: () => void }) {
  const [busy, setBusy] = useState<Status | null>(null)
  const svc = serviceById(b.serviceId)
  const barber = barberById(b.barberId)
  const msg = `Olá, ${b.client.split(' ')[0]}! Aqui é da Barbearia Seu Zé. Confirmando seu horário: ${svc.name} com ${barber.name}, ${longDate(b.date)} às ${b.time}. Até lá!`

  const run = async (to: Status) => {
    setBusy(to)
    await updateStatus(b.id, to)
    setBusy(null)
  }

  return (
    <Sheet title={b.client} onClose={onClose}>
      <StatusBadge status={b.status} />
      <dl className="detail">
        <div>
          <dt>Quando</dt>
          <dd>
            {longDate(b.date)}, {b.time}
          </dd>
        </div>
        <div>
          <dt>Serviço</dt>
          <dd>
            {svc.name} · {svc.minutes} min
          </dd>
        </div>
        <div>
          <dt>Valor</dt>
          <dd>{brl(svc.price)}</dd>
        </div>
        <div>
          <dt>Barbeiro</dt>
          <dd>{barber.name}</dd>
        </div>
        <div>
          <dt>WhatsApp</dt>
          <dd>{b.phone}</dd>
        </div>
        <div>
          <dt>Origem</dt>
          <dd>{b.source === 'site' ? 'Agendou pelo site' : 'Marcado no balcão'}</dd>
        </div>
      </dl>
      <a className="btn btn-line wa-btn" href={whatsappLink(msg, waNumber(b.phone))} target="_blank" rel="noreferrer">
        <MessageCircle size={18} aria-hidden /> Mandar mensagem
      </a>
      <div className="detail-actions">
        {actions
          .filter((a) => a.from.includes(b.status))
          .map((a) => (
            <button key={a.to} type="button" className={`btn ${a.cls}`} disabled={busy !== null} onClick={() => run(a.to)}>
              {busy === a.to ? <span className="spinner" aria-label="Salvando" /> : a.label}
            </button>
          ))}
      </div>
    </Sheet>
  )
}

function NewBooking({ date: initialDate, initial, onClose }: { date: string; initial: NonNullable<Draft>; onClose: () => void }) {
  useBookings() // re-render quando a agenda muda
  const [date, setDate] = useState(initialDate)
  const [serviceId, setServiceId] = useState('corte')
  const [barberId, setBarberId] = useState(initial.barberId)
  const [time, setTime] = useState(initial.time)
  const [client, setClient] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  const free = freeSlots(date, barberId, serviceId)
  const timeOk = free.includes(time)
  const valid = timeOk && client.trim().length >= 2 && phone.replace(/\D/g, '').length >= 10

  if (done) return null

  return (
    <Sheet title="Novo agendamento" onClose={onClose}>
      <form
        className="new-form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!valid) {
            setError(!timeOk ? 'Escolha um horário livre.' : 'Preencha o nome e um WhatsApp com DDD.')
            return
          }
          setSaving(true)
          setError('')
          try {
            await createBooking({ date, time, serviceId, barberId, client: client.trim(), phone, source: 'balcao' })
            setDone(true)
            onClose()
          } catch (err) {
            setError((err as Error).message)
            setSaving(false)
          }
        }}
      >
        <div className="field">
          <label htmlFor="nb-date">Data</label>
          <input id="nb-date" type="date" className="input" value={date} min={todayKey()} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="nb-svc">Serviço</label>
          <select id="nb-svc" className="input" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {brl(s.price)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nb-barber">Barbeiro</label>
          <select id="nb-barber" className="input" value={barberId} onChange={(e) => setBarberId(e.target.value)}>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="nb-time">Horário</label>
          <select id="nb-time" className="input" value={timeOk ? time : ''} onChange={(e) => setTime(e.target.value)}>
            <option value="" disabled>
              {free.length ? 'Escolha' : 'Sem horários livres'}
            </option>
            {free.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field field-wide">
          <label htmlFor="nb-name">Nome do cliente</label>
          <input id="nb-name" className="input" value={client} onChange={(e) => setClient(e.target.value)} autoComplete="off" />
        </div>
        <div className="field field-wide">
          <label htmlFor="nb-phone">WhatsApp</label>
          <input
            id="nb-phone"
            className="input"
            inputMode="tel"
            placeholder="(21) 99999-9999"
            value={phone}
            onChange={(e) => setPhone(phoneMask(e.target.value))}
          />
        </div>
        {error && (
          <p className="error field-wide" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-red field-wide" disabled={saving}>
          {saving ? <span className="spinner" aria-label="Salvando" /> : 'Salvar agendamento'}
        </button>
      </form>
    </Sheet>
  )
}
