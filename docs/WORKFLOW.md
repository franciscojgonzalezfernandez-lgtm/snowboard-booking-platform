# WORKFLOW — Snowboard Booking Platform

Workflow operativo para implementar features con un agente (Claude Code u otro). Léelo al inicio de cada sesión.

**Fuente de verdad del scope:** [`FEATURES.md`](./FEATURES.md). Sin ticket, no se escribe código.

### Qué NO vive aquí

- **Stack + arquitectura + ADRs** → [`Architecture.md`](./Architecture.md).
- **Producto + negocio + sprints + bloqueantes** → [`PRD.md`](./PRD.md).
- **Convenciones de código + naming + git ritual + design rules** → [`../CLAUDE.md`](../CLAUDE.md).
- **Scope por ticket + AC binarios** → [`FEATURES.md`](./FEATURES.md).

WORKFLOW solo cubre: quién decide qué, el loop por feature, tests y repriorización.

---

## Loop por feature (lo lleva el agente de punta a punta)

El owner da el objetivo (en cualquier idioma) y toma las decisiones que son suyas. El agente es dueño del resto del loop y decide él mismo cuándo delegar. Ya no hay una tabla fija de subagentes por fase (retirada el 2026-12-08: la orquestación del agente funcionaba mejor que el reparto manual de roles).

| Paso | Qué hace el agente |
|---|---|
| 1. Ticket | Busca el siguiente F-number libre (`origin/main` + PRs abiertas + ramas remotas) y escribe el ticket en `FEATURES.md` con AC binarios. |
| 2. Plan | Lee el código (`graphify query` primero), elige el diseño y para a preguntar solo si hay una decisión del owner (ver abajo). |
| 3. Build | Worktree por ticket, código, migración, tests. |
| 4. Verify | Vitest, Playwright y, cuando aplica, contra la BD `dev` o el navegador real. Reporta los resultados tal cual, fallos incluidos. |
| 5. Review | `/code-review` sobre el diff; `security-review` obligatorio si toca dinero, auth, webhooks o cron; `impeccable` si toca UI. |
| 6. Ship | Commit (`Qué/Por qué/Cómo verificar/Refs`) + push + PR. PR abierta = ticket hecho. |

### Delegación (criterio del agente)
- Por defecto, trabajo inline: lo que se resuelve con unas pocas lecturas o edits no se delega.
- Subagentes para búsquedas amplias o comprobaciones independientes cuyo resultado vuelve al mismo turno.
- Sesiones paralelas para tickets independientes (cada una con su worktree y su PR).
- Workflows multi-agente solo si el owner lo pide explícitamente (son caros).

### Decisiones del owner (el agente pregunta, no asume)
- **Merge a `main`** y cualquier operación sobre la BD de producción.
- Precios, dinero, políticas de cancelación/créditos y cualquier cambio de negocio.
- Cambios de stack o de convenciones (`CLAUDE.md`): son su propio ticket, nunca efecto lateral de otro.

---

## Ritual de git

Worktree por ticket, commits descriptivos con body `Qué/Por qué/Cómo verificar/Refs`, push + `gh pr create` antes de marcar `done`. Spec completa en [`../CLAUDE.md`](../CLAUDE.md) §"Git workflow". Esa es la fuente de verdad — no duplicar aquí para evitar drift.

Sin PR abierta, el ticket **no está done**, aunque el código funcione localmente.

---

## Playwright per-feature (Sprint 1 en adelante)

Todo ticket de Sprint ≥1 que toque UI o endpoint público debe:

- Incluir AC explícito: "Playwright test cubre [escenario]".
- Crear `e2e/[ticket-id].spec.ts` que corre verde en CI antes de marcar `done`.
- Si no toca UI/endpoint (lib pura, refactor interno) → Vitest basta; declarar en el ticket.

Fixtures: branch Neon dedicada (default `playwright`) con `prisma/seed.ts` recargado entre suites — decidido en F-022.

### Cómo correr la suite en local (F-126)

**CI sólo corre `e2e/smoke.spec.ts`.** El resto de specs se ejecutan a mano, así que se pudren en silencio si nadie los mira — pasó con `f-032-home-locales` (asertaba un titular que F-092 había reescrito) y con `f-076-admin` (dejaba bloques de disponibilidad huérfanos que rompían el run siguiente). Al tocar una zona, corre sus specs.

```bash
BETTER_AUTH_URL=http://localhost:3000 npm run dev   # en otra terminal
npx playwright test e2e/f-0XX-*.spec.ts --workers=1
```

