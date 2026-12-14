import { useMemo, useState } from 'react'
import { MessageCircle, Search } from 'lucide-react'
import { brl, serviceById, whatsappLink } from '../lib/data'
import { shortDate, todayKey } from '../lib/dates'
import { useBookings } from '../lib/store'
import { waNumber } from '../lib/format'

type Row = { name: string; phone: string; visits: number; spent: number; last: string | null; next: string | null; missed: number }

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export function Clientes() {
  const all = useBookings()
  const [q, setQ] = useState('')
  const today = todayKey()

  const rows = useMemo(() => {
    const map = new Map<string, Row>()
    for (const b of [...all].sort((a, c) => (a.date + a.time).localeCompare(c.date + c.time))) {
      const key = b.phone.replace(/\D/g, '')
      const r = map.get(key) ?? { name: b.client, phone: b.phone, visits: 0, spent: 0, last: null, next: null, missed: 0 }
      r.name = b.client
      if (b.status === 'concluido') {
        r.visits++
        r.spent += serviceById(b.serviceId).price
        r.last = b.date
      }
      if (b.status === 'faltou') r.missed++
      if ((b.status === 'agendado' || b.status === 'confirmado') && b.date >= today && !r.next) r.next = `${b.date} ${b.time}`
      map.set(key, r)
    }
    return [...map.values()].sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name))
  }, [all, today])

  const term = norm(q.trim())
  const digits = q.replace(/\D/g, '')
  const shown = term ? rows.filter((r) => norm(r.name).includes(term) || (digits && r.phone.replace(/\D/g, '').includes(digits))) : rows

  return (
    <section className="pn-page" aria-labelledby="cli-h">
      <header className="pn-head">
        <div>
          <h1 id="cli-h" className="display pn-title">
            Clientes
          </h1>
          <p className="pn-date">{rows.length} clientes com histórico na casa</p>
        </div>
        <label className="search">
          <Search size={18} aria-hidden />
          <span className="sr-only">Buscar cliente</span>
          <input className="input" placeholder="Nome ou telefone" value={q} onChange={(e) => setQ(e.target.value)} type="search" />
        </label>
      </header>

      {shown.length === 0 ? (
        <div className="empty">
          <p className="display">Ninguém encontrado</p>
          <p className="muted">Nenhum cliente com “{q}”. Confira a grafia ou busque pelo telefone.</p>
        </div>
      ) : (
        <div className="card card-flush">
          <table className="tbl tbl-clients">
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th scope="col" className="num">
                  Visitas
                </th>
                <th scope="col" className="num">
                  Gasto total
                </th>
                <th scope="col">Última visita</th>
                <th scope="col">Próximo horário</th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.phone}>
                  <th scope="row">
                    <span className="cli-name">{r.name}</span>
                    <span className="cli-phone">{r.phone}</span>
                    {r.missed > 0 && (
                      <span className="cli-miss">
                        {r.missed} {r.missed === 1 ? 'falta' : 'faltas'}
                      </span>
                    )}
                  </th>
                  <td className="num" data-label="Visitas">
                    {r.visits}
                  </td>
                  <td className="num" data-label="Gasto">
                    {brl(r.spent)}
                  </td>
                  <td data-label="Última">{r.last ? shortDate(r.last) : '—'}</td>
                  <td data-label="Próximo">{r.next ? `${shortDate(r.next.slice(0, 10))}, ${r.next.slice(11)}` : '—'}</td>
                  <td className="cli-act">
                    <a
                      className="icon-btn"
                      href={whatsappLink(`Olá, ${r.name.split(' ')[0]}! Aqui é da Barbearia Seu Zé.`, waNumber(r.phone))}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`WhatsApp de ${r.name}`}
                    >
                      <MessageCircle size={18} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
