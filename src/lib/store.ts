/**
 * Armazenamento dos agendamentos.
 *
 * MODO DEMONSTRAÇÃO: os dados ficam no localStorage do navegador e começam com
 * agendamentos de exemplo. A interface (funções async) foi pensada para ser
 * trocada por um banco real (ex.: Supabase) sem mudar as telas.
 */
import { useSyncExternalStore } from 'react'
import { barbers, serviceById, services } from './data'
import { addDays, slotsFor, toKey, toMin, todayKey } from './dates'

export type Status = 'agendado' | 'confirmado' | 'concluido' | 'cancelado' | 'faltou'

export type Booking = {
  id: string
  date: string // YYYY-MM-DD
  time: string // HH:mm
  serviceId: string
  barberId: string
  client: string
  phone: string
  status: Status
  createdAt: number
  source: 'site' | 'balcao'
}

const KEY = 'seuze:bookings:v1'

const firstNames = ['Carlos', 'Rafael', 'Bruno', 'Thiago', 'André', 'Lucas', 'Felipe', 'Diego', 'Marcelo', 'Rodrigo', 'Gustavo', 'Paulo', 'Vinícius', 'Leandro', 'Fábio', 'Igor', 'Renato', 'Caio', 'Júlio', 'Pedro']
const lastNames = ['Souza', 'Lima', 'Ferreira', 'Costa', 'Almeida', 'Ribeiro', 'Carvalho', 'Gomes', 'Martins', 'Rocha']

/** PRNG determinístico para a demo sempre parecer a mesma. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function seed(): Booking[] {
  const r = rng(1987)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const clients = Array.from({ length: 34 }, () => ({
    client: `${pick(firstNames)} ${pick(lastNames)}`,
    phone: `(21) 9${Math.floor(1000 + r() * 8999)}-${Math.floor(1000 + r() * 8999)}`,
  }))
  const out: Booking[] = []
  const today = new Date()
  const now = today.getHours() * 60 + today.getMinutes()
  for (let d = -20; d <= 10; d++) {
    const key = toKey(addDays(today, d))
    const slots = slotsFor(key)
    if (!slots.length) continue
    for (const b of barbers) {
      for (const t of slots) {
        const busy = d < 0 ? 0.62 : d === 0 ? 0.55 : Math.max(0.12, 0.5 - d * 0.04)
        if (r() > busy) continue
        const svc = r() < 0.4 ? 'corte' : pick(services).id
        // serviços de 60 min ocupam o slot seguinte: evita sobreposição
        const mins = serviceById(svc).minutes
        if (toMin(t) + mins > toMin(slots[slots.length - 1]) + 30) continue
        if (out.some((x) => x.date === key && x.barberId === b.id && overlaps(x, t, mins))) continue
        const c = pick(clients)
        let status: Status = 'agendado'
        const past = d < 0 || (d === 0 && toMin(t) + 30 <= now)
        if (past) status = r() < 0.86 ? 'concluido' : r() < 0.5 ? 'faltou' : 'cancelado'
        else if (r() < 0.5) status = 'confirmado'
        out.push({
          id: `seed-${key}-${b.id}-${t}`,
          date: key,
          time: t,
          serviceId: svc,
          barberId: b.id,
          client: c.client,
          phone: c.phone,
          status,
          createdAt: Date.now() - (20 - d) * 86400000,
          source: r() < 0.7 ? 'site' : 'balcao',
        })
      }
    }
  }
  return out
}

/** true se um agendamento existente ocupa o horário t. */
export function overlaps(b: Booking, t: string, minutes = 30) {
  const start = toMin(b.time)
  const end = start + serviceById(b.serviceId).minutes
  const s = toMin(t)
  return s < end && s + minutes > start
}

let cache: Booking[] | null = null
const listeners = new Set<() => void>()

function load(): Booking[] {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(KEY)
    cache = raw ? (JSON.parse(raw) as Booking[]) : seed()
    if (!raw) localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    cache = seed()
  }
  return cache
}

function save(next: Booking[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* armazenamento cheio ou bloqueado: segue só em memória */
  }
  listeners.forEach((l) => l())
}

// outra aba (ex.: site aberto ao lado do painel) mudou os dados
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      cache = null
      listeners.forEach((l) => l())
    }
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useBookings() {
  return useSyncExternalStore(subscribe, load, load)
}

const wait = (ms = 450) => new Promise((r) => setTimeout(r, ms))

export function isTaken(date: string, barberId: string, time: string, minutes: number) {
  return load().some(
    (b) => b.date === date && b.barberId === barberId && b.status !== 'cancelado' && overlaps(b, time, minutes),
  )
}

/** Horários livres de um barbeiro ('any' = qualquer um) numa data, para um serviço. */
export function freeSlots(date: string, barberId: string, serviceId: string) {
  const minutes = serviceById(serviceId).minutes
  const slots = slotsFor(date)
  const close = slots.length ? toMin(slots[slots.length - 1]) + 30 : 0
  const now = new Date()
  const nowMin = date === todayKey() ? now.getHours() * 60 + now.getMinutes() + 30 : -1
  const ids = barberId === 'any' ? barbers.map((b) => b.id) : [barberId]
  return slots.filter(
    (t) => toMin(t) > nowMin && toMin(t) + minutes <= close && ids.some((id) => !isTaken(date, id, t, minutes)),
  )
}

export async function createBooking(input: Omit<Booking, 'id' | 'createdAt' | 'status'>) {
  await wait()
  const minutes = serviceById(input.serviceId).minutes
  let barberId = input.barberId
  if (barberId === 'any') {
    const free = barbers.find((b) => !isTaken(input.date, b.id, input.time, minutes))
    if (!free) throw new Error('Esse horário acabou de ser ocupado. Escolha outro, por favor.')
    barberId = free.id
  } else if (isTaken(input.date, barberId, input.time, minutes)) {
    throw new Error('Esse horário acabou de ser ocupado. Escolha outro, por favor.')
  }
  const booking: Booking = {
    ...input,
    barberId,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    status: 'agendado',
  }
  save([...load(), booking])
  return booking
}

export async function updateStatus(id: string, status: Status) {
  await wait(200)
  save(load().map((b) => (b.id === id ? { ...b, status } : b)))
}

export function resetDemo() {
  save(seed())
}
