# Barbearia Seu Zé

Site de uma barbearia de bairro (fictícia, no Méier, Rio de Janeiro) com **agendamento online** e um **painel do barbeiro** para gerenciar a agenda.

Projeto de portfólio de [Gabriel Oliveira](https://github.com/GabrielVeneza).

## O que tem

**Site** (`/`)
- Status "aberto agora / abre às…" calculado pelo horário de funcionamento
- Tabela de preços, equipe, horários e contato via WhatsApp
- Agendamento em 5 passos: serviço → barbeiro (ou "tanto faz") → dia → horário → dados
- Horários livres calculados na hora, respeitando serviços de 60 min e o fechamento da casa

**Painel** (`/painel`, login de demonstração já preenchido)
- **Agenda**: grade do dia por barbeiro, linha do "agora", status (agendado, confirmado, concluído, faltou, cancelado), mensagem pronta no WhatsApp do cliente e agendamento de balcão
- **Resumo**: faturamento e atendimentos dos últimos 7 dias, ticket médio, taxa de faltas e serviços mais pedidos
- **Clientes**: histórico agregado por telefone, com busca por nome ou número

## Modo demonstração

Os dados ficam no `localStorage` do navegador e começam com agendamentos de exemplo gerados de forma determinística. Site e painel abertos em abas diferentes se atualizam sozinhos. A camada de dados (`src/lib/store.ts`) expõe funções assíncronas, pensadas para trocar por um banco real (ex.: Supabase) sem mexer nas telas.

## Stack

React 19 · TypeScript · Vite · React Router · lucide-react

```bash
npm install
npm run dev
```