- **`--workers=1` para specs que escriben en la BD** (auth, admin, instructor, funnel). Todos apuntan a la **misma** branch de Neon, así que dos workers mutando las mismas filas se pisan; además saturan la compilación on-demand de `next dev` y los signups empiezan a dar timeout. Los specs de sólo lectura sí toleran el `fullyParallel` del config.
- **`BETTER_AUTH_URL` debe coincidir con el puerto**: `.env.local` (que apunta a la rama Neon `dev`) trae `http://localhost:3000`. Si levantas el server en otro puerto, sobreescríbelo; si no, Better Auth rechaza el origin (`Invalid origin`) y cualquier paso de signup se queda colgado.
- Un spec que crea estado global (abrir un día, crear instructores) **debe limpiarlo por fecha o id, no por prefijo de email** — el modo "All" del admin abre el día para *todos* los instructores activos, seed incluidos.

---

## Memoria de features y repriorización

**Dos artefactos, roles distintos:**

- `docs/FEATURES.md` (versionado): backlog vivo, tickets con AC binarios. Ver formato en su cabecera.
- Auto-memoria del agente (`~/.claude/projects/.../memory/`): solo lo *no derivable* del repo. Decisiones de negocio, preferencias del owner, blockers externos con fecha. NUNCA duplicar el backlog ahí.

### Formato de ticket (resumen)

```md
## F-XXX — Título
- Sprint: N · Estado: backlog|in-progress|review|done|blocked · Prioridad: P0|P1|P2
- Depende de: F-AAA, F-BBB
- AC:
  - [ ] Criterio binario 1
  - [ ] Playwright cubre escenario X (si aplica)
- Decisiones pendientes: ...
- Notas: PRD §X.Y | Architecture §A.B
```

### Ritual de repriorización

- **Cuándo:** inicio de sesión + fin de sprint.
- **Cómo (el agente, inline):**
  1. Leer `FEATURES.md`.
  2. Marcar `done` los cerrados.
  3. Revisar `blocked` — ¿desbloqueable hoy?
  4. P0 restante vs. capacidad de la sesión.
  5. Cambios de prioridad: commit en el mismo PR del trabajo, no aislado.
- **A auto-memoria:** decisiones de negocio nuevas, preferencias del owner confirmadas, blockers externos con fecha.

---

## Skills activos

**Diseño + testing:**
- `impeccable` — visual review (marketing + booking + dashboard).
- `playwright-skill` — E2E + visual review loop.

**Engineering experts (Next.js 15 + Prisma + i18n):**
- `vercel-react-best-practices` — React/Next perf base.
- `nextjs-app-router-patterns` — RSC, streaming, Server Actions.
- `mastering-typescript` — strict-mode TS, conditional/mapped types.
- `prisma-database-setup`, `prisma-client-api`, `prisma-postgres` — schema, queries, Neon ops.
- `next-intl-add-language` — locale `en|de|es` + slug translations.

**QA + performance:**
- `playwright-core`, `webapp-testing` — tácticas Playwright + testing de app local.
- `booking-platform-perf` — Web Vitals auditor (LCP <2.5s, CLS <0.1, availability p95 <500ms, home JS <200KB).

**Payments + workflow (project-local `.claude/skills/`):**
- `stripe-best-practices`, `upgrade-stripe` — cualquier cambio Stripe.
- `shadcn` — primitives UI.
- `worktrees` — ciclo de vida de worktrees por ticket (crear vía helper, env, cleanup post-merge).

Skills instalados global pero NO auto-activos aquí: `huashu-design`, `taste`, `ui-ux-pro-max`, `design-taste-frontend`, `high-end-visual-design`, `imagegen-frontend-*`. Invocar explícitamente cuando se necesiten. Fuente de verdad del inventario: `CLAUDE.md` §"Skills active in this project".

---

## Antes de cada PR a `main`

- [ ] Branch es `f-XXX-kebab-slug` cortada desde `main` actualizado — no piggyback sobre branch de ticket previo.
- [ ] PR abierta contra `main` con título `feat(f-XXX): <título>` (o `chore(f-XXX): …`).
- [ ] Tests verdes en CI (lint + typecheck + vitest + playwright smoke).
- [ ] `/code-review` pasado sobre el diff.
- [ ] Si toca UI: review con skill `impeccable`.
- [ ] Si toca auth/pagos/webhooks/cron: review con skill `security-review`.
- [ ] Ticket en `FEATURES.md` actualizado a `done` (o `review`).
- [ ] Auto-memoria actualizada si surgieron preferencias/decisiones nuevas.
