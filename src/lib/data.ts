/** Dados fixos da barbearia (fictícia). */

export const shop = {
  name: 'Barbearia Seu Zé',
  since: 1987,
  neighborhood: 'Méier',
  city: 'Rio de Janeiro',
  address: 'Rua fictícia, 87 · Méier, Rio de Janeiro',
  /** TODO: número da barbearia (DDI+DDD+número). Vazio = abre o WhatsApp sem destinatário. */
  whatsapp: '',
  portfolio: 'https://github.com/GabrielVeneza',
}

export type Service = { id: string; name: string; description: string; price: number; minutes: number }

export const services: Service[] = [
  { id: 'corte', name: 'Corte', description: 'Tesoura ou máquina, lavagem e finalização.', price: 45, minutes: 30 },
  { id: 'barba', name: 'Barba com toalha quente', description: 'Navalha, toalha quente e óleo de barba.', price: 35, minutes: 30 },
  { id: 'combo', name: 'Corte + barba', description: 'O serviço completo, com tempo para conversar.', price: 70, minutes: 60 },
  { id: 'degrade', name: 'Degradê na navalha', description: 'Acabamento na navalha e pezinho alinhado.', price: 50, minutes: 30 },
  { id: 'infantil', name: 'Corte infantil', description: 'Até 10 anos, com paciência de avô.', price: 35, minutes: 30 },
  { id: 'pezinho', name: 'Pezinho e sobrancelha', description: 'Manutenção rápida entre um corte e outro.', price: 20, minutes: 30 },
]

/** photo: caminho em /public (ex.: '/fotos/ze.jpg'). Vazio = placeholder em duotom. */
export type Barber = { id: string; name: string; role: string; initials: string; color: string; photo?: string }

export const barbers: Barber[] = [
  { id: 'ze', name: 'Seu Zé', role: 'Fundador · navalha clássica', initials: 'SZ', color: 'var(--c-blue)' },
  { id: 'marquinhos', name: 'Marquinhos', role: 'Degradê e desenhos', initials: 'MQ', color: 'var(--c-red)' },
  { id: 'dudu', name: 'Dudu', role: 'Barba e corte infantil', initials: 'DU', color: 'var(--c-green)' },
]

/**
 * Fotos da casa. Coloque os arquivos em /public/fotos e preencha src.
 * credit: fotos de bancos públicos com licença que pede atribuição (aparece no rodapé).
 */
export type Credit = { author: string; license: string; licenseUrl: string; source: string }

export const gallery: { src?: string; caption: string; credit?: Credit }[] = [
  {
    src: '/fotos/cadeira.webp',
    caption: 'A cadeira de couro, desde 1987',
    credit: {
      author: 'Kgbo',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Barber_Bros_Co,_Isle_of_Capri,_Queensland_05.jpg',
    },
  },
  {
    src: '/fotos/navalha.webp',
    caption: 'Navalha, pincel e toalha quente',
    credit: {
      author: 'Toxophilus',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Straight_razor.jpg',
    },
  },
  {
    src: '/fotos/esquina.webp',
    caption: 'A esquina da casa, no Méier',
    credit: {
      author: 'Mike Peel',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Around_Paraty,_Brazil_2018_319.jpg',
    },
  },
]

/** Horário de funcionamento por dia da semana (0 = domingo). null = fechado. */
export const hours: Record<number, [string, string] | null> = {
  0: null,
  1: null,
  2: ['09:00', '19:00'],
  3: ['09:00', '19:00'],
  4: ['09:00', '19:00'],
  5: ['09:00', '20:00'],
  6: ['08:00', '17:00'],
}

export const weekdayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export const SLOT_MINUTES = 30

export const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const serviceById = (id: string) => services.find((s) => s.id === id)!
export const barberById = (id: string) => barbers.find((b) => b.id === id)!

export function whatsappLink(text: string, phone = shop.whatsapp) {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
