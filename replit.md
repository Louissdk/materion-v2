# MATERION ERP

Sistema ERP industrial em pt-BR para empresas de manufatura — controle de compras (OCCs), fornecedores, materiais com CODv2, almoxarifado por setores, orçamentos, pedidos de fábrica, portal do fornecedor tokenizado e financeiro.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/materion run dev` — run the frontend (port 20947)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `JWT_SECRET`, `FORNECEDOR_JWT_SECRET`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + Tailwind CSS + shadcn/ui + wouter routing
- API: Express 5 (port 8080, proxied via /api)
- DB: PostgreSQL + Drizzle ORM
- Auth: Custom JWT in localStorage (key: `materion_token`)
- Charts: Recharts
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/materion/` — React+Vite frontend
  - `src/pages/` — all page components (dashboard, occs, fornecedores, materiais, almoxarifado, orcamentos, pedidos, portal, financeiro, usuarios)
  - `src/components/layout/AppLayout.tsx` — sidebar layout with dark nav
  - `src/lib/api.ts` — axios instance with JWT interceptor + helper formatters
- `artifacts/api-server/` — Express 5 API server
  - `src/routes/` — all route handlers (auth, usuarios, dashboard, occs, fornecedores, materiais, almoxarifado, movimentacao, consumo, orcamentos, pedidos, portal, financeiro, cnpj, templates)
  - `src/lib/auth.ts` — JWT sign/verify/middleware
  - `src/lib/numero.ts` — auto-number generators (OCC, orçamento, pedido)
- `lib/db/` — Drizzle ORM schema + client
  - `src/schema/` — 12 schema files (usuarios, fornecedores, setores, materiais, occs, movimentacoes, estoque, consumo, orcamentos, pedidos, portal, templates)

## Architecture decisions

- Auth is custom JWT (not Replit Auth) to allow both internal users and tokenized supplier portal access
- Supplier portal uses separate token generation (`gerarTokenPortal`) — no JWT, just a random 32-char token
- Stock levels updated directly on `materiais.estoque_atual` on each movimentação POST
- OCCs auto-number as `OCC-YYYY-NNNN`, orçamentos as `ORC-YYYY-NNNN`, pedidos as `PF-YYYY-NNNN`
- CODv2 is a user-defined material code (e.g. `EL-001`) stored separately from the DB `id`
- Financial calendar is derived from `occ_pagamentos` table linked to OCCs

## Product

- **Dashboard** — KPIs em tempo real: OCCs abertas, materiais críticos, pagamentos vencendo, fornecedores ativos; gráfico de gastos 6 meses; alertas automáticos
- **OCCs** — Ordens de compra com status workflow (Rascunho→Finalizada), itens, timeline, pagamentos
- **Fornecedores** — Cadastro completo com busca automática de CNPJ via BrasilAPI
- **Materiais** — Catálogo com CODv2, controle de estoque mínimo, alertas críticos
- **Almoxarifado** — Setores (ALM-CENTRAL, DEP-ELET, DEP-HID, FERR, EPI), movimentações de entrada/saída/consumo/transferência
- **Orçamentos** — Cotações com possibilidade de gerar OCC aprovada
- **Pedidos de Fábrica** — Requisições internas com workflow de aprovação
- **Portal do Fornecedor** — Links tokenizados para cotação/resposta sem login
- **Financeiro** — Calendário de pagamentos por mês, projeção anual, marcação de pagos
- **Usuários** — CRUD de usuários com perfis (Admin, Gestor, Comprador, Almoxarife, etc.)

## User preferences

- Sistema em pt-BR (português brasileiro)
- Admin seed: username=Henrique, senha=777x333, perfil=Admin
- Setores padrão: ALM-CENTRAL, DEP-ELET, DEP-HID, FERR, EPI

## Gotchas

- Express 5 types `req.params` as `Record<string, string | string[]>` — use `String(req.params["id"] ?? "")` or `parseInt(String(...))` for route params
- `lib/db` must be rebuilt (`pnpm run typecheck:libs`) before typechecking api-server after schema changes
- Frontend axios instance is in `artifacts/materion/src/lib/api.ts` — all pages should import from `@/lib/api`, NOT from `@workspace/api-client-react` generated hooks (the generated hooks use a different customFetch and may conflict)
- CSS warning `@import must precede all other statements` in globals.css is harmless (Google Fonts import order)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- DB schema source of truth: `lib/db/src/schema/`
- API routes index: `artifacts/api-server/src/routes/index.ts`
- Frontend routing: `artifacts/materion/src/App.tsx`
