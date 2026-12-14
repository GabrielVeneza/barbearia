import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { barbers, brl, serviceById, services } from '../lib/data'
import { addDays, fromKey, isOpen, shortDate, toKey, todayKey } from '../lib/dates'
import { useBookings } from '../lib/store'

export function Resumo() {
  const all = useBookings()
  const today = todayKey()

  const data = useMemo(() => {
    const base = new Date()
    const last = (n: number) => Array.from({ length: n }, (_, i) => toKey(addDays(base, i - n + 1)))
    const week = last(7)
    const month = new Set(last(30))
    const done = all.filter((b) => b.status === 'concluido')
    const revenue = (bs: typeof all) => bs.reduce((s, b) => s + serviceById(b.serviceId).price, 0)

    const days = week.map((k) => {
      const bs = done.filter((b) => b.date === k)
      return { key: k, total: revenue(bs), count: bs.length, open: isOpen(k) }
    })
    const weekDone = done.filter((b) => week.includes(b.date))
    const monthBs = all.filter((b) => month.has(b.date))
    const showed = monthBs.filter((b) => b.status === 'concluido').length
    const missed = monthBs.filter((b) => b.status === 'faltou').length

    const svc = services
      .map((s) => {
        const bs = monthBs.filter((b) => b.status === 'concluido' && b.serviceId === s.id)
        return { name: s.name, count: bs.length, total: revenue(bs) }
      })
      .sort((a, b) => b.count - a.count)

    const team = barbers.map((br) => {
      const bs = weekDone.filter((b) => b.barberId === br.id)
      return { ...br, count: bs.length, total: revenue(bs) }
    })

    const todayActive = all.filter((b) => b.date === today && b.status !== 'cancelado')
    return {
      days,
      weekTotal: revenue(weekDone),
      weekCount: weekDone.length,
      ticket: weekDone.length ? revenue(weekDone) / weekDone.length : 0,
      missRate: showed + missed ? missed / (showed + missed) : 0,
      svc,
      team,
      todayCount: todayActive.length,
      todayLeft: todayActive.filter((b) => b.status === 'agendado' || b.status === 'confirmado').length,
    }
  }, [all, today])

  const max = Math.max(...data.days.map((d) => d.total), 1)
  const best = data.days.reduce((a, b) => (b.total > a.total ? b : a))
  const svcMax = Math.max(...data.svc.map((s) => s.count), 1)

  return (
    <section className="pn-page" aria-labelledby="resumo-h">
      <header className="pn-head">
        <div>
          <h1 id="resumo-h" className="display pn-title">
            Resumo
          </h1>
          <p className="pn-date">Atendimentos concluídos nos últimos 7 dias</p>
        </div>
      </header>

      <dl className="kpis">
        <div className="kpi kpi-main">
          <dt>Faturamento · 7 dias</dt>
          <dd>{brl(data.weekTotal)}</dd>
        </div>
        <div className="kpi">
          <dt>Atendimentos · 7 dias</dt>
          <dd>{data.weekCount}</dd>
        </div>
        <div className="kpi">
          <dt>Ticket médio</dt>
          <dd>{brl(data.ticket)}</dd>
        </div>
        <div className="kpi">
          <dt>Hoje</dt>
          <dd>
            {data.todayCount} <small>{data.todayLeft} a atender</small>
          </dd>
        </div>
        <div className="kpi">
          <dt>Faltas · 30 dias</dt>
          <dd>{(data.missRate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</dd>
        </div>
      </dl>

      <div className="pn-grid">
        <figure className="card chart-card">
          <figcaption>Faturamento por dia</figcaption>
          <div className="bars" role="list">
            {data.days.map((d) => {
              const label = d.open ? brl(d.total) : 'Fechado'
              const showValue = d.key === today || d.key === best.key
              return (
                <div
                  key={d.key}
                  className={`bar-col${d.key === today ? ' is-today' : ''}`}
                  role="listitem"
                  tabIndex={0}
                  aria-label={`${shortDate(d.key)}: ${label}, ${d.count} atendimentos`}
                >
                  <span className="bar-tip" aria-hidden>
                    <strong>{label}</strong>
                    {d.open && ` · ${d.count} atend.`}
                  </span>
                  <span className="bar-value" aria-hidden>
                    {showValue && d.total > 0 ? brl(d.total).replace(',00', '') : ''}
                  </span>
                  <span className="bar-track" aria-hidden>
                    {d.open ? (
                      <span className="bar" style={{ '--h': d.total / max } as CSSProperties} />
                    ) : (
                      <span className="bar-closed" />
                    )}
                  </span>
                  <span className="bar-label" aria-hidden>
                    {d.key === today ? 'Hoje' : weekday(d.key)}
                  </span>
                </div>
              )
            })}
          </div>
        </figure>

        <figure className="card">
          <figcaption>Serviços mais pedidos · 30 dias</figcaption>
          <ul className="hbars">
            {data.svc.map((s) => (
              <li key={s.name}>
                <span className="hbar-name">{s.name}</span>
                <span className="hbar-num">{s.count}</span>
                <span className="hbar-track" aria-hidden>
                  <span className="hbar" style={{ '--w': s.count / svcMax } as CSSProperties} />
                </span>
              </li>
            ))}
          </ul>
        </figure>

        <figure className="card card-wide">
          <figcaption>Equipe · 7 dias</figcaption>
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">Barbeiro</th>
                <th scope="col" className="num">
                  Atendimentos
                </th>
                <th scope="col" className="num">
                  Faturamento
                </th>
              </tr>
            </thead>
            <tbody>
              {data.team.map((b) => (
                <tr key={b.id}>
                  <th scope="row">
                    <span className="who">
                      <span className="avatar" style={{ background: b.color }} aria-hidden>
                        {b.initials}
                      </span>
                      {b.name}
                    </span>
                  </th>
                  <td className="num">{b.count}</td>
                  <td className="num">{brl(b.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </div>
    </section>
  )
}

const wd = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
const weekday = (k: string) => wd.format(fromKey(k)).replace('.', '')
