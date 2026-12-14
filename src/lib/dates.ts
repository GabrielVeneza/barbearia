import { hours, SLOT_MINUTES } from './data'

/** Datas sempre como 'YYYY-MM-DD' no fuso local. */
export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const todayKey = () => toKey(new Date())

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const toTime = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

export function slotsFor(dateKey: string): string[] {
  const h = hours[fromKey(dateKey).getDay()]
  if (!h) return []
  const out: string[] = []
  for (let m = toMin(h[0]); m < toMin(h[1]); m += SLOT_MINUTES) out.push(toTime(m))
  return out
}

export const isOpen = (dateKey: string) => hours[fromKey(dateKey).getDay()] !== null

const fmtLong = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const fmtShort = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })

export const longDate = (k: string) => fmtLong.format(fromKey(k))
export const shortDate = (k: string) => fmtShort.format(fromKey(k)).replace('.', '')
