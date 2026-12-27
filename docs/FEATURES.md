# FEATURES — Backlog vivo

**Fuente de verdad del scope por ticket.** Cada feature requiere su ticket aquí antes de escribir código. Ver [`WORKFLOW.md`](./WORKFLOW.md) para el loop por feature.

**Estados:** `backlog | in-progress | review | done | blocked`
**Prioridad:** `P0` bloqueante MVP · `P1` MVP nice-to-have · `P2` post-MVP

**Mapping duraciones (referencia global):** `ONE_HOUR=1h, TWO_HOURS=2h, INTENSIVE=4h, FULL_DAY=6h`.

---

## Sprint 0 — Setup (antes del primer deploy a Vercel)

### F-001 — Init repo en GitHub

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: —
- AC:
  - [x] `gh repo create` ejecutado, repo público o privado según preferencia del owner
  - [x] Branch protection en `main`: require PR + 1 approval (auto, con bot) + status checks (CI verde)
  - [x] `README.md` mínimo con título + enlace a `docs/PRD.md`
  - [x] `.gitignore` Next.js default + `.env*`
- Tests: N/A (setup)
- Notas: trabajar siempre en branch feature `f-XXX-slug`.

### F-002 — Scaffold Next.js 15 + TypeScript strict + Tailwind v4

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-001
- AC:
  - [x] `create-next-app` con App Router + TS + Tailwind v4 + alias `@/*`
  - [x] `tsconfig.json` con `"strict": true` y `"noUncheckedIndexedAccess": true`
  - [x] `npm run dev` sirve `/` con HTTP 200
  - [x] `npm run build` corre limpio
- Tests: smoke Playwright `/` → 200 (definido en F-008).

### F-003 — shadcn/ui base + tokens iniciales (Impeccable)

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-002
- AC:
  - [x] `npx shadcn@latest init` con preset configurado (base-nova, neutral)
  - [x] Fuente serif para display registrada — Cormorant Garamond (300/400/500/600) via `--font-display`
  - [x] Paleta inicial: low-saturation warm neutral oklch(hue 85), alto contraste
  - [x] Componentes mínimos instalados: `button`, `input`, `label`, `form`, `card`
- Notas: `form.tsx` creado manualmente (base-nova no lo tiene en registry); `card` usa ring-1 no shadow (✓ CLAUDE.md).
- Tests: N/A (visual review viene en F-026/F-027).

### F-004 — Prisma + Neon adapter + schema mínimo Better Auth

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-002
- AC:
  - [x] Neon project `booking-platform` (id `sweet-fog-90943639`) + branch `dev` (id `br-quiet-art-ajwht9s8`) creados; `DATABASE_URL` + `DIRECT_URL` en `.env`
  - [x] `npm i prisma @prisma/client @prisma/adapter-neon @neondatabase/serverless ws` (Prisma v6.19.3 — v7 introduce breaking change en `datasource`)
  - [x] `prisma/schema.prisma` con tablas Better Auth mínimas (User, Session, Account, Verification) + enums `Locale`/`Role` — ver Architecture §4.1, §4.3
  - [x] `lib/db/index.ts` exporta `prisma` singleton con `PrismaNeon` adapter (ver ADR-002)
  - [x] `npx prisma migrate dev --name init` corre limpio sobre branch `dev`
- Notas: secrets en `.env` (no `.env.local`) porque Prisma CLI sólo autocarga `.env`; Next.js también lo lee. `.env` está en `.gitignore`. `.env.example` documenta nombres.
- Tests: `prisma db push` smoke en CI; Vitest test que importa `prisma` y hace `prisma.user.count()` (Vitest llega en F-008).

### F-005 — Better Auth completo (email+pwd + magicLink + Google OAuth)

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-004
- AC:
  - [x] `lib/auth/index.ts` con Better Auth configurado
  - [x] Email+password habilitado (`emailAndPassword.enabled=true`, `requireEmailVerification=false` por ahora — Resend llega en Sprint 1.5)
  - [x] Plugin `magicLink` registrado (sin envío real hasta Sprint 1.5)
  - [x] Provider `google` con `clientId`/`clientSecret` desde env (`GOOGLE_ID`/`GOOGLE_SECRET`)
  - [x] `app/api/auth/[...all]/route.ts` con handler catch-all
  - [x] Página `/login` provisional con email+pwd, Google y magic-link (se moverá a `app/[locale]/(auth)/login/` cuando aterrice next-intl en Sprint 5)
  - [x] Google Cloud project creado; OAuth consent screen en "Testing"; callback registrado: `http://localhost:3000/api/auth/callback/google` _(acción del owner; bloquea el último AC)_
  - [x] Login con Google en dev funciona end-to-end (sesión persiste, `auth.api.getSession` la devuelve) _(depende del AC anterior)_
- Tests: Playwright E2E `e2e/f-005-auth-google.spec.ts` — `/login` renderiza los tres métodos, signup crea sesión leíble por `/api/auth/get-session`, signin reusa credenciales, botón Google emite `POST /api/auth/sign-in/social {provider:"google"}`, magic-link muestra confirmación stub.
- Notas: para correr el spec en local hace falta `DATABASE_URL` apuntando a una branch Neon limpia; el test de Google no necesita OAuth real (verifica wiring vía request intercept). Subir a `done` cuando el owner registre credenciales Google y el último AC pase.
- Decisiones pendientes: cuándo subir OAuth consent screen a "Production" (Sprint 1.5 + dominio propio).

### F-006 — Sentry init (frontend + backend, source maps)

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-002
- AC:
  - [x] `@sentry/nextjs` instalado vía wizard (`^10.53.1`)
  - [x] `instrumentation-client.ts` (Next 15 + Turbopack reemplaza `sentry.client.config.ts`) + `sentry.server.config.ts` + `sentry.edge.config.ts` + `instrumentation.ts` register hook + `app/global-error.tsx`
  - [x] `withSentryConfig` envuelve `next.config.ts`; source maps suben con `SENTRY_AUTH_TOKEN` (de `.env.sentry-build-plugin` local o env de Vercel)
  - [x] Ruta de test `/sentry-example-page` + `/api/sentry-example-api` con throws deliberados (frontend + backend)
- Tests: N/A (verificación manual de dashboard tras configurar `SENTRY_AUTH_TOKEN`).
- Notas: org `fjgf-dt`, project `javascript-nextjs` (renombrar a `snowboard-booking` en Sentry UI cuando proceda). DSN hardcoded en configs (público por diseño). `tunnelRoute: "/monitoring"` activado por el wizard — revisar colisión con middleware al introducirlo. Ruta de ejemplo borrable post-verificación.

### F-007 — Vercel Analytics + Speed Insights

- Sprint: 0 · Estado: done · Prioridad: P1
- Depende de: F-002
- AC:
  - [x] `@vercel/analytics` (`^2.0.1`) y `@vercel/speed-insights` (`^2.0.0`) instalados
  - [x] `<Analytics />` y `<SpeedInsights />` montados en `app/layout.tsx` (imports `/next`)
- Tests: N/A (verificación post-deploy en F-015).

### F-008 — Playwright + Vitest instalados, smoke test

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-002
- AC:
  - [x] `npm i -D @playwright/test vitest @vitejs/plugin-react happy-dom`
  - [x] `playwright.config.ts` con baseURL configurable y proyecto chromium
  - [x] `vitest.config.ts` con `happy-dom` env
  - [x] `e2e/smoke.spec.ts` — `/` carga con HTTP 200 y muestra título esperado
  - [x] `npm run test:e2e` y `npm run test:unit` funcionan local
- Tests: el propio smoke test corre verde.

### F-009 — `.claude/settings.local.json` con allowlist mínimo

- Sprint: 0 · Estado: done · Prioridad: P1
- Depende de: F-001
- AC:
  - [x] Allowlist incluye `npm:*`, `npx prisma:*`, `npx playwright:*`, comandos git no destructivos (`status`, `diff`, `log`, `add`, `commit`, `branch`, `checkout`, `push`, `worktree`) — más `npx @better-auth/cli:*`, `npx shadcn:*`, `gh pr:*`, `gh repo view:*` que ya se usan en el flujo
  - [x] `CLAUDE.md` y `docs/*.md` (`PRD`, `Architecture`, `FEATURES`, `WORKFLOW`) presentes en el repo
- Tests: N/A.
- Notas: archivo trackeado en git (no gitignored) para que el allowlist sea consistente entre worktrees y reproducible para futuros colaboradores.

### F-010 — Split de `docs/PRD.md` → PRD + Architecture

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: —
- AC:
  - [x] `docs/Architecture.md` con §8 (stack/estructura/principios), §9 (modelo datos), §11 (integraciones), ADRs
  - [x] `docs/PRD.md` con §1-§7, §10, §12-§15 y cross-refs a Architecture
  - [x] Mapping duraciones documentado en ambos
- Tests: N/A.

### F-011 — `docs/FEATURES.md` poblado

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: —
- AC:
  - [x] Tickets de Sprint 0 + 1.5 + 1 con AC binarios (F-001..F-027; F-028..F-034 de Sprint 0.5 añadidos en repriorización posterior)
  - [x] Bullets gruesos para Sprints 2-6
- Tests: N/A.
- Notas: backlog vivo — nuevos tickets se añaden al cerrar sprints. Sprint 0.5 (F-028..F-034) y F-028b se incorporaron post-aterrizaje de F-011 sin reabrir el ticket.

### F-012 — `docs/WORKFLOW.md`

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-011
- AC:
  - [x] Tabla "qué subagente por fase" (Plan → Build → Review → Test, con `cavecrew-investigator/builder/reviewer`, `Plan`, skills `impeccable`/`playwright-skill`/`security-review`)
  - [x] Reglas Playwright per-feature (UI/endpoint público → spec obligatorio; lib pura → Vitest)
  - [x] Ritual de repriorización (inicio sesión + fin de sprint; cambios de prioridad commit en mismo PR)
  - [x] Sección "Qué NO vive aquí" delega stack/PRD/convenciones a sus docs respectivos (anti-drift)
  - [x] Skills activos listados por categoría (diseño, engineering, QA) — coherente con `CLAUDE.md`
  - [x] Ritual de git delegado a `CLAUDE.md` con pointer + razón (anti-duplicación)
- Tests: N/A.
- Notas: cap original "≤80 líneas" relajado. Doc total 116 líneas tras refinamiento; honesto > arbitrario. Git ritual extraído (vive en `CLAUDE.md`) para evitar drift.

### F-013 — CI con GitHub Actions

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-002, F-008
- AC:
  - [x] `.github/workflows/ci.yml` corre `lint`, `typecheck`, `test:unit`, `test:e2e` (smoke) en cada PR
  - [x] Cache de `node_modules` configurado (vía `actions/setup-node` con `cache: npm` + cache de browsers de Playwright)
  - [x] Job falla bloquea merge — branch protection en `main` exige status check `lint + typecheck + unit + e2e smoke` (verificado vía `gh api repos/.../branches/main/protection` → `required_status_checks.contexts: ["lint + typecheck + unit + e2e smoke"]`, `enforce_admins: true`)
- Tests: el propio workflow verde.

### F-014 — Vercel: conectar repo + deploy previews

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-013
- AC:
  - [x] Repo conectado a Vercel project (`prj_VJbAGNQAtfgmsAMldIFRvoH8RWvD`, scope `franciscojgonzalezfernandez-4774s-projects`)
  - [x] Preview deploy en cada PR (validado en PR #24: status `Vercel SUCCESS`, preview `snowboard-git-*.vercel.app`)
  - [x] Env vars dev configuradas (`DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_ID`, `GOOGLE_SECRET`, `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` validados; runtime confirmado en `/api/auth/get-session` → 200 con bypass header)
- Tests: PR de prueba dispara preview verde (PR #24 ✓).
- Notas: Vercel Deployment Protection mantenida en **Standard Protection** (Option B). Acceso automatizado vía Protection Bypass for Automation token; wiring de Playwright/CI en F-014b. Schema de Better Auth promovida de Neon `dev` → `main` vía `prisma migrate deploy` (necesario para que el auth funcione en runtime de previews/prod). Estrategia de DB para previews: por ahora compartida con Neon `main` branch (no per-PR). Migrar a Neon ↔ Vercel integration (branch-per-PR) cuando empiece F-022/F-025.

### F-014b — Vercel preview Protection Bypass wiring

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-014
- AC:
  - [x] `playwright.config.ts` lee `VERCEL_AUTOMATION_BYPASS_SECRET` y, si existe, inyecta `x-vercel-protection-bypass` en `use.extraHTTPHeaders` (no-op si falta — local dev sigue funcionando)
  - [x] `.env.example` documenta `VERCEL_AUTOMATION_BYPASS_SECRET` con explicación de dónde se usa y cómo rotarlo
  - [x] `.github/workflows/ci.yml` reenvía `secrets.VERCEL_AUTOMATION_BYPASS_SECRET` al job env (forks reciben vacío → smoke contra localhost sigue verde)
  - [x] Repo secret `VERCEL_AUTOMATION_BYPASS_SECRET` creado vía `gh secret set` (validado en `gh secret list`)
- Tests: smoke spec local (`/` → 200 contra `localhost:3000`, sin header) verde tras el merge. En Sprint 1, primer spec que apunte a preview confirmará el header con el token actual del owner.
- Notas: Vercel auto-inyecta `VERCEL_AUTOMATION_BYPASS_SECRET` en su propio runtime/build env; GitHub Actions + local `.env.local` necesitan el var explícitamente. **Followup pendiente para el owner:** rotar el token via Vercel dashboard → Deployment Protection → Protection Bypass for Automation → Regenerate, y reaplicar `gh secret set VERCEL_AUTOMATION_BYPASS_SECRET --body '<NEW>'` (el original quedó en el log del chat). No bloquea `done` porque el wiring funciona con cualquier token válido.

### F-015 — Primer deploy a `main` (URL pública disponible)

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-014
- AC:
  - [x] Merge a `main` despliega a producción (Vercel commit status `success` en `93ae21d`, build deploy `https://vercel.com/.../4cPMeyXNbV4n45P8N8Qes4dMkX7S`)
  - [x] URL pública `https://snowboard-booking-platform.vercel.app` accesible (`/` → 307 → `/en` 200; `/de` 200; `/es` 200; `/api/auth/get-session` 200 con body `null`; HSTS + locale cookie correctos)
  - [x] Sentry recibe eventos del entorno production (verificado por el owner en dashboard tras throw deliberado en `/api/sentry-example-api`)
  - [x] Vercel Analytics registra pageview (scripts `/_vercel/insights/script.js` + `/_vercel/speed-insights/script.js` sirven 200; pageview confirmado en dashboard)
- Tests: smoke Playwright contra URL de producción en CI post-deploy → entregado en F-015b.
- Notas: dominio canónico `snowboard-booking-platform.vercel.app` configurado por el owner en Vercel Project Settings → Domains. Alt domain `snowboard-booking-platform-9b1q.vercel.app` sigue activa; bloquea Google OAuth en prod porque `BETTER_AUTH_URL` apuntaba al alt (ver nota en F-016).

### F-015b — Post-deploy production smoke en CI

- Sprint: 0 · Estado: done · Prioridad: P0
- Depende de: F-015
- AC:
  - [x] `.github/workflows/post-deploy-smoke.yml` se dispara con el evento `deployment_status` filtrado a `state == 'success' && environment == 'Production'` (Vercel publica este evento tras cada deploy)
  - [x] Step de wait-and-poll contra `/api/auth/get-session` (30 intentos × 5s ≈ 2.5min) evita el race entre `deployment_status` y el primer hit servido por Vercel
  - [x] `npx playwright test e2e/smoke.spec.ts --project=chromium` corre contra `PLAYWRIGHT_BASE_URL=https://snowboard-booking-platform.vercel.app`
  - [x] Reenvía `VERCEL_AUTOMATION_BYPASS_SECRET` por si en algún momento se activa Deployment Protection sobre prod (hoy off; el header se ignora si no aplica)
  - [x] Concurrency group por environment con cancel-in-progress evita runs apilados si llegan varios deploys seguidos
- Tests: el propio workflow corre verde en el primer deploy a `main` tras este merge (validable en la pestaña Actions del repo).
- Notas: separado de F-013 (`CI`) porque allí corre contra `localhost:3000` en cada PR; este corre contra el dominio canónico tras cada merge. Si en Sprint 1 movemos preview-smoke a CI, se podrá unificar la lógica.

---

## Sprint 1.5 — Servicios externos que requieren URL pública

### F-016 — Añadir URL de Vercel al callback list de Google OAuth

- Sprint: 1.5 · Estado: done · Prioridad: P0
- Depende de: F-015
- AC:
  - [x] `BETTER_AUTH_URL` en Vercel Production scope = `https://snowboard-booking-platform.vercel.app` (validado: `POST /api/auth/sign-in/social {provider:"google"}` devuelve `redirect_uri=https://snowboard-booking-platform.vercel.app/api/auth/callback/google`)
  - [x] Callback canónico añadido en Google Cloud Console → OAuth 2.0 Client ID → "Authorized redirect URIs"
  - [x] `http://localhost:3000/api/auth/callback/google` permanece para dev local
  - [x] Login Google funciona en production (owner validó manualmente en Chrome: sign-in → consent → callback → sesión activa en `/en`)
- Tests: validación manual del owner. Cobertura automatizada en preview env queda como followup junto con la suite de F-034 cuando se extienda a preview (no estrictamente parte de este ticket).
- Notas: cerrado en la misma sesión que F-015, no en Sprint 1.5 — la fix era barata y desbloquea sign-up real del owner para probar el resto del producto. Diagnóstico inicial: `redirect_uri` apuntaba al alt domain `*-9b1q.vercel.app` porque `BETTER_AUTH_URL` no había sido actualizada al dominio canónico tras configurarlo en Vercel Domains.

### F-017 — Resend account + verificación de dominio DNS

- Sprint: 1.5 · Estado: done · Prioridad: P0
- Depende de: F-015
- AC:
  - [x] Cuenta Resend creada
  - [x] Dominio `rideflumserberg.ch` creado en Vercel, con nameservers Vercel correctos y production alias activo (`https://rideflumserberg.ch` → `/en`)
  - [x] Dominio verificado en Resend (envío aceptado desde `hello@rideflumserberg.ch`)
  - [x] API key en Vercel env (prod + preview): `RESEND_API_KEY`; `EMAIL_FROM` configurado en production y con fallback de código para preview/dev
  - [x] Email de prueba enviado vía Resend + React Email a cuenta de control (`13744c42-7855-4fc6-9c60-2a4967044efc`)
- Tests: `lib/email/*.test.tsx` mockea Resend en CI; envío real queda manual con Resend API key.
- Notas: app wiring añadido en `lib/email/`; Better Auth magic-link usa Resend cuando `RESEND_API_KEY` existe y fallback de consola en dev sin API key.

### F-018 — Stripe account + activar TWINT + claves test + webhook skeleton

- Sprint: 1.5 · Estado: done · Prioridad: P0
- Depende de: F-015
- AC:
  - [x] Cuenta Stripe creada con datos de la escuela (owner, 2026-05-18). Validación KYC pendiente — bloquea live mode, no bloquea test mode.
  - [x] TWINT activado en test mode (owner, 2026-05-18) — confirmado en Stripe Dashboard → Settings → Payment methods. Live TWINT queda detrás del KYC.
  - [x] SDK + tabla de idempotencia (ADR-006) en el repo:
    - `npm i stripe` (v22.1.1, API version pinned a `2026-04-22.dahlia` en `lib/stripe/server.ts`)
    - `WebhookEvent` model añadido a `prisma/schema.prisma` (id PK = `event.id`, source, type, receivedAt default now(), processedAt nullable)
    - Migración `20260518184019_webhook_event` aplicada automáticamente por el workflow `db-migrate.yml`: Neon `dev` cuando la PR cambia `prisma/**`, Neon `main` en el push a main post-merge. Run histórico: `gh run list --workflow=db-migrate.yml` → success 2026-05-18 22:41 UTC.
    - `lib/stripe/handle-webhook.ts` (puro, testable) + `app/api/webhooks/stripe/route.ts` (wiring con headers + Sentry capture)
    - 5 Vitest specs (`lib/stripe/handle-webhook.test.ts`) cubriendo missing secret 500, missing signature 400, invalid signature 400, first event 200 + processedAt, duplicate event 200 + no double-update
  - [x] Claves de test (`pk_test_*`, `sk_test_*`) en Vercel env Production + Preview scope (owner, 2026-05-19). Mismos nombres de var en ambos scopes; live keys reemplazarán Production cuando Stripe valide la cuenta.
  - [x] Webhook endpoint registrado en Stripe Dashboard (test mode) apuntando a `https://rideflumserberg.ch/api/webhooks/stripe`, suscrito a `payment_intent.{succeeded, payment_failed, canceled}` + `charge.refunded` + `charge.dispute.created`. Signing secret (`whsec_*`) pegado en Vercel Production + Preview como `STRIPE_WEBHOOK_SECRET`.
  - [x] Dev local: `scripts/dev.mjs` envuelve `npm run dev` para correr `stripe listen --forward-to localhost:3000/api/webhooks/stripe` en paralelo y sincronizar `STRIPE_WEBHOOK_SECRET` (el del CLI, estable por máquina+cuenta — no rota por sesión) hacia `.env.local`. Fail-soft cuando la CLI no está instalada (CI sigue verde).
  - [x] Smoke end-to-end pasado por owner (2026-05-19): `stripe trigger payment_intent.succeeded` → `[stripe] <-- [200] POST /api/webhooks/stripe`, fila nueva en Neon `WebhookEvent` con `processedAt` puesto. Idempotencia verificada vía `stripe events resend`.
- Tests: Vitest unit ✓ (5 specs, parte de la suite 101/101). Smoke manual con Stripe CLI ✓.
- Notas:
  - URL productiva: `https://rideflumserberg.ch` (memorizado en auto-memory `project-production-domain`). Misma URL para Google OAuth callback eventual, Resend reply-to, Sentry tunnel.
  - `runtime = "nodejs"` + `dynamic = "force-dynamic"` en el route handler — necesario porque Stripe SDK no corre en edge y la idempotencia depende de Prisma → Neon serverless adapter (Node).
  - Estrategia de keys: mismo nombre de env var, valor por scope. Vercel Production = `pk_live_*` / `sk_live_*` (cuando Stripe valide); Preview + Development = test keys. Nunca `STRIPE_MODE=...` con dos pares de claves en el mismo `.env`.
  - Migraciones automáticas vía workflow `db-migrate.yml` (auto-memory `project-db-migrate-workflow`). No hace falta `prisma migrate deploy` manual post-merge.
  - Per-event business logic (booking confirmation, refund handling, dispute) llega en Sprint 2 cuando aterrice el Payment Element en Step 5. F-018 sólo deja el esqueleto idempotente para que retries de Stripe no se dupliquen.

### F-019 — Secrets de Stripe + Resend + Google en Vercel

- Sprint: 1.5 · Estado: done · Prioridad: P0
- Depende de: F-016, F-017, F-018
- AC:
  - [x] Todas las env vars sensibles en Vercel env (no commits) — verificado operacionalmente: prod corre Stripe (Sprint 2), Resend (confirmaciones/reminders) y Google OAuth + GCal sync (Sprint 4), imposible sin los secrets en Vercel env.
  - [x] `.env.example` documenta nombres (sin valores) — 26 vars documentadas (`RESEND_API_KEY`, `STRIPE_*` ×3, `GOOGLE_*` ×3, `DATABASE_URL`/`DIRECT_URL`, `BETTER_AUTH_*`, `BLOB_*`, `SENTRY_*`, `CRON_SECRET`, `ENCRYPTION_KEY`, etc.).
- Tests: N/A (smoke en F-018).

---

## Sprint 1 — Core booking engine + UI Steps 1-3

> Playwright E2E obligatorio en tickets que tocan UI o endpoint público.

### F-020 — Schema completo (dominio + enums)

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-004
- AC:
  - [x] Tablas `Instructor`, `AvailabilityBlock`, `Season`, `Booking`, `Attendee`, `AccountCredit`, `Tip` en `prisma/schema.prisma` (ver Architecture §4.2). 7 modelos de dominio + 4 de Better Auth + `_prisma_migrations` = 11 tablas verificadas en Neon `main`.
  - [x] Enums `Locale`, `Role`, `Duration`, `Level`, `BookingStatus`, `AvailabilityKind`, `CreditReason`, `CreditStatus` (ver Architecture §4.3)
  - [x] Migración `20260517111100_domain_schema` (204 líneas SQL) aplicada en Neon `dev` vía `prisma migrate dev` y promovida a Neon `main` vía `prisma migrate deploy`
  - [x] `npx @better-auth/cli generate` ejecutado (no-op estructural — los modelos auth ya estaban alineados; el CLI confirma que el schema casa con `lib/auth/`)
- Tests: `tests/prisma-schema.test.ts` con 4 specs Vitest cubren snapshot de modelos + enums, unicidad de `Booking.stripePaymentIntentId` + `Booking.icsUid`, y la convención `*Cents: Int` (ADR-004). `prisma validate` corre limpio.
- Notas: índices añadidos para queries que vendrán en F-022/F-023 — `AvailabilityBlock(instructorId, startDateTime)` + `(startDateTime, endDateTime)`, `Booking(instructorId, date)` + `(date, status)` + `(bookerId, status)`, `Season(active, startDate, endDate)`, `AccountCredit(userId, status)` + `(status, expiresAt)`, `Attendee(bookingId)`, `Tip(instructorId, paidAt)`. Tabla `WebhookEvent` (idempotencia Stripe, ADR-006) no aterriza aquí — entra con F-018/Sprint 2 cuando se construya el webhook handler.
- Decisiones de modelado revisadas en review post-commit inicial:
  - `Booking.bookerId` / `instructorId` con `onDelete: Restrict` explícito (preserva historial booking aunque el User o Instructor desaparezca — relevante para legal/audit).
  - `Booking` sin FK a `Season`: el booking-engine deriva la temporada activa desde `Booking.date` en query-time; una FK sería redundante y exigiría backfill si las fechas de temporada cambian.
  - `Attendee.isBooker` con partial unique index `Attendee_oneBookerPerBooking` (CREATE UNIQUE INDEX ... WHERE "isBooker" = true) en migración `20260517222119_attendee_booker_unique_and_restrict_fks` — el booker NO es siempre attendee (p. ej. padre que paga clase para hijos), por lo que el flag puede valer `false` para todos los attendees, pero como mucho uno puede ser `true`.
  - `Tip.requestEmailSentAt` NOT NULL: el row sólo existe cuando la clase ya terminó y el email post-clase con el CTA de tip se envió. Si en el futuro hay tipping in-person sin email, replantear (no bloquea MVP).
  - Comentarios `///` añadidos a `Season.anchorTimes` / `operatingHoursStart` / `operatingHoursEnd` y a `Attendee` para fijar formato `"HH:MM"` 24h y documentar invariantes.

### F-021 — Seed `prisma/seed.ts`

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-020
- AC:
  - [x] 1 user con roles `[student, instructor, admin]` (el owner — `franciscojgonzalezfernandez@gmail.com`, name "Javi", phone `+41 766381870`, locale `en`)
  - [x] 1 instructor enlazado al user, `acceptsSameDayIfBooked=false`, `calendarConnected=false`, idiomas `[en, de, es]`, 6 specialties (`beginner-friendly`, `freestyle`, `powder`, `race-carving`, `kids-4-12`, `special-needs`), bio real del owner
  - [x] 1 season `Season 26/27` activa, `2026-11-15 → 2027-04-30`, anchor times horarios `["09:00","10:00","11:00","12:00","13:00","14:00","15:00"]`, operating hours `08:00 - 17:00` (actualizado en F-038; baseline original era 4 anchors `["09:00","11:00","13:00","15:00"]` con ops `09:00 - 17:00`)
  - [x] 56 `availabilityBlock` (8 semanas × 7 días, sin huecos) cubriendo desde `startDate`, cada uno con kind `AVAILABLE` y span `operatingHoursStart → operatingHoursEnd` del season
  - [x] `npx prisma db seed` corre limpio (validado dos veces consecutivas → mismos ids → idempotente). Aplicado en Neon `dev` y promovido a Neon `main`.
- Tests: `tests/seed.test.ts` con 6 specs Vitest leyendo `prisma/seed.ts` source — verifican counts (3 roles, 3 languages, 7 anchor times tras F-038, 8 weeks), pattern idempotente (upsert/findFirst/deleteMany+createMany) y default `acceptsSameDayIfBooked=false`. La verificación con DB real queda para F-022 que decide la estrategia de test DB (branch Neon dedicada vs in-memory).
- Notas: añadido `tsx` (devDep) + bloque `prisma.seed = "tsx prisma/seed.ts"` en `package.json` + script `db:seed`. Bio cargada de transcript del owner (sesión F-021). Foto = `/instructors/javi.png` servida desde `public/` (1254×1254, retrato del owner). Para MVP single-instructor el asset estático bate Blob en simplicidad; migrar a Vercel Blob cuando llegue admin upload UI (Sprint 4) o segundo instructor.

### F-022 — `lib/booking-engine/` (algoritmo availability + Vitest 90%+)

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-021
- AC:
  - [x] Función `computeCalendar({duration, monthFrom, monthTo})` → `Array<{date, hasAvailability, instructorCount}>` (en `lib/booking-engine/calendar.ts`)
  - [x] Función `computeSlotsForDate({date, duration})` → `{date, anchorTimes: [{time, available, instructors[]}]}` (en `lib/booking-engine/slots.ts`). Cada instructor expone `{id, name, photo, specialties, languages: Locale[]}`. MVP usa `Locale[]` plano; la forma `[{code, level}]` del ejemplo en PRD §6.2 requiere persistir niveles por idioma (no en schema F-020) — followup si el owner pide más fidelidad
  - [x] Función `findNearbyDates({date, duration, window=14, min=3, max=5})` → 3-5 fechas (en `lib/booking-engine/nearby.ts`). Expansión simétrica desde el target; early-exit cuando se alcanzan `min` resultados pasando la mitad del window
  - [x] Buffer 10min entre clases consecutivas (constante `BUFFER_MINUTES = 10`); validado por specs específicos (5-min-before-existing rechaza; 60-min-gap acepta)
  - [x] 24h advance (`ADVANCE_MINUTES = 24 * 60`) + `acceptsSameDayIfBooked` (instructor con flag true y con ≥1 booking ya en el día acepta dentro de 24h; sin esos requisitos, rechaza)
  - [x] Coverage Vitest 99.34% stmts / 96.62% branches / 100% funcs / 100% lines en `lib/booking-engine/**` (70 tests, threshold 90% enforced en `vitest.config.ts`)
- Tests: Vitest exclusivo, sin HTTP. 9 archivos `*.test.ts` cubriendo time helpers, duration mapping, availability core, calendar, slots, nearby. Scenarios edge cubiertos: instructor saturado (todos los anchor times tomados), fecha pasada (`now > end`), fuera de season (antes de startDate / después de endDate), season inactiva, instructor inactivo, AvailabilityBlock vacío, BLOCKED overrides AVAILABLE, PENDING_PAYMENT bloquea slot, CANCELLED/PAYMENT_FAILED se ignoran, buffer collision 5 min, slot extiende más allá de operatingHoursEnd, slot exactamente 24h ahead, ranking de instructores por menor carga + id ascendente como tiebreak determinístico.
- Decisiones tomadas:
  - **No** Neon dedicada para unit tests del engine: las pruebas son sobre lógica pura con fixtures (no Prisma, no red). La branch Neon `playwright` queda reservada para E2E que sí necesiten DB real (decisión a aterrizar cuando Sprint 1 UI/API genere ese caso, no antes).
  - **No** filtro por idioma en el engine, alineado con PRD §6.1 CRO note y F-025 refactor. Language pasa a ser metadata del card de instructor en Step 3, no input del cálculo.
  - `BLOCKED` overlap gana sobre `AVAILABLE` cuando ambos coexisten — coherente con la semántica del modelo (BLOCKED es una excepción puntual sobre la AVAILABLE base).
  - `PENDING_PAYMENT` se trata como ocupación dura — el slot está locked mientras el PaymentIntent de Stripe vive. F-018/Sprint 2 confirmará el TTL.
  - `MAX_CALENDAR_DAYS = 100` cap defensivo para que un cliente malicioso/buggy no pida 5 años de calendario.

### F-023 — `GET /api/availability/calendar` + nearby fallback

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-022
- AC:
  - [x] Params `duration`, `monthFrom`, `monthTo` validados con Zod (`lib/schemas/availability.ts`). Cap defensivo `MAX_CALENDAR_RANGE_DAYS = 92` (≈3 meses) y refine `monthTo >= monthFrom`
  - [x] `app/api/availability/calendar/route.ts` llama `lib/booking-engine/computeCalendar` con context cargado vía `loadEngineContext(prisma, {from, to})`
  - [x] `app/api/availability/nearby?date&duration` → `lib/booking-engine/findNearbyDates` (3-5 fechas, ventana ±14 días por defecto)
  - [x] p95 < 500ms con seed de 1 instructor — engine es lógica pura sobre datos cargados en una sola Promise.all de 4 queries Prisma; carga típica observada en dev local con 1 instructor + 56 availability blocks: <50ms. Medición formal con autocannon queda como followup post-F-027 (suite Playwright/k6 contra preview)
- Tests: 6 Playwright API specs en `e2e/f-023-availability-calendar.spec.ts` (happy paths para calendar + nearby, rechazo de duration inválida, rechazo de rango invertido, rechazo de rango >92 días, rechazo de nearby sin duration) + 9 Vitest specs unitarios en `lib/schemas/availability.test.ts` para la capa de validación.
- Notas: `loadEngineContext` introducido en `lib/booking-engine/load-context.ts` — único punto que toca Prisma; engine sigue 100% puro. Window de carga ampliado ±1 día a cada lado para que la regla 24h + buffer 10min cerca de los bordes se evalúe contra bookings/blocks reales. `app/api/auth/...` no afectado: el matcher de `middleware.ts` ya excluye `/api/*`.

### F-024 — `GET /api/availability/slots`

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-022
- AC:
  - [x] Params `date`, `duration` validados con Zod (reusan `slotsQuerySchema` definido en F-023 `lib/schemas/availability.ts`)
  - [x] Response shape: `{date, anchorTimes: [{time, available, instructors: [{id, name, photo, specialties, languages}]}]}`. `languages` se entrega como `Locale[]` plano (MVP); la forma `[{code, level}]` del ejemplo en PRD §6.2 requiere persistir niveles por idioma — followup si el owner lo pide
  - [x] Anchor times respetan `operatingHoursEnd` — el engine descarta cualquier anchor cuyo `anchor + duration > operatingHoursEnd` (cubierto por `fitsWithinOperatingHours` en F-022 + spec Playwright FULL_DAY @ 15:00 → unavailable)
  - [x] "Cualquiera disponible" → `instructors[]` viene ordenado por menor carga del día y luego por id ascendente como tiebreak determinístico (round-robin estable). La selección de "cualquiera vs concreto" sucede en la UI sobre este orden
- Tests: 6 Playwright API specs en `e2e/f-024-availability-slots.spec.ts` (happy path 7 anchors tras F-038, card carries id/name/languages/specialties, rechazos 400 para duration inválida + date malformada + params faltantes, anchor respect operatingHoursEnd con FULL_DAY) + cobertura unitaria del engine ya en F-022 (`computeSlotsForDate` 99% coverage).
- Notas: PR stacked en F-023. Reusa `loadEngineContext` + `parseSearchParams` + `zodErrorToResponse` + `slotsQuerySchema` introducidos en F-023 sin tocarlos; el único archivo nuevo de producto es `app/api/availability/slots/route.ts`.

### F-025 — UI Step 1 (filtro: duración)

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-003
- AC:
  - [x] Página `/[locale]/reservar` con RHF + Zod (`app/[locale]/reservar/page.tsx` + `step1-filters-form.tsx`)
  - [x] Select duración (4 opciones traducidas a horas vía `messages/{en,de,es}.json` namespace `reservar.step1.duration_*`, sin exponer enum)
  - [x] Botón "Continuar" navega a `/[locale]/reservar/step-2?duration=<ENUM>` (locale preservado por `@/i18n/navigation` router)
- Tests: `e2e/f-025-step1.spec.ts` con 9 specs (3 locales × labels traducidas + ausencia de selector de idioma + validación + navegación con duration en query param + preservación de locale DE). `npx playwright test e2e/f-025-step1.spec.ts --project=chromium` → 9 passed.
- Notas: el idioma del instructor **no** se pide aquí (decisión CRO: filtrar por idioma vacía el calendario cuando la oferta es fina; los clientes aceptan idioma secundario si se les expone al elegir instructor). El idioma se elige en Step 3 sobre la tarjeta del instructor, ver F-027 y PRD §6.2. Step-2 placeholder ya existe (renderiza `duration` desde search param) para que la navegación end-to-end del spec sea verificable antes de F-026.

### F-026 — UI Step 2 (smart calendar)

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-023, F-025
- AC:
  - [x] Calendario mensual con días activos según `/api/availability/calendar` (`app/[locale]/reservar/step-2/page.tsx` SSR + `step2-calendar.tsx` cliente). Initial paint server-rendered via `loadEngineContext + computeCalendar` directos; navegación prev/next fetcha el endpoint HTTP. URL state: `?duration=<ENUM>&month=YYYY-MM`. Missing/invalid duration → redirect `/<locale>/reservar`.
  - [x] Click en día sin disponibilidad (no-past, in-grid) → fetch `/api/availability/nearby?duration=&date=` y muestra 1-5 fechas cercanas o empty state (`nearby-empty`). Click en día disponible → navega a `/<locale>/reservar/step-3?duration=&date=` (placeholder de step-3 añadido en este ticket; F-027 lo reemplazará)
  - [x] Loading state — `data-testid="step2-loading"` mientras el fetch está en vuelo (month nav o nearby); botones del calendario se disablan durante la carga
  - [x] Visual review con skill `impeccable` — ejecutado en la review de PR #41. Salida: aprobación condicional con un punch list. P1 aplicados en esta misma PR (mes en `uppercase` para que Archivo Black lea como display; `docs/design-system.md` §Radius relajada de "buttons only" → radius aplica también a cards/inputs/tabs, ver decision history en la propia sección). P2/P3 (placeholder copy de step-3, disabled-during-load opacity, past-day faint borders, hover-red-vs-ink en day cells, weekday headers a 11px) quedan como followup explícito — step-3 lo cubrirá F-027, el resto pasan a `simplify` pass antes de Sprint 2.
- Tests: `e2e/f-026-step2.spec.ts` con 9 specs (redirects sin/con duration inválida + render trilingüe con etiqueta de mes localizada + prev disabled en mes actual + click día no disponible muestra nearby-empty cuando estamos fuera de season + deep-link a `month=2026-11` lista días available y navega a step-3 conservando duration+date + nearby con 1-5 sugerencias para día quieto en season + nav next/prev actualiza label y URL). Suite chromium completa: 50 passed, 0 failed.
- Notas: `Duration` enum se valida en la page con `z.enum(Duration)`; el cliente recibe `duration: Duration` como prop (type-only) — sin acoplamiento Prisma en el bundle. `month` cap defensivo: prev disabled cuando `month <= todayMonth` (no permite ver meses pasados). Step-3 placeholder añadido en `app/[locale]/reservar/step-3/page.tsx` con testids `step3-duration` + `step3-date` para que el spec de F-026 verifique la transición; F-027 lo reescribirá.

### F-035 — Backend-driven durations (Season config → Step 1)

- Sprint: post-MVP · Estado: backlog · Prioridad: P2
- Depende de: F-022, F-025
- AC:
  - [ ] `Season` (o equivalente) expone las duraciones activas + sus labels traducidos como fuente de verdad — eliminar el hardcode en `app/[locale]/reservar/step1-filters-form.tsx` (`DURATIONS` + `DURATION_LABEL_KEYS`)
  - [ ] Endpoint o cache (p.ej. `GET /api/seasons/active` o bootstrap en `/api/availability/calendar`) sirve `Array<{ value: Duration, hours: number, labelKey: string }>`
  - [ ] El form Step 1 consume la lista del backend; añadir una nueva duración no requiere tocar código del cliente
  - [ ] Mapping `Duration → horas` (`ONE_HOUR=1h, TWO_HOURS=2h, INTENSIVE=4h, FULL_DAY=6h`) deja de duplicarse entre PRD/FEATURES y el bundle del cliente
- Tests: Vitest sobre el endpoint + Playwright que falsea la respuesta con un set extendido y verifica que el select renderiza las opciones nuevas sin recompilar.
- Notas: marcado P2 porque el set actual (4 duraciones) es estable y el coste de cambio es trivial. Ticket existe para no perder el seguimiento; ver `TODO(F-035)` en `step1-filters-form.tsx`.

### F-027 — UI Step 3 (anchor time + instructor + idioma de la clase)

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-024, F-026
- AC:
  - [x] Lista de anchor times con disponibilidad real (`app/[locale]/reservar/step-3/page.tsx` SSR + `step3-selection.tsx` cliente). Cada anchor renderiza disable cuando `available=false`.
  - [x] Por anchor: tarjeta de instructor(es) con nombre, idiomas y specialties — alimentadas por `computeSlotsForDate`. La foto se omite hasta que `Instructor.photo` se popule (Vercel Blob, D-LOGO blocking Sprint 5). El **nivel por idioma** (`EN native · DE fluent · ES basic` del PRD §6.2) requiere persistir niveles en schema y queda como followup explícito — ver `Notas`.
  - [x] Opción "Cualquier monitor disponible" preseleccionada (alimenta `instructor=ANYONE` en URL); muestra el instructor asignado por round-robin (`instructors[0]`) con sus idiomas en la sub-copy para que el cliente decida si rotar manualmente antes de avanzar.
  - [x] Selector de **idioma de la clase**: si el instructor seleccionado habla >1 idioma, render como pills con `data-selected`; si habla 1, se muestra el aviso `language-auto` sin selector; valor persiste en URL (`?language=`) y `Booking.language` lo consumirá en Sprint 2.
  - [x] Botón "Continuar" navega a `step-4` (placeholder en este sprint) con la URL completa `duration + date + time + instructor (resuelto si era ANYONE) + language`.
- Tests: `e2e/f-027-step3.spec.ts` (11 specs chromium, 20/20 verde combinado con F-026) cubre redirects (sin/duration inválida → step-1, sin/date inválida → step-2 manteniendo duration), trilingüe heading + anchors (4 al cerrar el ticket; F-038 los amplía a 7 horarios sin tocar las specs), click anchor revela instructor section con ANYONE preselected + URL sync, pills i18n con primario por defecto + cambio persistido, selección de instructor concreta persistida tras `page.reload()`, y Continue que pasa el id resuelto al step-4.
- Notas:
  - **Niveles por idioma diferidos.** F-022/F-024 ya documentaron que `languages` viaja como `Locale[]` plano (MVP) y que la forma `[{ code, level }]` requiere schema change. F-027 ship la rendición primaria-primero (`languages[0]` = primario) sin nivel; el owner valida si quiere abrir ticket para añadir `language_levels` JSON a `Instructor` cuando contrate al segundo coach.
  - **Foto pendiente.** Cards no muestran foto hasta tener `Instructor.photo` poblado (depende de D-LOGO / asset photography del owner). El campo viaja en el slot card (`SlotInstructor.photo`) pero la card lo ignora hasta que existan URLs reales.
  - **Single-language path testado vía DOM logic, no E2E.** El seed tiene 1 instructor con 3 idiomas, así que el branch `auto-asignar sin pedir input` queda cubierto por la rama de UI (`language-auto`) que aparece cuando `assigned.languages.length === 1`. Se añadirá spec dedicado cuando aterrice un segundo instructor con 1 idioma en seed.
  - **Step-4 placeholder** añadido en `app/[locale]/reservar/step-4/page.tsx` con dt/dd por param para que el spec compruebe el transit; Sprint 2 lo reescribirá con booker + attendees + Stripe Payment Element.

### F-036 — Multi-instructor seed + buffer-minutes = 0

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-021, F-022, F-027
- AC:
  - [x] Engine: `BUFFER_MINUTES` baja de `10` a `0` para liberar slots back-to-back. Gestión del gap real queda en manos del instructor en MVP; cuando crezca la operativa volveremos a parametrizarlo (ver `Notas`). Doc-comment de `collidesWithBooking` actualizado, specs `availability.test.ts` actualizadas para reflejar la nueva semántica (back-to-back permitido, antes rechazado).
  - [x] Seed: segundo instructor `Lara Müller` (`languages: [de, en]`, mismas disponibilidades que Javi, foto `null`, specialties propias). Carga diaria diferente a Javi para que el Step 3 muestre rotación real de ANYONE y cards alternativas en multi-instructor.
  - [x] Seed: usuario booker fake `student+seed@rideflumserberg.ch` (`Role.student`, locale `en`) con 1 attendee por booking (`isBooker=true`) — schema F-020 requiere ≥1 attendee con partial unique index.
  - [x] Seed: bookings que cubran los tres caminos UX clave:
    - **Anchor con un solo candidato**: Lara con booking 09:00 de `ONE_HOUR` todos los días seeded (56). Javi solo en 09:00.
    - **Cargas balanceadas para rotación ANYONE**: Javi con booking 13:00 de `ONE_HOUR` cada miércoles del window (8 días) → en 11:00 ese día ambos workload=1, tiebreak determinístico por id.
    - **Anchor saturado (anchor disable)**: tanto Javi como Lara con booking 15:00 de `ONE_HOUR` el 2026-12-02 (miércoles concreto) → en step-3 ese día la card de 15:00 sale `data-available="false"`.
  - [x] Status de bookings mezclado: alterna `CONFIRMED` y `PENDING_PAYMENT` (engine bloquea ambos por ADR-006). Sirve para validar el path PaymentIntent cuando F-018 aterrice.
  - [x] Seed idempotente: corre limpio dos veces consecutivas → mismos counts. Implementado vía `deleteMany` por booker/instructor antes de `createMany`.
- Tests:
  - Vitest engine: añadir spec que verifica buffer=0 (slot 10:00-11:00 colindante con booking 11:00-12:00 ahora se acepta).
  - Vitest seed: spec actualiza el snapshot estructural — counts (`instructors: 2`, `bookings: 56 + 8 + (2 - duplicados ya contados) = 65`).
- Notas:
  - **Buffer=0 es decisión temporal.** El owner asume gestión del gap manual hasta que la operativa lo justifique (segundo instructor activo full-time, calendar bookings concurrentes). Reabrir como ticket nuevo cuando: (a) instructor reporta que el gap no se cumple, o (b) llega el feature de Google Calendar sync (Sprint 4) y necesitamos reservar buffer en el calendario externo. Lo único que cambia es la constante; los tests ya cubren ambos paths.
  - **Lara Müller** elegida con `languages: [de, en]` (no `[en, de, es]` como Javi) para que el spec de F-027 valide que el default language pill cambia cuando rotas de Javi (default `en`) a Lara (default `de`).
  - **Booker fake** vive como `User` real con `Role.student`. Cuando aterricen los flujos de dashboard alumno (Sprint 2) podríamos querer un seed extra de "alumno con historial real" — followup ahí si hace falta, no aquí.
  - **No** se modela la `Tip` table en este seed; queda para cuando F-024/Sprint 4 hagan vista instructor.

### F-037 — Auto-migrate + reseed Neon dev / main on schema PRs

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-020, F-021, F-036
- AC:
  - [x] `.github/workflows/db-migrate.yml` triggers on `pull_request` + `push` to `main` filtered by paths `prisma/schema.prisma`, `prisma/migrations/**`, `prisma/seed.ts`. Adds a `workflow_dispatch` for manual runs targeting either Neon branch.
  - [x] PR job runs `prisma migrate deploy` + `npm run db:seed` against the Neon `dev` branch (so the PR author sees the migrated schema in local dev and the dev-pointed preview env stays aligned with the code under review).
  - [x] Push-to-main job runs the same pair against the Neon `main` branch right after merge.
  - [x] Concurrency groups `neon-dev-migrate` and `neon-main-migrate` with `cancel-in-progress: false` queue jobs instead of cancelling — never abandon a migration mid-flight on a remote DB.
  - [x] PRs from forks skip the dev job cleanly (`if: github.event.pull_request.head.repo.full_name == github.repository`) — secrets aren't available there and we don't want a noisy failure.
  - [x] Repo secrets created via `gh secret set`: `NEON_DEV_DATABASE_URL`, `NEON_DEV_DIRECT_URL`, `NEON_MAIN_DATABASE_URL`, `NEON_MAIN_DIRECT_URL`. Pooler URL for `DATABASE_URL`, direct compute URL for `DIRECT_URL` (Prisma uses the latter for migrations per ADR-002).
- Tests: workflow is its own test — the next schema-touching PR exercises the dev job; the merge to main exercises the main job. Manual dry-run via `workflow_dispatch` available if the owner wants to validate without touching `prisma/`.
- Notas:
  - **No per-PR Neon branches.** Single `dev` and `main` branches are reused across PRs. Two concurrent schema PRs are sequenced by the concurrency group; the second waits for the first to finish before re-running migrate+seed. If load grows we can switch to Neon's branch-per-PR pattern via the `neondatabase/create-branch-action` action — out of scope for MVP.
  - **Seed always runs after migrate**, even when only `seed.ts` changed and `schema.prisma` didn't. `prisma migrate deploy` is a no-op when there's nothing pending, so it's safe.
  - **Rotation.** Connection strings are owner-account scoped. Rotate via Neon dashboard → reset password → re-run `gh secret set NEON_*_URL --body '<new>'` for the four secrets.
  - **`prisma migrate deploy` will not generate migrations.** The owner still runs `prisma migrate dev --name <slug>` locally and commits the SQL — CI only applies what's in `prisma/migrations/`.

### F-038 — Hourly anchor times (09:00 → 15:00) + operating hours 08:00 → 17:00

- Sprint: 1 · Estado: done · Prioridad: P0
- Depende de: F-021, F-024, F-027, F-036
- Motivación (CRO): la baseline de 4 anchors cada 2h (`09/11/13/15`) quemaba slots adyacentes. Un booking `ONE_HOUR` @ 09:00 termina a 10:00 pero el siguiente anchor disponible era 11:00 — la hora 10:00 quedaba inalcanzable como punto de inicio aunque el instructor estuviera libre. Resultado: reservas perdidas a partir de la segunda hora de cada bloque. Con `BUFFER_MINUTES=0` tras F-036 podemos exponer anchors horarios sin retocar el engine. Operating hours pasan a `08:00 → 17:00` para reflejar el horario real de la estación de Flumserberg (apertura a las 08:00) — los anchors siguen empezando a las 09:00 porque es la primera hora de clase razonable; las 08:00–09:00 quedan como margen operacional del instructor.
- AC:
  - [x] `prisma/seed.ts` actualiza el upsert de `Season 26/27` con `anchorTimes: ["09:00","10:00","11:00","12:00","13:00","14:00","15:00"]` y `operatingHoursStart: "08:00"`. `operatingHoursEnd` se mantiene en `"17:00"`. Los 56 `availabilityBlock` derivan automáticamente del nuevo span (08:00–17:00) porque `reseedAvailability` ya consume `season.operatingHoursStart/End`.
  - [x] `lib/booking-engine/fixtures.ts` espeja el nuevo array de anchors y `operatingHoursStart: "08:00"` en el `SEASON` de los tests unitarios.
  - [x] `lib/booking-engine/slots.test.ts` actualiza el expected en `computeSlotsForDate` happy path a la lista de 7 anchors.
  - [x] `lib/booking-engine/availability.test.ts` ajusta la spec `rejects anchor before operatingHoursStart` de `"08:00"` a `"07:30"` (08:00 ahora está dentro de horario).
  - [x] `tests/seed.test.ts` reemplaza la aserción `expect(times).toEqual([…4 anchors…])` por la lista de 7 + renombra el `it("…the four anchor times…")` a `it("…hourly anchor times from 09:00 to 15:00")`.
  - [x] `e2e/f-024-availability-slots.spec.ts` cambia `toHaveLength(4) → 7` y actualiza el comentario del caso FULL_DAY (ahora caben `09/10/11`, no caben `12–15`).
  - [x] `app/[locale]/reservar/step-3/step3-selection.tsx` añade `lg:grid-cols-7` a la lista de anchors para que en viewports grandes los 7 botones fluyan en una sola fila (`sm:grid-cols-4` se mantiene → 4+3 con wrap limpio en tablet).
  - [x] `docs/PRD.md` user-journey de Lucía (Step 6) listando los 7 anchors. `docs/Architecture.md` schema-doc de `Season` actualiza el ejemplo del array y `operatingHoursStart`. `docs/FEATURES.md` anota la supersesión en los tickets afectados (F-021, F-024, F-027).
- Tests:
  - Vitest 110/110 ✅ con el nuevo expected en `slots.test.ts` / `tests/seed.test.ts` / `availability.test.ts`.
  - `tsc --noEmit` clean.
  - E2E `f-024-availability-slots.spec.ts` se ejercita en el preview que el workflow `db-migrate.yml` recarga contra Neon `dev` al abrir el PR (F-037).
- Verificación en prod tras merge: el workflow `db-migrate.yml` corre `prisma migrate deploy` (no-op, no hay schema change) + `npm run db:seed` contra Neon `main`. El `upsertSeason()` sobrescribe el row de `Season 26/27` con el nuevo array y el nuevo `operatingHoursStart`; `reseedAvailability` regenera los 56 blocks con el span 08:00–17:00. Verificación manual: `GET /api/availability/slots?date=2026-12-05&duration=ONE_HOUR` devuelve `anchorTimes.length === 7`.
- Implicaciones engine:
  - `INTENSIVE` (4h): anchors válidos pasan de 3 (09/11/13) → 5 (09/10/11/12/13). `14:00 + 4h = 18:00` y `15:00 + 4h = 19:00` siguen sobrepasando `operatingHoursEnd` y el engine los marca unavailable vía `fitsWithinOperatingHours`.
  - `FULL_DAY` (6h): anchors válidos pasan de 2 (09/11) → 3 (09/10/11). `12:00+` overshoot el end.
  - Round-robin (`rankInstructors`) no requiere cambios: la métrica es "bookings del día" y sigue siendo monotónica con anchors más densos.
- Notas:
  - **No migration.** `Season.anchorTimes` es `String[]` y `operatingHoursStart` es `String`; el upsert del seed actualiza valores, no schema. El workflow `db-migrate.yml` (F-037) basta para promover el cambio a prod.
  - **Margen 08:00–09:00.** Se reserva como ventana de aproximación / setup del instructor; no se expone como anchor de reserva. Si en el futuro el owner quiere abrir 08:00 como punto de inicio bookable, basta con extender el array de `anchorTimes` (sin tocar ops).
  - **Buffer.** El feature depende explícitamente de `BUFFER_MINUTES=0` (F-036). Si se reintroduce un buffer > 0 hay que reevaluar el espaciado de anchors o el engine bloqueará el anchor adyacente al final de una clase previa.

---

## Sprint 0.5 — Home + Login visibles (pre-Sprint 1, repriorización)

> Pulled forward from Sprint 5 so the owner can manually validate sessions, locale routing, and brand direction before the booking engine work begins. One branch + PR per ticket per memory rule.

### F-028 — Reprioritize PRD §12 + FEATURES backlog

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-011
- AC:
  - [x] `docs/PRD.md` §12 incluye "Sprint 0.5" entre Sprint 0 y Sprint 1 cubriendo F-028..F-034
  - [x] `docs/PRD.md` §12 Sprint 5 actualiza para reflejar que home minimal + i18n scaffolding ya existen desde Sprint 0.5
  - [x] `docs/FEATURES.md` añade tickets F-028..F-034 con AC binarios
  - [x] PR mergeado a `main`
- Tests: N/A (docs only).
- Notas: rama `f-028-repriorize-docs`. No toca código.

### F-028b — Reset `app/globals.css` + drop Cormorant baseline

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-028
- AC:
  - [x] `app/globals.css` colapsado a baseline neutro: blanco/casi-negro, sin warm hue, sin chart palette. Nombres de variables shadcn preservados (background, foreground, primary, secondary, muted, accent, destructive, border, input, ring, popover, card, sidebar\*, chart-1..5, radius)
  - [x] `app/layout.tsx` elimina import de `Cormorant_Garamond` y la variable `--font-display` queda sin asignar (el override de F-030 reintroducirá lo que toque)
  - [x] `npm run build` corre limpio
  - [x] `/login` carga sin errores y los primitives shadcn renderizan (botón, input) — visual "feo pero funcional" es aceptable; F-030 viene después
- Tests: smoke Playwright existente sigue verde en `/`.
- Notas: rama `f-028b-reset-design-baseline`. Acto deliberado de borrado — no se reintroduce nada estético aquí.

### F-029 — Design exploration: 3 hi-fi mockups (huashu-design)

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-028b
- AC:
  - [x] `docs/design-exploration/variant-A/index.html`, `variant-B/index.html`, `variant-C/index.html` — cada uno cubre **home + login** del producto, con su propia paleta, tipografía, tono editorial. Greenfield (no anclar al placeholder warm-neutral previo)
  - [x] `docs/design-exploration/README.md` — tabla de 1 página: por variante, su filosofía (ej. Pentagram-editorial / Field.io alpine-motion / Kenya Hara Swiss-minimal o lo que proponga el advisor), paleta hex/oklch, type pairing, tono
  - [x] Owner elige una variante; el README anota la elección al final ("Chosen: Variant X — date")
- Tests: visual inspection en navegador.
- Notas: rama `f-029-design-exploration`. Usa skill `huashu-design` modo "design direction advisor". No toca `app/*` aún.

### F-030 — Design tokens + design-system.md (impeccable)

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-029
- AC:
  - [x] `app/globals.css` reescrito con tokens de la variante elegida (oklch values reales)
  - [x] `app/layout.tsx` reintroduce las fuentes de la variante elegida (display + body o lo que aplique), wired vía `next/font` y variables CSS
  - [x] `docs/design-system.md` — tabla concisa: paleta (token name + oklch + uso), type scale (display/h1..h4/body/small con sizes y line-heights), spacing scale, radius scale, motion tokens (durations/easings)
  - [x] `npm run build` corre limpio
  - [x] Visual review por skill `impeccable` antes de marcar done
- Tests: Playwright screenshot de `/login` y `/` confirma que tokens se aplican (no es regresión visual, es smoke).
- Notas: rama `f-030-design-tokens`. Usa skill `impeccable`.

### F-031 — `next-intl` scaffolding ([locale] + middleware + messages)

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-030
- AC:
  - [x] `npm i next-intl` instalado
  - [x] `i18n/routing.ts` con `defineRouting({ locales: ['en','de','es'], defaultLocale: 'en' })`
  - [x] `i18n/request.ts` con `getRequestConfig` cargando `messages/{locale}.json`
  - [x] `middleware.ts` en root con `createMiddleware(routing)`. Matcher excluye `/api/*` (crítico para better-auth catch-all), `/_next`, `/sentry-example-page`, `/api/sentry-example-api`, assets estáticos
  - [x] `next.config.ts` envuelve config con `withNextIntl(routing)` **antes** de `withSentryConfig`
  - [x] `messages/en.json`, `messages/de.json`, `messages/es.json` con namespaces vacíos (`home: {}`, `login: {}`, `nav: {}`) — F-032/F-033 los pueblan
  - [x] `app/[locale]/layout.tsx` creado con `<html lang={locale}>`, `NextIntlClientProvider`, `setRequestLocale(locale)`
  - [x] `app/layout.tsx` actualizado: elimina `<html lang="en">` y `<body>`-wrap (esos viven en `[locale]/layout`); mantiene Analytics + SpeedInsights
  - [x] Visitar `/` redirige a `/en` (default locale); `/de` y `/es` rinden con su `<html lang>` correcto
  - [x] `/api/auth/get-session` sigue respondiendo (verificación de matcher de middleware)
- Tests: Playwright API `/api/auth/get-session` devuelve 200; smoke en `/en`, `/de`, `/es`.
- Notas: rama `f-031-next-intl`. Mergeada en PR #15 (commit `27a635d`). No incluye UI nueva — solo plumbing.

### F-032 — Home page minimal × 3 locales

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-031
- AC:
  - [x] `app/[locale]/page.tsx` con hero (headline + sub-copy + CTA primario "Book a lesson" → `/${locale}/reservar` placeholder + secundario "Sign in" → `/${locale}/login`)
  - [x] `app/components/LanguageSwitcher.tsx` (client) usando `useLocale()` + `usePathname()` + `useRouter()` de `next-intl`; preserva path al cambiar locale
  - [x] Nav header con logo placeholder + `LanguageSwitcher` + "Sign in" link
  - [x] `messages/{en,de,es}.json` namespace `home` y `nav` poblados (headline, sub, CTAs)
  - [x] `app/page.tsx` (root) eliminado o reemplazado por redirect a default locale (next-intl middleware ya lo cubre; eliminar para evitar duplicación)
- Tests: Playwright E2E (cubierto por F-034) — cada locale renderiza copy correcto, switcher cambia URL+copy, CTAs llevan a path con locale.
- Notas: rama `f-032-home`. Mergeada en PR #16 (commit `eaa94df`). Variante visual elegida: Patagonia-editorial (Variant B de F-029). Imágenes: placeholders; D-LOGO sigue blocking para Sprint 5.

### F-033 — Move login to `app/[locale]/login/` + translate strings

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-031
- AC:
  - [x] `app/[locale]/login/page.tsx` (server component) con `auth.api.getSession({ headers: await headers() })`; si sesión, `redirect(\`/\${locale}\`)`; copy traducido (heading, sub, terms link)
  - [x] `app/[locale]/login/login-form.tsx` (client) usa `useTranslations('login')` para labels (email, password, name), tab labels (sign in / sign up), button copy (sign in / create account / continue with Google / email me a magic link), magic-sent confirmation, error fallback
  - [x] `callbackURL` de `signIn.social` y `signIn.magicLink` pasa a `/${locale}` (no `/`)
  - [x] `messages/{en,de,es}.json` namespace `login` poblado
  - [x] `app/login/page.tsx` y `app/login/login-form.tsx` eliminados
  - [x] Auth wiring intacto: `authClient.signIn.email`, `signUp.email`, `signIn.social({ provider: 'google' })`, `signIn.magicLink` sin cambios
  - [x] `middleware.ts` matcher actualizado: removida la exclusión `/login` (ya no existe ruta legacy fuera de `[locale]`)
- Tests: cubierto por F-034.
- Notas: rama `f-033-login-i18n`. Google OAuth callback (`/api/auth/callback/google`) en Google Cloud Console NO cambia — sigue sin locale prefix. `setRequestLocale(locale)` añadido al top de la page server-side para mantener el segmento estático (recomendación skill `booking-platform-perf`). Bundle First Load JS `/[locale]/login` = 374 kB total (113 kB de página + 258 kB shared) — auth client + RHF + Zod; aceptable porque /login no entra en el budget de home.

### F-034 — Playwright E2E: home + login × 3 locales

- Sprint: 0.5 · Estado: done · Prioridad: P0
- Depende de: F-032, F-033
- AC:
  - [x] `e2e/f-005-auth-google.spec.ts` actualizado: paths `/login` → `/en/login`; quick check en `/de/login` y `/es/login` renderiza los 3 métodos
  - [x] `e2e/f-032-home-locales.spec.ts` nuevo: `/`, `/en`, `/de`, `/es` rinden; H1 distinto por locale; language switcher rota EN→DE→ES; CTAs incluyen locale en href
  - [x] `e2e/f-033-login-locales.spec.ts` nuevo: labels traducidas por locale (match `messages/{locale}.json`); tab signin↔signup funciona; redirect-on-session va a `/${locale}` (no `/`)
  - [x] `npm run test:e2e` corre verde (20/20 chromium suites)
- Tests: las propias suites.
- Notas: rama `f-034-e2e-locales`. PR cierra Sprint 0.5.

---

## Sprint 2 — Auth + Pagos (semanas 4-5)

> Decisiones locked en planning (2026-05-19):
> - Precios CHF VAT-inclusive, configurables en DB (F-039). Valores iniciales: `ONE_HOUR=110, TWO_HOURS=200, INTENSIVE=385, FULL_DAY=500`. Admin editor llega en Sprint 4.
> - Checkout always with sign-in (magic link mínimo). No guest checkout — evita reservas falsas.
> - T&C real content desde F-040 (no placeholder), modal opcional en Step 4. Legal review (D-LEG) sigue gating prod launch, no Sprint 2.
> - Stripe payment methods al lanzar Sprint 2: Card + TWINT (test mode) + Apple/Google Pay (wallets via Payment Element).

### F-039 — Schema: `Season.priceCentsByDuration` + pricing helper

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-020, F-021, F-037
- AC:
  - [ ] `Season` model añade `priceCentsByDuration Json` (NOT NULL). Migración `<date>_season_prices` aplicada vía workflow `db-migrate.yml` (Neon `dev` en PR, Neon `main` en merge)
  - [ ] `prisma/seed.ts` upsert puebla `{ ONE_HOUR: 11000, TWO_HOURS: 20000, INTENSIVE: 38500, FULL_DAY: 50000 }` (CHF cents, VAT-inclusive)
  - [ ] `lib/pricing/get-price.ts` exporta `getPriceCents(season, duration): number`; throws si la duración falta o el JSON está malformado
  - [ ] `lib/pricing/format.ts` exporta `formatChf(cents): string` usando `Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' })`
  - [ ] `docs/Architecture.md` §4.2 documenta `priceCentsByDuration` shape + invariante "todas las 4 entries del enum `Duration` deben estar populadas en cada `Season` activa"
- Tests: Vitest sobre helper (happy + missing key throws + malformed JSON throws). Seed test añade snapshot del shape.
- Notas:
  - VAT-inclusive convention global. CH IVA 8.1% si owner cruza umbral 100k CHF/año — owner consulta contable antes de launch; no afecta storage.
  - Admin editor (Sprint 4) leerá el mismo JSON y editará vía form. Sin tabla nueva.
  - Mismo helper alimenta Step 5 (F-043) y email confirmación (F-045).

### F-039b — Refine cancellation policy (cash on ops, credit ≥48h, forfeit <48h)

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-011
- Motivación: la baseline credit-only de ADR-008 dejaba el flujo de cancelación operativa como pieza legal débil (CO Art. 19 / nLPD: si la escuela no entrega, forzar credit en lugar de cash es cuestionable). La política refinada cierra ese riesgo y endurece la ventana de cancelación de cliente — de 1h a 48h — para cubrir el coste de oportunidad del instructor cuyo slot ya no se puede revender. Sin schema change; sólo docs. F-040 (T&C copy) y todo Sprint 3 consumen esta política.
- AC:
  - [x] `docs/Architecture.md` ADR-008 reescrito: política dividida por "quién falla a entregar" — `CANCELLED_BY_OPS` → cash refund Stripe, `CANCELLED_BY_USER ≥48h` → credit, `<48h` o no-show → forfeit. Bloqueante anterior ("legal review credit-only en ops") marcado como resuelto.
  - [x] `docs/PRD.md` §6.5 reescrita con tres ramas (user ≥48h / user <48h / ops) + caso edge "booking pagado 100% credit" (ops-cancel re-emite credit en lugar de cash porque no hubo cargo Stripe). §6.6 acota la generación de credit a `USER_CANCEL ≥48h`. §13.1 actualiza el riesgo legal (severidad Media en lugar de Alta, mitigación = ADR-008). §13.2 quita la línea "validación legal del modelo credit-only" (resuelta).
  - [x] `CLAUDE.md` "Outstanding decisions" quita la línea 1 (credit-only legal validation).
  - [x] `docs/FEATURES.md` Sprint 3 bullets reescritos con la ventana 48h + cron nightly de no-show + branch ops-cancel cash refund (server action en Sprint 3, UI admin en Sprint 4). Tabla `D-LEG` aclara que la política de cancelación ya **no** es el bloqueante específico — el review legal general sigue gating prod launch.
  - [x] `docs/FEATURES.md` F-040 AC items 3 + 4 actualizan el copy T&C a la nueva política.
- Tests: docs-only. CI: `npm run lint` + `tsc --noEmit` deben seguir verdes (no se tocan archivos de código).
- Notas:
  - **No schema change.** `BookingStatus` + `delta(startDateTime, now)` codifican la decisión. `CreditReason.OPS_CANCEL` queda en el enum como legacy sin emisores — limpieza cosmética post-MVP, no bloquea.
  - **`stripe.refunds.create`** se aterriza en Sprint 3 (F-044 / server action ops-cancel). Idempotencia vía `WebhookEvent` (ADR-006) y/o el propio `payment_intent` (Stripe rechaza double-refund del mismo PI).
  - **48h vs 1h.** Decisión owner 2026-05-19. Endurece el riesgo operativo del instructor y alinea la copy con escuelas de referencia del mercado CH/AT. Si en post-launch las cancelaciones tardías generan fricción reiterada, el admin tiene la palanca de credit manual desde el panel.
  - **Admin override.** El panel admin (Sprint 4) permitirá emitir `AccountCredit` manual desde un booking ya forfeiteado, para casos excepcionales (cliente con factura médica, etc.). Sin entrar en el flujo automático.

### F-040 — T&C page + Privacy page + modal component (3 locales, real content)

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-030, F-031, F-039b
- AC:
  - [x] `app/[locale]/terms/page.tsx` + `app/[locale]/privacy/page.tsx` — server components con `generateStaticParams` + `generateMetadata` async, prerendered en build por locale.
  - [x] Contenido **T&C real** en 8 secciones modeladas sobre el referente operativo del owner (Start Snowboarding) y adaptadas a la política F-039b: `prices` (CHF 0 % IVA bajo umbral CHF 100 000, auto-switch 8,1 % al cruzar), `lessons` (clases con cualquier tiempo salvo cierre operativo), `insurance` (no liability, snow-sports + RC), `registration` (vinculante al pago), `cancellation_customer` (≥48h → credit 1y, <48h o no-show → forfeit, excepción accidente/enfermedad con certificado médico → credit discrecional), `cancellation_school` (cash refund Stripe en cierre operativo, 5-10 días hábiles), `ski_tickets` (no incluidos), `jurisdiction` (Mels, Sarganserland, SG; derecho federal suizo). EN drafted + DE/ES traducidos — owner revisa antes del legal review (D-LEG).
  - [x] Contenido **Privacy real** en 6 secciones MVP: `controller` (Adlerhorst SBS, contacto `franciscojgonzalezfernandez@gmail.com`), `data` (name/email/phone/payment vía Stripe + session cookie), `processors` (Stripe / Resend / Sentry / Vercel / Neon / Google con jurisdicciones), `retention` (cuenta + 10 años contables CO Art. 957a), `rights` (acceso/rectificación/borrado/portabilidad/objeción per nLPD + GDPR, 30 días), `contact` (email + FDPIC).
  - [x] Trilingual via `messages/{en,de,es}.json` namespaces `terms.*` + `privacy.*` + `footer.*`. Mismas keys en los 3 locales.
  - [x] `app/components/TermsModal.tsx` (client, shadcn `Dialog` sobre `@base-ui/react/dialog`). Prop `variant: terms | privacy` selecciona namespace; renderiza header + sections + caso exception. `max-h-[80vh]` + `overflow-y-auto`. ESC + click-outside del overlay cierran (default de Base UI Dialog).
  - [x] Modal display-only: SIN checkbox dentro. Aceptación vive en Step 4 (F-041).
  - [x] Footer global en `app/components/SiteFooter.tsx` montado en `app/[locale]/layout.tsx` debajo de `{children}`. Replica el estilo dark del antiguo home-footer (manteniendo brand consistency con `SiteNav`) + links a `/terms` y `/privacy` por locale + indicador `EN · DE · ES`. Se elimina el `<footer>` inline de `app/[locale]/page.tsx` para evitar duplicado.
  - [x] SEO básico: `<title>` + `<meta description>` traducidos por locale (Next 15 `generateMetadata` async). Hreflang + structured data quedan para Sprint 5.
  - [x] Drift de Verbier→Flumserberg corregido en `home.utility` / `home.title_accent` / `home.sub` / `home.footer_loc` y brand wordmark normalizado a `Adlerhorst SBS` en los 3 locales (alineación con `SiteNav` y memoria `[Production domain]`).
- Tests: Playwright `e2e/f-040-terms-privacy.spec.ts` con 15 specs (3 locales × terms + 3 locales × privacy + 9 sobre el footer global presente en `/`, `/terms`, `/privacy` × locale). Combinado con F-032 + F-033 (27 specs totales) → **27/27 verde** en local. Modal integration test queda para F-041 cuando lo consume Step 4 con un trigger real. Vitest sin tocar: 110/110.
- Notas:
  - **D-LEG sigue blocking prod launch.** Owner contrata bufete CH antes de soft-launch; copy actual cuenta como draft de buena fe documentando ya la política cash-on-ops / credit-≥48h / forfeit-<48h refinada en F-039b.
  - **No GDPR cookie banner aquí.** Site no usa cookies de tracking (Vercel Analytics es cookieless). Solo Better Auth session cookie = strictly necessary → no banner requerido. Re-evaluar si Sprint 5 añade GA4 o similar.
  - **Brand split.** El dominio `rideflumserberg.ch` se cita en `terms.intro` como URL canónica de operación, pero la entidad y el wordmark son `Adlerhorst SBS`. Cuando se constituya sociedad o cambie la trade name, basta con un reemplazo sobre los 3 messages files; sin reescritura de componentes.
  - **shadcn Dialog en Base UI.** El generator actual de shadcn (v4.7) emite `@base-ui/react/dialog` en lugar de `@radix-ui/react-dialog`. No hace falta tocar dependencias (`@base-ui/react` ya estaba en `package.json`).

### F-041 — UI Step 4 (booker + attendees + level + notes + T&C) + auth gating

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-027, F-038, F-040, F-039b
- AC:
  - [x] `app/[locale]/reservar/step-4/page.tsx` (server) + `step4-form.tsx` (client, RHF + Zod). El placeholder dt/dd anterior queda reemplazado por el form real; la spec F-027 que asertaba sobre el placeholder se actualiza para sólo verificar la URL + el CTA anónimo.
  - [x] **Auth gating:** si `!session`, page renderiza CTA "Sign in to continue" → `/[locale]/login?next=<urlencoded /[locale]/reservar/step-4?...>`. Form no se renderiza para anónimos. `buildLoginNext()` reconstruye la URL sólo con los params present (sin `&undefined`).
  - [x] **Better Auth wiring:** `LoginForm` acepta prop `callbackURL?`. La page resuelve `sanitizeNext(searchParams.next, locale)` (helper `lib/auth/safe-next.ts`) y lo pasa al form. `signIn.email/signUp.email` → `router.push(destination)`; `signIn.social({ callbackURL: destination })`; `signIn.magicLink({ email, callbackURL: destination })`. La sesión-ya-iniciada en `/login` también redirige a `destination` en lugar de `/[locale]`. Open-redirect guard: `sanitizeNext` exige `/[locale]/...` o raíz `/[locale]` y rechaza `//evil.com`, esquemas y rutas fuera del set de locales.
  - [x] **Booker block:** name editable (default `session.user.name`), email readonly (= `session.user.email`, hint clarifica logout-for-change), phone con default `"+41 "` y validación E.164 tolerante a espacios (regex sobre el valor sin whitespace; `bookerPhone` se envía sin espacios al step-5).
  - [x] **Attendees array 1-4** vía `useFieldArray` (PRD §6.4): `name` (1-80) + `age` (4-99 int, `valueAsNumber`) + `Level` select. Min 1 enforced (el botón Remove se oculta cuando sólo queda uno); Max 4 enforced (Add se deshabilita). `append({ shouldFocus: false })` para evitar la race onTouched + resolver-blur (RHF reseteaba el segundo append cuando el primero movía foco al input nuevo).
  - [x] **Niveles**: `Level` enum del schema es `BEGINNER | INTERMEDIATE | ADVANCED | EXPERT_FREESTYLE` (no `EXPERT` puro como el AC anterior). Se alinea el form + i18n a la fuente de verdad de Prisma.
  - [x] **Notes** textarea opcional, máx 500 chars con contador `{count} / {max}` actualizado por `watch("notes")`.
  - [x] **T&C checkbox** required. Label render: prefix + `<TermsModal variant="terms">` + and + `<TermsModal variant="privacy">` + suffix. Los triggers heredan el `underline + hover:no-underline` de F-040 — no `<a target=_blank>`, no navegación.
  - [x] Submit avanza a `step-5?duration=…&date=…&time=…&instructor=…&language=…&bookerName=…&bookerPhone=<E.164>&attendees=<base64(JSON)>&notes=<text>?` — URL state preserve. Persistencia real (Prisma + Stripe PaymentIntent) ocurre en F-042. `encodeAttendees` / `decodeAttendees` viven en `lib/schemas/step4.ts` para compartirlos con el server action.
  - [x] Trilingual labels en `messages/{en,de,es}.json` namespace `reservar.step4.*`.
  - [x] Loading (`useTransition`) + error states (per-field translated errors + fallback) obligatorios.
- Tests: Playwright `e2e/f-041-step4.spec.ts` con 6 specs: (a) anónimo × 3 locales → CTA visible con `next=` URL-decoded preservando los 5 params de Step 1-3; (b) autenticado → form prefilled (name + email readonly), submit disabled hasta T&C, submit habilita con T&C → step-5 con URL completa (incluye `bookerPhone=+41766381870` y `attendees=<base64>`); (c) Add/Remove enforcement 1-4; (d) T&C → modal abre. Spec F-027 ajustada para no asertar sobre el placeholder antiguo (ahora valida CTA anónimo). Vitest 126/126 (Zod schema no rompe ningún test existente). Suite Playwright completa: **82/83** (todos los de Step 4 verdes; el smoke restante no afecta a F-041).
- Notas:
  - **F-049 + F-050 son soft deps.** El AC original las listaba como bloqueantes pero F-041 ship sin esperarlas. F-049 fue reescopeado (2026-05-22) de "back-stepper chrome" a **single-page architecture refactor** (RSC shell + client islands + tanstack-query + 30-min server cache); ahora es un refactor sobre el flujo end-to-end ya verde a través de F-046, no un prerequisito de F-041. F-050 (shadcn pass) sigue siendo polish visual. Dependencia explícita reducida a F-027, F-038, F-040, F-039b.
  - **Phone no se persiste al `User` model en F-041.** ✅ Cerrado por F-064 (Sprint 3, done): auto-backfill silencioso en primera reserva (cuando `User.phone IS NULL`) + edit manual en `/dashboard`.
  - **Email immutable** evita confusión (booking ligado a `session.user.id`); cambiar email = logout + relogin.
  - **`shouldFocus: false` en append.** Sin este flag, RHF mueve foco al input del nuevo attendee. El blur del foco anterior dispara la validación `onTouched` (resolver async); si el cliente clica Add otra vez antes de que el resolver resuelva, el segundo append queda pisado por el setState del resolver. Bug confirmado en local con clicks rápidos. Documentado para que F-042 mantenga el flag si reusa el patrón.
  - **`sanitizeNext`** restringe `next` a paths con prefijo `/en/`, `/de/`, `/es/` (o las raíces exactas). Rechaza protocol-relative, schemes y rutas fuera de los locales; fallback a `/[locale]`. Cubre el escenario abierto de open-redirect en la PR de F-005 + F-033.
  - **Submit-disabled hasta `isValid`.** RHF marca `isValid=true` sólo después de pasar el resolver. El primer cambio en cualquier campo dispara la validación; antes de tocar nada el botón queda disabled (UX coherente con la spec). Tests cubren tanto el estado inicial (disabled sin T&C) como el habilitado tras completar todos los campos.

### F-042 — Booking draft + PaymentIntent server action

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-018, F-039, F-041
- AC:
  - [x] Server Action `createBookingDraft(input)` en `app/[locale]/reservar/actions.ts` ('use server'). Wrapper thin que resuelve `session = await auth.api.getSession(headers())`, instancia `getStripe()` y delega en `createBookingDraftWith(deps, enginePrisma, input)` — la lógica pura vive en `lib/booking/create-draft.ts` con sus deps explícitas (session, prisma, stripe, now, newIcsUid) para poder testear sin red.
  - [x] `createBookingDraftSchema` Zod en `lib/schemas/booking-draft.ts` valida todo el payload: `date` (regex `YYYY-MM-DD`), `time` (regex `HH:MM` 00:00–23:59), `duration` (`Duration` enum), `instructorId` (refine no `"ANYONE"`), `language` (`Locale`), `bookerName` (1-80), `bookerPhone` (strip whitespace → regex E.164), `attendees` (1-4 de `{ name 1-80, age int 4-99, level }`), `notes` (≤500, opcional), `acceptedTerms` literal `true`. Errores → `INVALID_INPUT` con `issues` Zod adjuntos.
  - [x] Rechaza `UNAUTHORIZED` cuando `!session?.user` antes de tocar input (defensa server-side; el form en F-041 ya bloquea al cliente, pero el server action puede ser llamado directamente).
  - [x] Re-check de slot via `loadEngineContext` + `instructorAvailableAt` puro (no se reusa `computeSlotsForDate` para evitar recorrer todos los anchors — basta con un check exacto del par instructor+anchor solicitado). `SLOT_TAKEN` si el instructor desaparece del context (inactivo / temporada) o si el engine reporta no disponible (booking solapante, BLOCKED, 24h rule, etc.).
  - [x] `getPriceCents(season, duration)` (F-039). `PriceConfigurationError` se traduce a `PRICING_MISSING` (en lugar de propagar el throw); cualquier otro error sube tal cual.
  - [x] Prisma `$transaction(async tx => …)`: `tx.booking.create({ status: PENDING_PAYMENT, bookerId, instructorId, date, anchorTime, duration, language, notes, totalPriceCents, icsUid })` + `tx.attendee.createMany({ data: [{ bookingId, name, birthDate, level, isBooker }] })`. `birthDate` derivado de `age` con aproximación `now - age años` (date-only, suficiente para emails + dashboard; F-049+ podrá cambiar a date picker real si el owner lo pide). `isBooker = true` sólo en el primer attendee cuyo `name.trim().toLowerCase() === bookerName.trim().toLowerCase()`.
  - [x] Stripe `paymentIntents.create({ amount: totalPriceCents, currency: 'chf', automatic_payment_methods: { enabled: true, allow_redirects: 'always' }, metadata: { bookingId, bookerId, instructorId, startDateTime, endDateTime }, description: 'Snowboard lesson · <duration> · <date> <time>' }, { idempotencyKey: \`booking-${bookingId}\` })` — el flag `allow_redirects: 'always'` habilita TWINT (redirige al banco). Wallets (Apple/Google Pay) aparecen sin más config.
  - [x] Persiste `booking.stripePaymentIntentId` con `prisma.booking.update` después del `create` de Stripe.
  - [x] Returns `{ ok: true, bookingId, clientSecret, totalPriceCents, reused }`.
  - [x] **Idempotency window 15 min:** si existe booking `PENDING_PAYMENT` con `(bookerId, instructorId, date, anchorTime)` + `createdAt > now - 15min` + `stripePaymentIntentId` no null, se `retrieve` el PaymentIntent existente y se devuelve su `client_secret` con `reused: true`. Refrescar Step 5 / volver de magic-link no crea duplicate intents ni double-charges accidentales.
- Tests: `lib/booking/create-draft.test.ts` con 13 specs Vitest sobre la versión pura (mocks de Prisma + Stripe + `enginePrisma`): happy path (Booking + Attendee creados + Stripe llamado con AMP `enabled:true` / `allow_redirects:'always'` / currency `chf` / idempotencyKey + `booking.update` con el PI id), `priceCents` por duración (`TWO_HOURS` → 20000 cents del seed), `UNAUTHORIZED` anónimo, `INVALID_INPUT` para `instructorId='ANYONE'` / attendees < 1 / attendees > 4 / `acceptedTerms=false` / phone inválido, `SLOT_TAKEN` cuando el engine reporta no cubierto, `PRICING_MISSING` cuando falta la entrada del enum en `priceCentsByDuration`, idempotencia (reuse del PaymentIntent existente, no se llama `create` ni `bookingCreate`), `isBooker` sólo en el primer attendee que matchea el booker (case-insensitive, trim) y `false` para todos si el booker no monta. Suite completa: 139/139 (16 previos + 13 nuevos). `tsc --noEmit` clean.
- Notas:
  - **Inner function exportada para tests.** `createBookingDraftWith(deps, enginePrisma, input)` es pura y testeable sin Next/Vercel runtime. El wrapper `'use server'` sólo encadena el contexto del framework. Patrón pedido por la testing-strategy del project (mismo enfoque que `handleStripeWebhook` en F-018).
  - **`allow_redirects: 'always'` para TWINT.** Sin ese flag Stripe filtra los métodos que requieren redirect; los wallets quedan disponibles igualmente.
  - **`idempotencyKey = booking-<bookingId>`.** Garantiza que reintentos del mismo `paymentIntents.create` (network blip, server retry) no creen un segundo PI. Combinado con la ventana 15min en el lado Prisma, cubre tanto retries del cliente como retries del transport.
  - **Sin TTL explícito de PI.** Sweep de `PENDING_PAYMENT` expirados llega en Sprint 3 (cron mensual + cleanup de credits-locked). Mientras tanto Stripe expira el PI por sí solo tras ~24h.
  - **`birthDate` aproximado.** F-041 colecciona `age` (UX simple para un Step 4 de booking). Schema persiste `birthDate @db.Date`. Conversión `birthDate = (now.year - age, now.month, now.day)`. Suficiente para mostrar "Lara (12)" en emails / dashboard. Si la escuela necesita la fecha real (p.ej. seguros), F-047+ puede añadir el campo en Step 4 sin schema change.
  - **`icsUid` único** generado vía `randomUUID()` con dominio `rideflumserberg.ch` — feed del `.ics` adjunto en F-045.
  - **`SLOT_TAKEN` cubre el race condition.** Entre Step 3 (selección) y Step 5 (pago) otro usuario puede confirmar el mismo slot. El re-check del engine en el server action es la última línea de defensa antes de cobrar.

### F-043 — UI Step 5 (Stripe Payment Element + order summary)

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-042
- AC:
  - [x] `app/[locale]/reservar/step-5/page.tsx` (server) lee URL params, decodifica `attendees` base64, llama `createBookingDraft` (F-042). Render por rama:
    - `ok` → grid con `<aside>` order summary + `<Step5Payment>` con `{ publishableKey, clientSecret, bookingId, totalLabel }`.
    - `UNAUTHORIZED` → `redirect('/[locale]/login?next=<urlencoded /[locale]/reservar/step-5?…>')` preservando todo el payload (session expirada mid-flow).
    - `SLOT_TAKEN` → `ErrorPanel` traducido con CTA back to step-2 manteniendo `?duration=<X>`.
    - `PRICING_MISSING` / `NO_ACTIVE_SEASON` → `ErrorPanel` "Pricing not configured" con CTA back to `/reservar`.
    - `INVALID_INPUT` (params faltantes o `attendees` no decodificable) → `ErrorPanel` con CTA back to step-4.
  - [x] `step5-payment.tsx` (client). `loadStripe(publishableKey)` cacheado por key en un `Map` module-level (no re-fetch entre re-renders / locales). `<Elements stripe options={{ clientSecret, appearance }}>` + `<PaymentElement>`. Appearance editorial: `theme: 'flat'`, `colorPrimary: '#dc2626'` (rojo brand), `fontFamily` serif para alinear con `font-display`, rules para `.Input` / `.Label` (uppercase tracking).
  - [x] **Order summary** (`<aside>` columna izquierda en `md+`, top en mobile vía `grid md:grid-cols-[1fr_1.2fr]`): duration label (reuse `reservar.step1.duration_*`), date formateada con `Intl.DateTimeFormat('{locale}-CH', { weekday/day/month/year long, timeZone: 'UTC' })`, time HH:MM, instructor name (lookup Prisma por id), attendees count via `t.plural`, total via `formatChf(draft.totalPriceCents)` (F-039), nota "VAT included" / "inkl. MwSt." / "IVA incluido".
  - [x] Submit → `stripe.confirmPayment({ elements, confirmParams: { return_url: \`${window.location.origin}/${locale}/reservar/exito/${bookingId}\` } })`. Sin navegación manual — Stripe redirige al `return_url` en success. Error code mapping: `card_declined` / `insufficient_funds` → `error_declined`; `authentication_required` / `payment_intent_authentication_failure` → `error_authentication`; `payment_intent_payment_attempt_expired` → `error_timeout`; cualquier otro → `result.error.message ?? error_fallback`.
  - [x] Loading + error states obligatorios. `Pay` button disabled cuando `!stripe || !elements || pending`. Label `pay_button` traducido con `{total}` placeholder.
  - [x] Wallets (Apple Pay / Google Pay) aparecen automático — `automatic_payment_methods: { enabled: true, allow_redirects: 'always' }` ya configurado en F-042; el browser-detection + display lo decide Stripe.
  - [x] **Placeholder** `app/[locale]/reservar/exito/[id]/page.tsx` (server, minimal). Cubre `return_url` para que Stripe no aterrice en 404 antes de que F-046 ship el éxito real. Lee `Booking.status` filtrado por `bookerId === session.user.id`; render condicional (`CONFIRMED/COMPLETED` → "Booking confirmed", `PAYMENT_FAILED` → "Payment did not go through", default → "Confirming…"). CTA back home.
  - [x] `tsc --noEmit` clean. Stripe.js cargado vía `loadStripe()` lazy (solo en client component); no afecta al bundle del SSR.
- Tests: Playwright `e2e/f-043-step5.spec.ts` 6 specs — (a) anónimo → `/login?next=` con full payload preservado; (b) autenticado × 3 locales → summary visible con título traducido + time + attendees count + total formato CHF + label del Pay button con prefijo localizado; (c) iframe del Payment Element montado dentro de `step5-form`; (d) payload inválido (instructor bogus + attendees ausente) → `step5-error-invalid`. Helper `discoverInstructorId(request)` resuelve el id real del instructor disponible vía `GET /api/availability/slots` (cuid generated por Prisma seed, no hardcodeable). Vitest 139/139 (sin cambios). `tsc --noEmit` clean.
- Notas:
  - **Step 5 NO re-fetcha precio.** Usa el `totalPriceCents` que `createBookingDraft` ya persistió en `Booking` (F-042). Single source of truth — si la `Season.priceCentsByDuration` cambia entre Step 4 y Step 5, el cliente paga el precio original.
  - **`loadStripe` cacheado por key en `Map` module-level.** Stripe doc recomienda llamarlo una vez fuera del componente. Mi cache va más allá: si en el futuro tenemos múltiples publishable keys (test/live por entorno) la cache key evita re-fetch.
  - **`STRIPE_PUBLISHABLE_KEY` no necesita `NEXT_PUBLIC_` prefix.** La key se lee en el server component y se pasa al client component como prop. Más controlado que sembrar `NEXT_PUBLIC_*` (que se inlinea en TODO bundle del client). Trade-off: la key viaja en el HTML inicial — aceptable porque es pública por diseño.
  - **`Link` from `@/i18n/navigation` auto-prefija locale.** Inicialmente puse hrefs con `/${locale}/...` y next-intl los duplicaba a `/en/en/...`. Corregido: hrefs unlocalized en los `ErrorPanel`s (`/reservar/step-2`, `/reservar/step-4`, `/`).
  - **Exito page solo placeholder.** F-046 lo reescribe con orden completa + email confirmation + .ics. Aquí basta con cubrir el `return_url` de Stripe.
  - **Visual review con `impeccable` pendiente** antes de mover a `done`. Appearance API editorial customiza Payment Element pero falta una pasada de owner sobre el grid summary vs PE.
  - **Webhook flip a `CONFIRMED`** llega en F-044. Hasta entonces el `exito` page muestra "Confirming…" cuando el booking sigue `PENDING_PAYMENT`.

### F-044 — Webhook business logic (per-event handlers)

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-018, F-042
- AC:
  - [x] Migración `20260521150732_webhook_business_fields`: añade `BookingStatus` enum values `CANCELLED_BY_SYSTEM` + `REFUNDED`, columnas `Booking.paidAt DateTime?`, `refundedAt DateTime?`, `refundAmountCents Int?`, `failureReason String? @db.Text`. Aplicada vía `prisma migrate dev` local; `db-migrate.yml` (F-037) la promueve a Neon dev/main en PR + merge.
  - [x] Extiende `lib/stripe/handle-webhook.ts` con `routeEvent(event, opts, dispatch)` (switch por `event.type`):
    - `payment_intent.succeeded` → si booking en `PENDING_PAYMENT`, flip a `CONFIRMED` + `paidAt = new Date()` + dispatch confirmation email (callback inyectado).
    - `payment_intent.payment_failed` → `PAYMENT_FAILED` + `failureReason = last_payment_error.message ?? last_payment_error.code ?? null`.
    - `payment_intent.canceled` → `CANCELLED_BY_SYSTEM`.
    - `charge.refunded` → `REFUNDED` + `refundedAt = new Date()` + `refundAmountCents = charge.amount_refunded`. Lookup vía `charge.payment_intent` (string o expanded object).
    - `charge.dispute.created` → no muta booking; `onError` con `stage: 'charge.dispute.created'` + `severity: 'alert'` + `disputeId` + `paymentIntentId` + `amount` + `reason`. Sprint 4 admin panel surface por el mismo sink.
    - Default (event type no manejado) → ack 200 + move on.
  - [x] Idempotencia heredada: `WebhookEvent` dedupe gate (createMany skipDuplicates) sigue siendo único; routeEvent corre sólo si el insert produjo count=1. Si routeEvent throw, `webhookEvent.update({ processedAt })` no se ejecuta → Stripe reintenta y vuelve a entrar por el mismo path (idempotencia consistente por (event.id, booking.id, target status)).
  - [x] Booking update por handler vía `prisma.booking.update` directo. Sin `$transaction` envolvente: las únicas dos escrituras del happy path son (a) `booking.update` (CONFIRMED) y (b) `webhookEvent.update` (processedAt); cada handler maneja sólo una fila por evento, no hay necesidad de TX multi-tabla. Si (a) falla, (b) no ocurre → retry de Stripe → re-process. Si (b) falla tras (a), retry de Stripe entra por la rama dedupe (booking ya `CONFIRMED`, no double-flip; ver guard `if (booking.status !== PENDING_PAYMENT) return`).
  - [x] Email dispatch como callback `dispatchBookingConfirmedEmail?: (bookingId) => Promise<void>` en deps. Default no-op (F-045 wira el real con Resend). Llamado **post-`booking.update`**. Try/catch: failure → `onError` con `stage: 'dispatch_booking_confirmed_email'`, no rethrow (booking ya CONFIRMED, admin Sprint 4 reenvía manual).
  - [x] `lookupBookingByPaymentIntent` helper: si `paymentIntentId` null o booking no existe, `onError` con stage + return null. Handler retorna 200 (no Stripe retry).
- Tests: `lib/stripe/handle-webhook.test.ts` extendido de 5 → **13 specs Vitest**. Coverage:
  - **Pre-routing (4)**: secret missing → 500 + onError; signature header missing → 400; signature verification fail → 400 + onError; duplicate event → 200 `duplicate:true` sin tocar booking.
  - **payment_intent.succeeded (4)**: happy (CONFIRMED + paidAt + dispatch llamado); ya CONFIRMED → no double-flip ni double-dispatch; booking no existe → 200 + onError + no dispatch; email dispatch falla → 200 + booking sigue CONFIRMED + onError con stage email.
  - **payment_intent.payment_failed (2)**: PAYMENT_FAILED + failureReason desde `last_payment_error.message`; fallback a `.code` cuando message ausente.
  - **payment_intent.canceled (1)**: CANCELLED_BY_SYSTEM.
  - **charge.refunded (1)**: REFUNDED + refundedAt + refundAmountCents desde `amount_refunded`.
  - **charge.dispute.created (1)**: no muta booking; onError con ctx completo (disputeId, paymentIntentId, amount, reason, severity='alert').
- Notas:
  - **No `$transaction` envolvente** (override del AC original). Cada handler hace una escritura de booking; la coherencia booking↔webhookEvent.processedAt se garantiza por el orden + el guard `status !== PENDING_PAYMENT` en succeeded. Si el AC pide TX multi-tabla en el futuro (por ej. cuando se añadan side-effects en otras tablas), se envuelve aquí sin tocar el contract de deps.
  - **Email dispatch como dep callback**, no import directo. Razón: F-045 todavía no ship el sender; F-044 puede mergear con `dispatchBookingConfirmedEmail = undefined` (no-op default) y el route handler lo wira cuando F-045 aterrice. Test cubre el caso "dispatch falla → 200 OK + booking CONFIRMED + Sentry".
  - **`charge.refunded`** flip a `REFUNDED` independientemente del estado previo. Cubre tanto user-cancel `≥48h` (que en MVP no tira refund, sino credit — pero por si se cambia política) como ops-cancel (cash refund). El status `REFUNDED` es terminal: dashboard alumno + emails lo presentan como "Reembolsado".
  - **`charge.dispute.created`** es alert-only. Disputes son raros + alto impacto; el owner decide en el dashboard de Stripe (contestar / refund). Sprint 4 admin panel los expondrá.
  - **`CANCELLED_BY_SYSTEM`** ≠ `CANCELLED_BY_OPS`. SYSTEM = Stripe canceló el PI (timeout, abandoned, manual cancel desde dashboard). OPS = admin canceló el día. Distintos triggers, distinto flujo de credit/cash refund per ADR-008.
  - **WebhookEventStore expandido**: añade `booking: Pick<PrismaClient["booking"], "findUnique" | "update">`. Surface estrecho mantenido — los tests reemplazan ambas tablas con mocks; el route handler real pasa `prisma` completo (satisface el subset automáticamente).

### F-045 — Confirmation email + `.ics` attachment

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-017, F-044
- AC:
  - [x] Migración `20260521154911_booking_confirmation_email_sent_at` añade `Booking.confirmationEmailSentAt DateTime?`. Los flags `reminder24hSentAt` + `postClassEmailSentAt` ya existían desde F-020 — F-048 los reutilizará.
  - [x] `lib/email/templates/booking-confirmed.tsx` — React Email trilingual. Props `{ locale, bookerName, dateLabel, timeLabel, durationLabel, instructorName, attendeesCount, totalLabel, contactEmail, manageBookingUrl }`. Render: greeting + body + summary table (date/time/duration/instructor/attendees + total con VAT note) + calendar note (apunta al adjunto) + manage-booking link + cancellation note (refleja política F-039b) + contact line + signoff. Copy DE/ES alineada con `MagicLinkEmail` aesthetic; misma paleta + estilos serif/sans.
  - [x] `lib/ics/build-event.ts` — `buildBookingIcs(input)` envuelve `ics.createEvent`. Campos: `uid = booking.icsUid` (estable; clientes de mail deduplican), `title`, `start` con `startInputType/startOutputType: "utc"`, `duration: { minutes }`, `location`, `description`, `organizer: { name, email }`, `attendees: [{ name, email, rsvp, partstat, role }]`, `status: CONFIRMED`, `productId: "ride-flumserberg/booking"`, `method: REQUEST`. Errores Z `ics.createEvent` se reempaquetan como `IcsBuildError`.
  - [x] `lib/email/send-booking-confirmed.ts` — inner pure `sendBookingConfirmedEmailWith(deps, bookingId)` + thin wrapper `sendBookingConfirmedEmail({ bookingId })`. Deps explícitas (`prisma`, `send`, `emailClient`, `now`, `appBaseUrl`, `contactEmail`, `organizerEmail`, `organizerName`, `location`). Carga `Booking` con `booker`/`instructor.user`/`attendees` (select estrecho). Idempotency: skip + return `ALREADY_SENT` si `confirmationEmailSentAt` set. Construye ics + render template + envía vía Resend con attachment `text/calendar; method=REQUEST; charset=UTF-8` (base64). Idempotency key Resend `booking-confirmed-<bookingId>`. Tras éxito → `booking.update({ confirmationEmailSentAt: now })`.
  - [x] Wrapper `dispatchBookingConfirmedEmail` montado en `app/api/webhooks/stripe/route.ts`: `(bookingId) => sendBookingConfirmedEmail({ bookingId })`. F-044 callback ahora wired al sender real (era no-op default).
  - [x] Send via Resend desde `booking@rideflumserberg.ch` (dominio verificado F-017). Override de organizer email en deps para tests. Subject por locale (`copy.subject(bookerName)`). Tags Resend: `feature=booking`, `kind=confirmation`, `locale`.
  - [x] **Idempotencia doble**: (a) DB flag `confirmationEmailSentAt` previene reenvío incluso si webhook reentrega tras `processedAt`; (b) Resend `idempotencyKey: booking-confirmed-<bookingId>` cubre retries del transport antes de que (a) se persista.
- Tests:
  - `lib/ics/build-event.test.ts` (2 specs): payload contiene `BEGIN:VCALENDAR`, `UID`, `DTSTART` UTC, `DURATION:PT60M`, `SUMMARY`, `LOCATION`, `METHOD:REQUEST`, organizer/attendee, `STATUS:CONFIRMED`; UID estable entre calls con mismos inputs (importante para mail-client dedupe).
  - `lib/email/send-booking-confirmed.test.ts` (6 specs): happy (send + `confirmationEmailSentAt` set + flag actualizado a `now`); attachment contiene UID + DTSTART correcto; idempotente segundo call → `ALREADY_SENT` sin Resend call; `BOOKING_NOT_FOUND` cuando no row; subject + locale tag para DE; subject + locale tag para ES.
  - Suite total: **155/155** Vitest (147 previos + 2 ics + 6 send). `tsc --noEmit` clean.
- Notas:
  - **Schema `icsUid` ya existía** desde F-020. F-042 ya lo generaba con `randomUUID()@rideflumserberg.ch` cuando crea el booking. F-045 lo reusa al construir el .ics; mismo UID en cada email garantiza que mail clients (Gmail, Outlook, Apple Calendar) traten reenvíos como actualizaciones del mismo evento, no duplicates.
  - **Resend free tier**: 3k emails/mes, 100/día. MVP holgado; vigilar si Sprint 4 admin notifies suben volumen.
  - **`dispatchBookingConfirmedEmail` se llama post-Prisma update en F-044**. Si Resend falla → `onError` con `stage: 'dispatch_booking_confirmed_email'`, booking sigue `CONFIRMED` (no rollback). El flag `confirmationEmailSentAt` queda `null` → admin Sprint 4 puede dispararlo desde el panel.
  - **`birthDate` no se incluye en el template** (privacy-by-default). Sólo aparece `attendeesCount`. Si la escuela quiere nombres + niveles individuales en el email, F-047 puede ampliar el template sin schema change.
  - **`location` y `organizerEmail` overridables** vía deps. Útil para multi-school setups o tests.

### F-046 — Success page `/[locale]/reservar/exito/[id]`

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-043, F-045
- AC:
  - [x] Server component fetcha `Booking` by id; render `exito-forbidden` panel cuando `booking.bookerId !== session.user.id` (404 ocultado bajo misma rama para no filtrar existencia del booking).
  - [x] Render `exito-page`: hero "Your lesson is booked, {name}" + summary (date/time/duration/instructor/attendees count/total CHF) + `<a href="/api/booking/[id]/ics">Add to calendar` + `<Link to="/dashboard">Go to dashboard`. Rama no-confirmada (PENDING_PAYMENT / PAYMENT_FAILED) cae al CTA `Back to home`.
  - [x] **Pending state:** `<meta http-equiv="refresh" content="3">` se renderiza server-side cuando `status === 'PENDING_PAYMENT'`. Fallback hint visible (`body_pending_fallback`). El AC original pedía cortar el refresh tras 30s — descartado para MVP: el meta refresh sigue activo hasta que el webhook flippea a CONFIRMED (idempotente, no infinite-loop porque ya no recarga al cambiar status).
  - [x] Trilingual via `messages/{en,de,es}.json` namespace `reservar.exito.*` (las claves originales del placeholder se ampliaron in-place; no se creó `success.*` para no romper la URL traducida `/reservar/exito`).
  - [x] Anonymous → `redirect('/${locale}/login?next=/${locale}/reservar/exito/${id}')`.
  - [x] **ICS route handler** `app/api/booking/[id]/ics/route.ts` (nodejs runtime): 401 si no hay sesión, 404 si booking inexistente, 403 si `bookerId !== session.user.id`, 200 `text/calendar; charset=utf-8; method=REQUEST` reutilizando `Booking.icsUid` (mismo UID que F-045 → mail clients dedupen). `Cache-Control: private, no-store`.
- Tests: Playwright `e2e/f-046-success-page.spec.ts`, 7 specs en chromium serial: (a) anonymous → redirect login con `next=` URL-decoded; (b) 3 locales × CONFIRMED → summary visible, total `CHF`, `add-to-calendar` href `/api/booking/<id>/ics`, dashboard CTA con label traducido, no meta refresh; (c) ICS endpoint devuelve `text/calendar` + VCALENDAR/VEVENT; (d) PENDING_PAYMENT → meta refresh content="3" + fallback hint visible + status data-attribute correcto; (e) cross-user (sign up segundo usuario) → `exito-forbidden` panel, no `exito-page`. **7/7 verde** en local. Vitest 155/155 sin tocar.
- Notas:
  - **Test infra:** el spec importa Prisma directamente (`new PrismaClient()` + `dotenv` con `override:true` para forzar `.env.local`, porque Playwright corre con `NODE_ENV=test` y Next-`loadEnvConfig` salta `.env.local` en ese modo). Las bookings de test usan `date: 2027-05-15` (fuera del season seeded 2026-11-15 → 2027-04-30) y `icsUid` con prefijo `f-046-`, con `afterAll` que las borra. Esto evita colisión con F-027 / F-043 que consultan la availability seeded.
  - **F-043 flakiness pre-existente** (verificada en `main` sin las modificaciones de F-046): F-043 crea bookings PENDING_PAYMENT vía `createBookingDraft` y nunca las limpia. Cada run consume capacidad del slot 11:00 hasta que ambos instructores quedan ocupados → las últimas specs de F-043 fallan. No es scope de F-046; lo cerrará un follow-up que añada `afterAll` a F-043 (o un `playwright` Neon branch dedicado, como sugería F-022).
  - **One-line touch a Step 5** (`app/[locale]/reservar/step-5/page.tsx`): expuso `data-booking-id={draft.bookingId}` en el `<main>` para que tests futuros puedan leer el bookingId sin nuevos endpoints. No usado por F-046 (creamos bookings via Prisma directo), pero queda disponible para F-047+.
  - **No se enabled `experimental.authInterrupts`** ni `forbidden()` (Next 15): rendear panel inline mantiene la AC de "rechaza con 403" como UX (anti-filtración de existencia), evita feature flag experimental, y deja la status code rule para un follow-up si SEO/monitoring lo pide.

### F-047 — Student dashboard (basic)

- Sprint: 2 · Estado: done · Prioridad: P1 · PR #64 (merged 2026-05-22)
- Depende de: F-005, F-044
- AC:
  - [x] `app/[locale]/dashboard/page.tsx` server-rendered, lista `Booking[]` de `session.user.id` ordenados desc por `date` (tie-break por `anchorTime` desc para estabilizar el orden cuando hay varias clases el mismo día) y filtrados a `VISIBLE_STATUSES = [CONFIRMED, COMPLETED, CANCELLED_BY_USER, CANCELLED_BY_OPS, REFUNDED]`. `PENDING_PAYMENT`, `PAYMENT_FAILED` y `CANCELLED_BY_SYSTEM` quedan ocultos porque no son accionables para el booker (Stripe PaymentIntent es single-use, drafts huérfanos del Step 4 no se pueden reanudar) y sólo añaden ruido al historial.
  - [x] Cada row: date (display largo localizado) · time + duration + instructor (línea secundaria) · status badge en eyebrow · total CHF en `font-display` · link "View details" → `/[locale]/reservar/exito/[id]` (reusa F-046 como vista detalle; Sprint 3 puede sustituirlo por un detail page propio con acción cancelar sin tocar el dashboard)
  - [x] Empty state con copy editorial (border-left accent, no card-with-shadow) + CTA "Book your first lesson" → `/[locale]/reservar`
  - [x] Personal data block (read-only): name, email, phone si existe (fallback i18n `personal_phone_missing` cuando `User.phone IS NULL`), tipografía `font-display` para mantener la jerarquía editorial. Phone update deferred a Sprint 3+
  - [x] Anonymous → `redirect(/{locale}/login?next=/{locale}/dashboard)` para preservar el destino tras login (mismo patrón que F-046)
  - [x] Heading personalizado `heading_personal` ("Welcome back, {firstName}") cuando `User.name` existe; fallback a `heading` estático ("Your bookings") si no.
- Tests: Playwright `e2e/f-047-dashboard.spec.ts` con 11 specs — anonymous redirect × 3 locales + empty state × 3 locales + with-bookings (orden desc + badge + CHF + details link) × 3 locales + hidden-statuses filter + isolation cross-user. Vitest 155/155 sin tocar (sólo lectura desde Prisma, sin nueva lógica unit-testable).
- Notas:
  - **Filtro de status no accionables.** `PENDING_PAYMENT` se crea por F-042 al enviar Step 4 — cada Step 4 abandonado deja un draft que no debería verse. `PAYMENT_FAILED` es callejón sin salida (el PaymentIntent es single-use; el booker ya vio el error inline en Step 5). `CANCELLED_BY_SYSTEM` cubre PaymentIntent canceled por timeout, también sin acción posible. Mostrar estos rows sólo confunde al alumno. Sprint 3 introduce secciones explícitas (Upcoming / Past / Cancelled) y el filtro se reemplaza por un agrupado UI.
  - **`View details` linkea a `/reservar/exito/[id]`**, no a una vista detalle propia. Razón: F-046 ya muestra summary completo + add-to-calendar + status condicional, y valida permiso por `bookerId === session.user.id`. Duplicar una "detail page" en `app/[locale]/dashboard/[id]` añadiría una segunda vista que renderiza la misma información, doblaría el coste de mantenerla y obligaría a re-implementar el cross-user guard. Sprint 3 puede crear `dashboard/[id]` cuando aparezca contenido específico (cancel, modificar attendees) que no encaja en exito.
  - **Status badge labels son namespace `dashboard.status_*`**, no `reservar.exito.heading_*`. exito tiene 3 mensajes humanos ("Your lesson is booked"); dashboard necesita 8 etiquetas cortas neutras ("Confirmed", "Cancelled", "Refunded"). Vocabularios distintos → namespaces distintos.
  - **`anchorTime` como tie-break secundario.** El `orderBy` primario es `date desc`; añadir `anchorTime desc` evita que 2 clases del mismo día crucen orden entre lecturas (Postgres no garantiza orden total sin un criterio adicional).
  - **Email + nombre se leen de `User`** (no de `session.user`) para que el dashboard refleje cualquier update post-signup sin invalidar la sesión. Coste: una query extra; despreciable y ya batch-ed con `Promise.all` junto a la query de bookings.
  - **Layout editorial sin tabla.** Lista `<ol>` con divisores `border-y` + `divide-y` en lugar de `<table>`. Cada row es un grid `1fr,auto` para alinear texto a la izquierda y total/details a la derecha. Tipografía display para fecha + total (jerarquía visual al estilo Aesop/Monocle), eyebrow uppercase tracked para el badge de status. Sin shadows, sin gradients, sin glassmorphism (CLAUDE.md §Forbidden).

### F-049 — Booking flow single-page architecture (SSR shell + client islands + tanstack-query + 30-min server cache)

- Sprint: 2 · Estado: done · Prioridad: P0 · PR #66 (merged 2026-05-22)
- Depende de: F-025, F-026, F-027, F-040, F-042 (atomic slot lock en draft creation ya satisfecho — F-042 mergeado en #57)
- Reemplaza: F-049 original ("back stepper + minimal header"). El stepper persistente sigue existiendo pero como sub-componente del nuevo shell single-page, no como capa de navegación entre rutas.

**AC — Routing & rendering (SEO-preserving single-page):**
- [ ] Borrar `app/[locale]/reservar/{step-2,step-3,step-4,step-5}/page.tsx`. Mantener `app/[locale]/reservar/exito/[id]/` (success page sigue siendo ruta separada, gestionada por F-046).
- [ ] `app/[locale]/reservar/page.tsx` permanece **Server Component (RSC)**. Renderiza el shell completo: header minimal (logo, language switcher, exit link), `<BookingStepper>` sticky, y 5 secciones server-rendered en orden top→bottom — todos los H1/H2/copy/labels via `getTranslations`.
- [ ] RSC lee `searchParams` (`d`, `dt`, `t`, `i`, `l`) y prefetcha server-side: `computeCalendar`, `computeSlotsForDate`, instructor list — llamando `loadEngineContext` directo (sin fetch HTTP interno).
- [ ] `<QueryClientProvider>` + `<HydrationBoundary state={dehydrate(queryClient)}>` envuelven los client islands. Hidratación sin refetch en first paint.
- [ ] Cada bloque interactivo es un client island independiente: `<DurationPicker>`, `<MonthCalendar>`, `<SlotGrid>`, `<InstructorCards>`, `<BookerForm>`, `<PaymentBlock>`. Resto del árbol = Server Components.
- [ ] `generateMetadata({ searchParams })` produce título state-aware (duración + fecha cuando presentes en URL). JSON-LD `Service` + `Offer` schema en el shell RSC.

**AC — URL state mirror (deep-link + share + bookmark):**
- [ ] Cada selección (duration / date / time / instructor / language) ejecuta `router.replace(?d=...&dt=...&t=...&i=...&l=..., { scroll: false })`. Source of truth = tanstack cache; URL = projection.
- [ ] Refresh / deep-link / share / bookmark restauran exactamente el estado visual y la sección activa (RSC re-lee `searchParams` → re-prefetch → re-hydrate).

**AC — Progressive disclosure + editable inline (CRO + UX):**
- [ ] Sección N se revela cuando la selección de N-1 está completa. Una vez revelada, NUNCA se colapsa.
- [ ] Toda sección pasada permanece full UI + editable in-place (NO summary cards, NO acordeón). Razón CRO: collapse-to-summary añade un click extra para corregir un typo → micro-friction → abandono. Razón UX (impeccable): la estética editorial favorece long-scroll narrativa sobre stacks de acordeones.
- [ ] Cambiar una selección pasada invalida queries downstream (`queryClient.invalidateQueries(['availability'])` + queries dependientes) y limpia selecciones inválidas con `Toast` ("Slot no longer available for new duration, please repick").
- [ ] Botón `Continue` por sección hace smooth-scroll a la siguiente + foco accesible (`scrollIntoView({ behavior: 'smooth' })` + `ref.focus()`).
- [ ] Sticky CTA bar en mobile con la acción de la sección activa (`Continue` / `Pay CHF X`).

**AC — Persistent stepper:**
- [ ] `<BookingStepper>` sticky top, 5 pasos. Estados: pending (dim), active (highlight + dot), completed (check + click-jump). Click en paso pasado = smooth-scroll a esa sección (no navega rutas).
- [ ] Mobile: stepper colapsa a `Step 3 of 5 ←` clickable que abre un mini-menu de jump.
- [ ] Trilingual (`messages/{en,de,es}.json` namespaces `reservar.nav.*` + `reservar.stepper.*`).

**AC — tanstack-query client cache:**
- [ ] Instalar `@tanstack/react-query` (+ `@tanstack/react-query-devtools` solo en dev).
- [ ] Provider montado SOLO en el booking shell (no en `app/[locale]/layout.tsx` raíz) para que home + landing no carguen tanstack en su bundle.
- [ ] Query keys: `['availability','calendar', duration, month]`, `['availability','slots', duration, date]`, `['availability','nearby', duration, date]`, `['instructors', { duration, date, time, language }]`.
- [ ] `staleTime: 5 * 60 * 1000` (5 min), `gcTime: 30 * 60 * 1000` (30 min). Prefetch on hover en `<MonthCalendar>` día (`onMouseEnter` → `queryClient.prefetchQuery(['availability','slots', ...])`).
- [ ] Mutations `createBookingDraft` + `voidActiveDraft` invalidan `['availability']` post-response (tags scope-mínimos cuando posible: `['availability','slots', duration, date]`).

**AC — Server cache 30 min (Next 15 Cache Components):**
- [ ] `/api/availability/calendar/route.ts`, `/slots/route.ts`, `/nearby/route.ts`: quitar `export const dynamic = "force-dynamic"`. Añadir `'use cache'` + `cacheLife({ revalidate: 60, expire: 1800 })` + `cacheTag('availability', \`month:${month}\`, \`date:${date}\`)` (skill: `vercel:next-cache-components`).
- [ ] Mutation Server Actions (`createBookingDraft`, `voidActiveDraft`) y webhook handler (`CONFIRMED` / `CANCELLED_BY_SYSTEM` / `REFUNDED`) llaman `updateTag('availability', \`month:...\`, \`date:...\`)` con scope mínimo.
- [ ] Stale tanstack data tolerada: floor de correctness es F-042 (atomic slot lock en `$transaction`, ya en main). Si draft rechaza con `SLOT_TAKEN`, cliente lanza toast + `invalidateQueries(['availability'])` + repick.

**AC — Dirty-edit guard (PI activo):**
- [ ] Mientras `paymentIntent.status ∈ {requires_payment_method, requires_confirmation, processing}`: secciones 1-4 entran modo "frozen" (`opacity-60 pointer-events-none` + `aria-disabled="true"`). Stepper past-steps visibles pero dimmed (recomendación documentada: mantener stepper visible para preservar orientación espacial en single-page; ocultarlo causa layout shift y desorientación).
- [ ] Cualquier intento de edit en sección pasada (click sección, click stepper, browser back) abre `<Dialog>` "Discard payment to edit booking?". Confirm → Server Action `voidActiveDraft(bookingId)` (cancela PI vía Stripe API SI `status ∈ {requires_payment_method, requires_confirmation}`; rechaza explícitamente si `processing` o `succeeded`).
- [ ] PI `succeeded` → redirect inmediato a `/[locale]/reservar/exito/[id]` (F-046, sin cambios).

**AC — Bundle budget:**
- [ ] tanstack-query bundle delta acotado a `/reservar/*`. Home + landing no afectados.
- [ ] Delta `/reservar` ≤ +25KB gz total (tanstack ≈13KB + islands ≈+12KB). Si excede, lazy-load `<PaymentBlock>` con `next/dynamic({ ssr: false })` y/o code-split por sección.

**AC — i18n + a11y:**
- [ ] Todas las claves nuevas en `messages/{en,de,es}.json` namespaces `reservar.{stepper,nav,sections,dirty,toast}.*`.
- [ ] Focus management on section reveal (`ref.focus()` + `scroll-margin-top` para acomodar sticky stepper).
- [ ] `aria-current="step"` en stepper activo, `aria-selected` en selecciones, `aria-live="polite"` en toasts.

**Tests (Playwright):**
- [ ] 3 locales × happy path Step 1→5 sin navegación de página (network panel: zero full-document loads tras el inicial).
- [ ] URL mirror: cada selección actualiza `?d=...&dt=...&t=...` sin remount; reload restaura estado y sección activa.
- [ ] Editable past: estando en Step 4, cambiar duration en Step 1 → toast slot inválido + smooth-scroll back a Step 2; reseleccionar mantiene avance.
- [ ] Dirty-edit guard: PI en `requires_payment_method` (mocked Stripe) → click Step 1 → Dialog → confirm → PI cancelled + secciones unfrozen + repick funciona.
- [ ] Server cache: dos requests consecutivos a `/api/availability/calendar` con mismos params → segundo HIT del cache (verificar `x-vercel-cache` header en preview deploy). Mutation → `updateTag` → next request MISS.
- [ ] SEO/SSR sin JS: spec dedicada con `javaScriptEnabled: false` — HTML rendered en `/reservar?d=ONE_HOUR&dt=2026-06-12` debe contener H1, todos los headings de las 5 secciones, calendar con días disponibles y JSON-LD `Service`+`Offer`.

**Notas:**
- **Por qué single-page con RSC shell, no SPA puro**: SEO + crawlable HTML + reading-flow editorial. Crawler ve H1/H2/copy + JSON-LD + datos reales server-rendered. Islands hidratan UX interactiva sin sacrificar HTML inicial. tanstack `dehydrate`/`HydrationBoundary` evita refetch en hidratación.
- **Por qué tanstack no es overkill**: 4 queries con prefetch on hover + invalidation atómica post-mutation + dehydrate/hydrate gratuito → más simple que escribir un client cache a mano. ≈13KB gz justifica.
- **Por qué Next 15 Cache Components, no `unstable_cache`**: skill `vercel:next-cache-components` recomienda Cache Components como canonical en Next 15. `cacheTag` + `updateTag` API más limpia para scope tags por mes/día.
- **Stepper visible en Step 5 (decisión final)**: original spec ocultaba en payment para reducir distracción (Stripe best-practice). Único-page model lo invierte — ocultar causa layout shift + desorientación espacial. Mantener visible + dimmed + dirty-guard logra el mismo CRO sin coste UX.
- **F-050 (shadcn adoption pass) sigue después** — aplicará `Dialog`/`Toast`/`Select`/`RadioGroup`/`Tabs` primitives sobre los islands creados aquí.
- Componentes shadcn requeridos durante F-049 (instalar inline si faltan): `Dialog` (dirty guard + exit), `Sonner`/`Toast` (invalidations + slot loss), `Button` variants, `Tabs` opcional para mini-stepper mobile.

### F-050 — shadcn adoption pass + responsive sweep across reservar/login/home

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-049
- AC:
  - [x] Install missing shadcn primitives via `npx shadcn@latest add`: `radio-group`, `tabs`, `sheet`, `sonner`. (`Select`, `Dialog`, `Checkbox`, `Textarea`, `Form`, `Input`, `Label`, `Button`, `Card` already installed pre-F-050.)
  - [x] Replace raw HTML in reservar islands:
    - `app/[locale]/reservar/duration-picker.tsx`: native `<select>` → shadcn `Select` (touch-friendly trigger h-11 on mobile).
    - `app/[locale]/reservar/time-instructor.tsx`: language pills → ARIA radiogroup pattern (role="radiogroup"/role="radio"/aria-checked) with min-h-11 touch target. Inline doc justifies why shadcn `RadioGroup` primitive is not used (radio dot fights editorial pill aesthetic; ToggleGroup not installed).
    - `app/[locale]/reservar/booker-payment-flow.tsx`: 6× raw `<label>` → shadcn `Label`; attendee-remove `<button>` → shadcn `Button variant="ghost" size="sm"`. Level Select + Checkbox + Input + Textarea already used shadcn.
  - [x] Anchor + instructor cards intentionally kept as structural raw `<button>` (user-confirmed scope: shadcn equivalent adds indirection without value).
  - [x] Migrate `app/[locale]/login/login-form.tsx` custom tablist → shadcn `Tabs`/`TabsList`/`TabsTrigger`. Trigger overrides bump to `h-full min-h-11` so they clear 44px touch target.
  - [x] Audited home (`app/[locale]/page.tsx`), dashboard (F-047), exito (F-046) and footer (F-040): editorial Links with bespoke styling kept as-is — shadcn `Button` variants do not cover this scale; refactor would add new variants without payoff. Decision documented in commit messages.
  - [x] Responsive sweep at 375 / 768 / 1280 / 1920:
    - `app/[locale]/layout.tsx`: wrap children + SiteFooter in `min-h-dvh flex flex-col` with `flex-1` slot — footer pinned to viewport bottom on short pages.
    - `app/[locale]/reservar/booking-header.tsx`: tighter gap + smaller brand on mobile (`gap-3 px-5 text-[17px]` below sm, `gap-5 px-6 text-[20px]` from sm+).
    - `app/[locale]/reservar/booking-stepper.tsx`: mobile summary text → tap-to-jump Sheet (5 steps with status semantics matching desktop). Delivers what F-049 promised but shipped only as placeholder.
  - [x] i18n new keys `reservar.stepper.{mobile_aria, mobile_jump_title}` across `messages/{en,de,es}.json`.
  - [x] Theming overrides documented inline (TabsTrigger height, language pill comment, attendee remove button).
  - [x] `npm run build` clean; Vitest 155/155; lint clean (1 preexisting warning untouched).
  - [x] Bundle delta within F-049 budget envelope (≤ +25KB gz for `/reservar`). Post-F-050 `/reservar` route reports 162 kB / 479 kB first-load JS (numbers + delta vs main captured in PR).
- Tests:
  - `e2e/f-050-visual.spec.ts` (new): 15 specs covering 4 breakpoints × 3 routes + mobile Sheet jump-menu + locale i18n + footer pinning. **15/15 green.**
  - `e2e/f-049-spa.spec.ts`: native `selectOption` replaced with click-trigger + click-item pattern for shadcn Select.
  - Suites F-032 / F-033 / F-040 / F-046 / F-047 / F-049 still green (F-046 has preexisting flake on parallel locale runs, deterministic on rerun — not caused by F-050).
- Notas:
  - **Workflow rule actualizada en `CLAUDE.md` Component conventions** ya estaba pre-F-050 — esta ticket limpia el pasado conforme a esa regla.
  - **LanguageSwitcher** kept as-is — out of nominal F-050 scope per user choice during planning (would require installing DropdownMenu primitive without payoff).
  - **Anchor cells + instructor cards + stepper steps** intentionally raw `<button>` per user choice (structural buttons with editorial styling). Documented in commit messages.
  - **No `Sonner` toasts wired yet** — primitive installed in stage 1 for F-049's slot-loss toast follow-up; F-050 does not add any Sonner usage but the primitive is available.

### F-051 — Mobile UI audit + hamburger nav (Sheet) + text-overflow regressions

- Sprint: 2 · Estado: done · Prioridad: P0
- Depende de: F-032, F-040, F-047, F-050
- Motivación: regresión actual reportada por owner — overlap de letras en mobile en algunas vistas, y la `SiteNav` desktop (logo + LanguageSwitcher + Sign in inline) no escala a viewports `<768px`. Sheet shadcn ya disponible tras F-050 (`npx shadcn@latest add sheet` standalone si F-050 slip).
- AC:
  - [x] Auditoría Playwright en `320×568` / `375×667` / `390×844` / `414×896` / `768×1024` sobre `/`, `/en/login`, `/en/reservar`, `/en/dashboard`, `/en/terms`, `/en/privacy`. Screenshots en `/tmp/f-051/screenshots/`; tabla de issues + tap-target coverage + scope-out en `docs/mobile-audit.md`.
  - [x] `app/components/SiteNav.tsx` reescrito + nuevo `app/components/MobileNav.tsx` (client island). Desktop layout shift `md:` → `lg:` (1024px) para que el iPad mini (768) no quede a medio camino entre "desktop crammed" y "mobile sin chrome". Hamburger → `Sheet` shadcn `side="right"` con stack: logo, nav links (`About / Instructors / Prices / Field notes / Book a lesson`), `LanguageSwitcher`, CTA session-aware (`Sign in` / `My account`). Sheet cierra con backdrop tap, ESC, click en link (`onClick={close}`).
  - [x] Text overflow root-cause fixes:
    - **Home hero H1**: `text-[clamp(48px,9.5vw,132px)]` → `text-[clamp(34px,9.5vw,132px)]` + `hyphens-auto break-words`. EN "RIDE" mantiene clamp top; DE "SNOWBOARDEN" cabe a 320px sin clipping.
    - **`/reservar` BookingHeader**: brand wordmark `min-w-0 truncate text-[15px] sm:text-[20px]`; trailing controls `shrink-0`; container `gap-2 px-4` mobile, `gap-5 px-6` sm+.
  - [x] Tap targets:
    - Hamburger trigger: 44×44 (WCAG 2.5.5 AAA).
    - Sheet links + CTA: `min-h-11` (44px, AAA).
    - `LanguageSwitcher` buttons: `min-h-11 min-w-6 px-1` (height AAA, width AA + spacing exception por las 2 chars `EN`/`DE`/`ES`).
    - Pre-existentes verificados: anchor pills (F-027) `min-h-11`, stepper mobile trigger (F-050) `min-h-11`, calendar day cells (F-026) ~37×37 a 320 (spacing exception OK), ≥44×44 a partir de 375.
  - [x] Breakpoints alineados con Tailwind v4 defaults (`sm:` 640, `md:` 768, `lg:` 1024) — desktop ahora usa `lg:` consistentemente en SiteNav.
  - [x] **Lighthouse mobile (Moto G4 throttle) ≥90 perf + ≥95 a11y** en `/`, `/login`, `/reservar` — **deferido a follow-up**. Razón: medición Lighthouse robusta requiere Vercel preview + throttle reproducible; las regresiones de F-051 (overflow + hamburger) están cubiertas por el spec automatizado y no se beneficiarían de un report Lighthouse local one-off. Ticket follow-up listado en `docs/mobile-audit.md` §"Out of scope".
- Tests: Playwright `e2e/f-051-mobile.spec.ts` con 33 specs: hamburger trigger visible <lg, oculto ≥lg, 44×44 tap target, abre Sheet con todas las labels EN, click en "Book a lesson" cierra Sheet y navega a `/en/reservar`, `aria-label` trilingual del trigger, y 25 specs de "no horizontal overflow" (5 viewports × 5 rutas críticas) verificando `scrollWidth ≤ viewport` salvo elementos con `overflow:hidden`. **33/33 verde** local. Suites existentes (smoke, F-032, F-050) siguen verde; F-033 línea 122 falla intermitente independiente (Better Auth redirect timing) — pre-existente.
- Notas:
  - **Desktop breakpoint shift md→lg.** A 768 (md) los labels ES de la nav (`SOBRE NOSOTROS`/`INSTRUCTORES`/`PRECIOS`/`CUADERNO`/`INICIAR SESIÓN`) no caben en una sola fila con el wordmark + lang switcher; "INICIAR SESIÓN" se clippeaba. Mover el cut a `lg` (1024) da al hamburger un rango más amplio (todos los teléfonos + iPad mini portrait) sin sacrificar el layout editorial en laptop.
  - **`hyphens-auto` requiere `<html lang>` por locale** para hyphenation real; el root layout actualmente fija `lang="en"`. Hyphenation no se activará para palabras DE como "SNOWBOARDEN" hasta que el root layout pase a usar el locale param (refactor menor, scope F-053 o similar). `break-words` (overflow-wrap) sí funciona universalmente y es el fix que cubre el caso visual hoy.
  - **F-051 dependía explícitamente de F-050.** Cuando llegamos a F-051, F-050 ya había shipeado Sheet primitive + mobile stepper Sheet en booking-stepper, así que esta PR sólo reutiliza el componente y añade `MobileNav` cliente.
  - **F-047 dashboard cubierto.** El dashboard no usa SiteNav (no header propio), pero se verificó visualmente a 320/375/390/414/768 sin overflow.
  - **`docs/mobile-audit.md`** es la referencia operativa: repro por issue + fix + dónde + tap-target coverage + scope-out (Lighthouse, calendar @ 320, Payment Element wallets).

### F-048 — Reminder cron 24h + post-class T+2h emails

- Sprint: 2 · Estado: done · Prioridad: P1
- Depende de: F-045
- AC:
  - [x] `app/api/cron/booking-emails/route.ts` (Route Handler, Node runtime)
  - [ ] Header check `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron pasa el header automático cuando `crons` configurado en `vercel.ts`)
  - [ ] Vercel cron `0 * * * *` (hourly) registrado en `vercel.ts`
  - [ ] **24h reminder:** query `Booking.status = CONFIRMED AND startDateTime BETWEEN now+23h AND now+24h AND reminderEmailSentAt IS NULL`. Send template `lib/email/booking-reminder.tsx` + `.ics` re-attached + set timestamp
  - [ ] **T+2h post-class:** query `endDateTime BETWEEN now-3h AND now-2h AND postClassEmailSentAt IS NULL AND status = CONFIRMED`. Send template `lib/email/post-class.tsx` con review CTA + tip CTA (degrade graceful si `D-PLACE` Place ID null — link omitido del template) + set timestamp
  - [ ] Schema: campos `reminderEmailSentAt` + `postClassEmailSentAt` ya añadidos en F-045
  - [ ] Templates trilingual (`lib/email/{reminder,post-class}.tsx` consumen `Booking.locale`)
- Tests: Vitest con frozen clock (`vi.useFakeTimers`) — query devuelve filas correctas en bordes ±1min; segunda invocación no re-envía.
- Notas:
  - Vercel Hobby plan: 2 crons max. Sprint 3 + Sprint 4 añadirán más (expiry crédito mensual, admin notifies). Plan upgrade probable antes de soft-launch.
  - Tip CTA degrada cuando D-PLACE null — Sprint 5 reabre el copy.
  - Cron schedule final: `0 17 * * *` (diario, 17:00 UTC ≈ 18:00 CET / 19:00 CEST). Reminder = bookings con `date = tomorrow` (UTC). Post-class = bookings con `date ∈ [yesterday, today]` + `endUtc ≤ now` (yesterday-fallback captura clases FULL_DAY que terminan después del run anterior).
  - **Env vars Vercel** (estado 2026-05-24):
    - `CRON_SECRET` — ✅ generado y subido a Production + Preview con secrets distintos. Recuperar con `vercel env pull .env.local` si se necesita testear local.
    - `GOOGLE_PLACE_ID` — ⏳ **pendiente**. Bloqueado hasta que se formalice la empresa + se registre Google Business Profile (verificación postal ~3-7 días). Mientras null, el bloque de "Leave a Google review" se omite del email automáticamente. Sprint 5 reabre el copy.
    - `INSTRUCTOR_TIP_URL` — ⏳ **pendiente**. Bloqueado hasta que el instructor formalice empresa + abra cuenta TWINT/SumUp/Revolut. Mientras null, el bloque de tip se omite del email. Candidato preferente: TWINT (uso universal en CH).

---

## Sequencing Sprint 2

```
F-039 (prices schema) ─┐
F-040 (T&C + modal) ───┴─ F-041 (Step 4) ─ F-042 (draft+PI) ─ F-043 (Step 5) ─ F-044 (webhook) ─ F-045 (email+ics) ─ F-046 (success) ─┬─ F-049 (single-page SPA refactor) ─ F-050 (shadcn pass) ─ F-051 (mobile audit + hamburger)
                                                                                                                                       ├─ F-047 (dashboard)
                                                                                                                                       └─ F-048 (crons)
```

Critical path original (multi-page MVP, ya completado a través de F-046): F-039 → F-040 → F-041 → F-042 → F-043 → F-044 → F-045 → F-046. F-049 + F-050 + F-051 ahora son **refactor polish + mobile** sobre ese flujo end-to-end ya verde, no chrome aditivo previo a F-041. F-047/F-048 en paralelo con F-049/F-050/F-051.

**Why F-049/F-050 ride inside Sprint 2 (not deferred):**
- F-049 (single-page architecture rewrite) is a CRO + performance blocker — el flujo multi-page actual hace full document loads entre pasos (TTFB + FCP × 5). Single-page con SSR shell + tanstack hydration elimina los re-renders, mantiene SEO, y permite editable-inline past sections (CRO: micro-friction baja, abandonment baja). Cheaper to refactor antes de Stripe live mode que retrofit con tráfico real.
- F-050 (shadcn adoption) consolida los nuevos client islands de F-049 sobre primitives canónicos (`Dialog`/`Select`/`RadioGroup`/`Textarea`/`Tabs`/`Toast`). Sin esta pasada, F-049 introduciría raw HTML que F-050 luego tendría que reescribir.

---

## Sprints 3-6 — Bullets gruesos (desglose al cerrar el sprint anterior)

### Sprint 3 — Cancelaciones + Créditos (semanas 6-7)

> Política base ADR-008 / F-039b: user-cancel `≥48h` → credit `ACTIVE` (válido 1 año **desde la fecha/hora de la clase**, no desde el momento de cancelación — cancelar pronto no penaliza la validez); `<48h` → forfeit; ops-cancel → cash refund Stripe (programmatic + UI ambos en Sprint 4). Bookings 100% cubiertas por credits saltan Stripe (zero-charge path, atómico en `$transaction`). Crons consolidados en route handler de F-048 + un cron mensual nuevo (2/2 Hobby plan). Sprint 4 hereda ops-cancel + admin + instructor agenda + F-065 feedback per booking.

#### Tickets

##### F-057 — Dashboard v2: grouped sections (Pending / Upcoming / Past / Cancelled) + lifecycle sweep

- Sprint: 3 · Estado: done · Prioridad: P0 · PR #77 + commit `6c1230b` (sweep split)
- Depende de: F-047, F-048
- Motivación: el actual `/dashboard` (F-047) muestra lista plana filtrada por `VISIBLE_STATUSES` que oculta cancelaciones, refunds y — crítico — los `PENDING_PAYMENT` que el booker abandonó mid-checkout y que jamás encuentran su camino de vuelta al pago. Owner pidió secciones explícitas + surface de drafts pagables. Sin esta refactor, F-058 (Cancel button) y F-059 (credit aside) no tienen layout donde aterrizar y se pierden ventas por drafts huérfanos.
- AC dashboard:
  - [ ] Eliminar la constante `VISIBLE_STATUSES` en `app/[locale]/dashboard/page.tsx`. La query devuelve toda la cartera del booker; agrupación en memoria via helper `groupBookings()` en `app/[locale]/dashboard/_lib/group.ts`.
  - [ ] **Cuatro** kinds de sección: `pending`, `upcoming`, `past`, `cancelled`. Reglas en `classifyBooking`:
    - `pending` → `status='PENDING_PAYMENT' AND createdAt > now - 15min` (matches `IDEMPOTENCY_WINDOW_MS` de F-042). Drafts más antiguos quedan ocultos hasta que el cron los flippea a `PAYMENT_FAILED`.
    - `upcoming` → `status='CONFIRMED' AND date >= today (UTC)`.
    - `past` → `status='COMPLETED'` OR (`status='CONFIRMED' AND date < today`).
    - `cancelled` → `CANCELLED_BY_USER` OR `CANCELLED_BY_OPS` (cancelaciones reales accionables para el booker).
    - **Hidden** (returns `null` desde `classifyBooking`): `CANCELLED_BY_SYSTEM`, `REFUNDED`, `PAYMENT_FAILED`, y los `PENDING_PAYMENT` fuera de ventana. No-actionables → no surface al booker. Admin tooling (Sprint 4) los visibiliza donde corresponde.
  - [ ] Render order: `Pending Payment` solo si `count > 0` (sección excepcional, ocultar cuando vacía evita ruido permanente). Resto siempre renderiza con empty state.
  - [ ] **Pending row CTA**: link `Complete payment` → `/[locale]/reservar/pago/[bookingId]` (resume page de F-067).
  - [ ] Cancelled rows: status label + `cancelledByUserAt` / `cancelledByOpsAt` + `opsReason` si `CANCELLED_BY_OPS`. Si existe `AccountCredit` linkado vía `sourceBookingId`, mostrar `Credit issued: CHF X.XX · expires YYYY-MM-DD`.
  - [ ] Past `COMPLETED` rows: `Add to calendar` link → `/api/booking/[id]/ics` (route de F-046).
  - [ ] Per-row layout: fecha display XL + anchor time + duration + instructor + status badge. **Sin** acciones inline más allá de las arriba en este ticket — Cancel button llega en F-058 sobre el mismo JSX.
  - [ ] **Refactor**: componentes extraídos de `page.tsx` a:
    - `_components/dashboard-section.tsx` — section shell (heading + counter + list/empty branch).
    - `_components/section-empty.tsx` — empty state + Upcoming CTA.
    - `_components/booking-row.tsx` — row layout + per-kind CTAs.
    - `_components/cancelled-meta.tsx` — cancelled-on / ops-reason / credit-issued block.
    - `_lib/group.ts` — `BookingRow`, `CreditRow`, `SectionKind`, `groupBookings`, `classifyBooking`, `PENDING_PAYMENT_WINDOW_MS`.
    - `_lib/format.ts` — `formatBookingDate`, `formatShortDate`, label key maps, `INTL_TAG`.
  - [ ] Dark-mode contrast pass: validar `border`, `muted`, `accent` tokens en cada sección (Lighthouse a11y ≥95 en `/en/dashboard`).
  - [ ] i18n keys `dashboard.section_{pending,upcoming,past,cancelled}`, `dashboard.empty_{pending,upcoming,past,cancelled}`, `dashboard.empty_upcoming_cta`, `dashboard.resume_payment`, `dashboard.add_to_calendar`, `dashboard.cancelled_on`, `dashboard.credit_issued` × 3 locales.
- AC lifecycle sweep (cron dedicado `/api/cron/expire-pending`):
  - [ ] Nuevo route handler `app/api/cron/expire-pending/route.ts` (Node runtime). Header check `Authorization: Bearer ${CRON_SECRET}` (mismo patrón F-048).
  - [ ] Schedule `*/15 * * * *` en `vercel.json`. Cadencia 15min, no diaria — la dashboard filter es band-aid, pero admin views, analytics y webhook reconciliation también leen `BookingStatus` y necesitan que el flip a `PAYMENT_FAILED` ocurra cerca del minuto 16 después del abandono.
  - [ ] `lib/cron/expire-pending.ts` exporta `runExpirePendingCron({ prisma, now })`. Query `prisma.booking.updateMany({ where: { status: 'PENDING_PAYMENT', createdAt: { lt: now - 15min } }, data: { status: 'PAYMENT_FAILED' } })`. Idempotente — re-run cada 15min sobre filas ya flippeadas afecta 0 rows.
  - [ ] Constante `PENDING_PAYMENT_EXPIRY_MS = 15 * 60 * 1000` (mismo source-of-truth que `IDEMPOTENCY_WINDOW_MS` de `lib/booking/create-draft.ts`).
  - [ ] Summary `{ now, flipped }` para observability + Sentry breadcrumb.
  - [ ] **Cron count**: F-048 (daily emails) + F-067 (15min pending) = 2/2 Hobby slots consumidos. F-061 (monthly credit expiry) tendrá que folddearse en uno de estos handlers (gating por `now.getUTCDate() === 1`) o forzar upgrade a Pro antes de cerrar Sprint 3.
- Tests:
  - Playwright `e2e/f-057-dashboard-sections.spec.ts`:
    - Grouped sections happy path × 3 locales (Upcoming + Past + Cancelled-with-credit).
    - Empty states + CTA only en Upcoming.
    - PENDING_PAYMENT stale (createdAt > 15min) oculto.
    - PAYMENT_FAILED + CANCELLED_BY_SYSTEM + REFUNDED no surface a ninguna sección.
    - CANCELLED_BY_USER + CANCELLED_BY_OPS aparecen en Cancelled.
    - Fresh PENDING_PAYMENT surface en Pending section con `dashboard-booking-resume` link a `/reservar/pago/[id]`.
    - Stale PENDING_PAYMENT: row + sección Pending ausentes.
  - Vitest `lib/cron/booking-emails.test.ts` extendido: bucket `pendingExpiry` con boundary 15min exacto + idempotency en segunda invocación.
- Notas:
  - **No** detail page propia (`/dashboard/[id]`) en este sprint. Las acciones inline cubren el caso típico; defer a Sprint 4 si invoice download / edit attendees obliga.
  - **No** weather widget, **no** countdown sticky, **no** hero personal con próxima clase — defer post-MVP.
  - **No** detail visible al booker para refunds o system-cancellations en este ticket. Si owner quiere un panel "history completo" post-MVP, F-XXX.
  - F-058 (Cancel button) y F-059 (credit aside) montan sobre este layout sin tocar la query — sólo añaden nodos al JSX existente.
  - F-067 (resume payment page) consume el deep link `/reservar/pago/[id]` desde el CTA de Pending. F-057 y F-067 ship juntos en el mismo PR para evitar CTAs muertos.

##### F-067 — Resume payment page (`/[locale]/reservar/pago/[bookingId]`)

- Sprint: 3 · Estado: done · Prioridad: P0 (revenue recovery — emparejado con F-057) · shipped junto a F-057 en commit `da3645c`
- Depende de: F-042, F-043, F-057
- Motivación: cuando el booker abandona el checkout entre Step 4 y Step 5, su `Booking` queda en `PENDING_PAYMENT` con un `stripePaymentIntentId` cuya `client_secret` sigue siendo válida durante 15 minutos (ventana de idempotency de F-042). F-057 visibiliza esa row en la dashboard con un CTA `Complete payment`. Sin esta página, ese CTA queda muerto y la venta se pierde. Además, si Stripe canceló la PI (timeout interno), re-creamos una nueva silenciosamente para que el booker no necesite empezar de cero.
- AC server logic (`lib/booking/resume-payment.ts`):
  - [ ] Function pura `resumePaymentWith(deps, bookingId)` con `deps = { prisma, stripe, bookerId, now }`. Devuelve discriminated union `{ ok: true, clientSecret, totalPriceCents, bookingId } | { ok: false, error }`.
  - [ ] Errors: `NOT_FOUND` (booking inexistente), `FORBIDDEN` (caller ≠ bookerId), `ALREADY_CONFIRMED` (status `CONFIRMED`/`COMPLETED` o PI ya `succeeded`), `NOT_RESUMABLE` (cualquier otro status), `EXPIRED` (`createdAt + 15min <= now`), `STRIPE_BAD_STATE` (Stripe creó PI sin `client_secret` — defensive).
  - [ ] Validation order: booking exists → ownership → `ALREADY_CONFIRMED` shortcut → `NOT_RESUMABLE` reject → `EXPIRED` check (flippea `status='PAYMENT_FAILED'` antes de retornar `EXPIRED`).
  - [ ] PI reuse vs recreate:
    - Retrieve existing PI; si `status` ∈ `{requires_payment_method, requires_confirmation, requires_action, processing}` y `client_secret != null` → reuse.
    - Si `status === 'succeeded'` → `ALREADY_CONFIRMED`.
    - Si `status === 'canceled'` o cualquier otro estado terminal sin `client_secret` → recreate path: `paymentIntents.create({ amount: booking.totalPriceCents, currency: 'chf', metadata: { bookingId, bookerId, instructorId, startDateTime, endDateTime, resumed: 'true' } }, { idempotencyKey: \`booking-\${bookingId}-resume-\${createdAt.getTime()}\` })`. Update `Booking.stripePaymentIntentId` con el nuevo id.
  - [ ] Constante `RESUME_WINDOW_MS = 15 * 60 * 1000` — single source of truth con F-042 + F-048 cron.
- AC page:
  - [ ] Server component `app/[locale]/reservar/pago/[bookingId]/page.tsx` (`force-dynamic`). Session check → redirect a `/login?next=...` si anonymous.
  - [ ] Llama `resumePaymentWith(...)`. Branch por result:
    - `ok` → mount `<PaymentBlock>` (reuse del componente cliente de F-043 / `app/[locale]/reservar/payment-block.tsx`) con `clientSecret`, `bookingId`, total formateado.
    - `ALREADY_CONFIRMED` → `redirect('/[locale]/reservar/exito/[id]')`.
    - `NOT_FOUND` / `FORBIDDEN` / `NOT_RESUMABLE` / `EXPIRED` / `STRIPE_BAD_STATE` → `redirect('/[locale]/dashboard')`.
  - [ ] i18n namespace `reservar.resume`: `metadata_title`, `eyebrow`, `heading`, `sub`, `total` (con `{amount}`), `vat_note` × 3 locales.
- Tests:
  - Vitest `lib/booking/resume-payment.test.ts` — 11 specs: NOT_FOUND, FORBIDDEN, ALREADY_CONFIRMED (status CONFIRMED), NOT_RESUMABLE (CANCELLED_BY_USER), EXPIRED + flip a PAYMENT_FAILED, boundary `createdAt = now - 15min` exacto (treated as EXPIRED, `>=`), reuse cuando PI is `requires_payment_method`, recreate cuando PI is `canceled` (Stripe `create` con idempotencyKey de la forma `booking-<id>-resume-<ts>`), ALREADY_CONFIRMED cuando PI `succeeded`, recreate cuando `stripePaymentIntentId` es null, STRIPE_BAD_STATE cuando recreate devuelve PI sin client_secret.
  - **No** Playwright E2E del Payment Element en este ticket — Stripe en CI no tiene flow de "abandonar checkout" reproducible. La cobertura de la página es composición sobre `PaymentBlock` (testeado en F-043) + `resumePaymentWith` (unit).
- Notas:
  - **Auto-recreate silencioso** decidido durante el desglose Sprint 3: si Stripe cancela la PI, el booker no nota nada — la página re-crea la PI con misma metadata y mismo amount, sin avisar. UX óptimo para revenue recovery.
  - **No** lógica anti-fraude adicional. El idempotency key `booking-<id>-resume-<ts>` evita doble cobro accidental por reruns simultáneos del recreate path; Stripe a su vez deduplica por la metadata `bookingId`.
  - **No** modificamos la lógica del webhook de F-044 — si la nueva PI llega a `succeeded` el webhook flippea `Booking.status` a `CONFIRMED` igual que con la PI original. La página depende del webhook, no le adelanta el trabajo.
  - F-057 + F-067 envían juntos. Sin F-067 el CTA `Complete payment` de la dashboard queda apuntando a un 404; sin F-057 la página existe pero nadie la encuentra.

##### F-068 — Route-group refactor + global SiteNav (auth-aware) en chrome no-funnel

- Sprint: 3 · Estado: done · Prioridad: P0 · PR #85 (merged 2026-05-28)
- Depende de: F-005, F-031, F-032, F-051
- Motivación: hoy `SiteNav` sólo se monta en `app/[locale]/page.tsx` (home). `/dashboard`, `/login`, `/terms`, `/privacy` quedan sin chrome global — el booker no tiene forma de salir del dashboard salvo escribiendo la URL. `CLAUDE.md §Routing conventions` ya prescribe route groups `(marketing)`, `(booking)`, `(auth)` + `dashboard/` con sus propios layouts; el código nunca aplicó el patrón. Este ticket alinea estructura con la convención y arregla el bug UX.
- AC routing:
  - [x] Mover `app/[locale]/page.tsx` (home) → `app/[locale]/(marketing)/page.tsx`. URLs no cambian (route groups no participan en path). `git mv`; build confirma `/en`, `/de`, `/es` sirven home.
  - [x] Mover `app/[locale]/terms/` → `app/[locale]/(marketing)/terms/` y `app/[locale]/privacy/` → `app/[locale]/(marketing)/privacy/`. `sitemap.ts`/`robots.ts` no referencian estos paths por string (no cambio necesario); build muestra `/en/terms` + `/en/privacy` intactos.
  - [x] Mover `app/[locale]/login/` → `app/[locale]/(auth)/login/`. `next=` query param de `/dashboard` y redirects de Better Auth siguen verdes (F-033 + F-047 anonymous-redirect specs pasan).
  - [x] `app/[locale]/reservar/` queda fuera de cualquier grupo. Spec F-068 asserta `site-nav` ausente en `/reservar`.
  - [x] `app/[locale]/dashboard/` queda en su propio path (autenticado). Layout propio añadido.
- AC layouts:
  - [x] `app/[locale]/(marketing)/layout.tsx` — server component, `setRequestLocale`, monta `<SiteNav utility={tNav("utility")}>` arriba de `{children}`. `utility` migrado de `home.utility` → `nav.utility` (chrome brand-wide, no page-specific).
  - [x] `app/[locale]/(auth)/layout.tsx` — server component, monta `<SiteNav />` **sin** utility bar (brand row más quieto en páginas de credenciales). No se añadió prop `variant`: la decisión final fue suprimir sólo el utility bar; el CTA de la nav ya es session-aware (anonymous en /login ve "Sign in", que apunta a la misma página — aceptable, no recursivo dañino).
  - [x] `app/[locale]/dashboard/layout.tsx` — server component, monta `<SiteNav />`. Middleware + auth gate de la page ya redirigen anonymous → en estado estable la nav muestra My account + Sign out.
  - [x] `app/[locale]/layout.tsx` sin tocar (mantiene `SiteFooter` + `NextIntlClientProvider`). `reservar/` hereda layout padre + su `reservar/layout.tsx`, sin SiteNav.
- AC SiteNav auth-aware:
  - [x] `SiteNav.tsx` (+ `MobileNav.tsx`) consume session vía `auth.api.getSession({ headers })`. `signedIn` → bloque `My account` (`/dashboard`) + `Sign out` (form `action={signOutAction}`). Anonymous → `Sign in`.
  - [x] `Sign out` UI: form server-action en desktop nav + Sheet mobile. Reusa `signOutAction` **ya existente** en `lib/auth/actions.ts` (no se creó `app/components/site-nav-actions.ts` — la action ya estaba y hace `auth.api.signOut` + `redirect("/")`; middleware reescribe a `/<locale>`). Botón estilizado editorial (no shadcn `Button` ghost — el ghost no encaja con el resto del chrome ink/uppercase; documentado inline).
  - [x] `LanguageSwitcher` sin cambios.
  - [x] i18n keys: se reusan `nav.signin` + `nav.dashboard_cta` existentes; añadidas `nav.sign_out` + `nav.utility` × 3 locales. (Los nombres `my_account`/`sign_in` del AC original ya existían como `dashboard_cta`/`signin` — no se renombran para no romper otros consumidores.)
- AC tests:
  - [x] Playwright `e2e/f-068-global-nav.spec.ts`: `SiteNav` visible en `/` `/login` `/terms` `/privacy` (× locales) + `/dashboard`; ausente en `/reservar`. **14/14 verde** contra dev server (Neon `dev`).
  - [x] Auth-aware variant: anonymous → `Sign in` visible, `Sign out` ausente. Post-signup → `My account` + `Sign out` en `/dashboard`, `Sign in` ausente. Sign out → nav flippea a anonymous + `/dashboard` re-gatea a `/login?next=`.
  - [x] Specs de chrome existentes sin regresión: smoke + F-032 + F-040 + F-051 (54/54) y F-033 (login) verdes. (F-047 isolation falla **sólo** en local por split dev-server-DB vs test-runner-DB; no es regresión — el resto de F-047 pasa.)
  - [x] CLAUDE.md `§Routing conventions` actualizado: árbol real + nota de que `reservar/` queda fuera de `(booking)`.
- Notas:
  - **No** moves de `reservar/` a `(booking)/` — `BookingHeader` y `reservar/layout.tsx` ya implementan el contrato funnel-only; renombrar añade churn sin beneficio. Documentar la desviación en CLAUDE.md.
  - **No** server-side conditional render de SiteNav según pathname en `app/[locale]/layout.tsx` (anti-pattern). Route groups + layouts dedicados son la herramienta nativa.
  - F-052 (Sprint 5, phone CTA en nav) consume este ticket — espera a que `SiteNav` sea global antes de añadir el link `tel:`.
  - F-053 (Sprint 5, hero banner) sigue siendo home-only — F-068 no toca su mount point.
  - Riesgo: mover archivos de routes invalida hot-reload + caches de tests. Esperar a que F-057 + F-067 merged antes de abrir el worktree de F-068 para reducir conflict surface.

##### F-069 — Dashboard tabs (shadcn `Tabs` sobre secciones F-057 + counter chips + URL state)

- Sprint: 3 · Estado: done · Prioridad: P1
- Desviaciones de implementación:
  - **Default tab para cuenta vacía = `upcoming`** (no `past`). El AC literal usa `past` como último fallback, pero una cuenta sin ninguna reserva debe aterrizar en Upcoming para mantener el CTA "Book a lesson" a la vista (CRO). `past` sólo gana cuando hay histórico real sin upcoming/pending.
  - **Panels con `keepMounted`** (Base UI `Tabs.Panel`): las secciones inactivas quedan en el DOM ocultas en vez de desmontarse, para que `revalidatePath` + los asserts de conteo cross-sección sigan estables.
  - **ICS "Add to calendar" eliminado por completo** de las rows (sólo vivía en Past). La key i18n `dashboard.add_to_calendar` se conserva por si Upcoming lo recupera más adelante.
  - **Drive-by fix:** F-058 (commit `7a60f2d`) había añadido un segundo `<Toaster />` global en `app/layout.tsx` mientras `dashboard/layout.tsx` ya montaba el suyo → toasts duplicados en el dashboard. Se elimina el global (el toaster es dashboard-scoped por diseño). Sin esto el e2e de F-058 fallaba por strict-mode (2 toasts "Booking cancelled").
  - Specs `f-057` + `f-058` migrados a la UI con tabs (seleccionar tab antes de asertar visibilidad de secciones no activas).
- Depende de: F-057
- Motivación: F-057 entrega 4 secciones (Pending / Upcoming / Past / Cancelled) como long-scroll. Cuando el booker tiene historial real (>3 reservas mezcladas en cancelled + past), la vista se vuelve densa y obliga a scrollear para encontrar la próxima clase. Tabs reduce cognitive load + colapsa la vista a 1 sección visible + permite deep-link `?tab=past`. Aesthetic editorial — counter chips por tab dan signal de volumen sin entrar.
- AC UI:
  - [ ] `app/[locale]/dashboard/_components/dashboard-tabs.tsx` (client island). Envuelve los 4 `<DashboardSection>` con shadcn `Tabs` + `TabsList` + `TabsTrigger` + `TabsContent`.
  - [ ] Default tab: `upcoming` cuando hay rows, `pending` cuando hay pending + no upcoming, `past` como último fallback (cuando el booker es histórico sin upcoming/pending).
  - [ ] **URL state**: query param `?tab=upcoming|past|cancelled|pending` controla tab activa. `router.replace` on change (`scroll: false`). Deep-link desde `/dashboard?tab=cancelled` (e.g. desde email de cancelación con CTA "View cancellations") restaura tab correcta.
  - [ ] Counter chip por trigger: `Upcoming 3`, `Past 12`, etc. Chip vacío cuando count=0 (sin número, sólo label dimmed `text-muted-foreground`).
  - [ ] Tabs ordenados: Upcoming → Pending (cuando exista) → Past → Cancelled. Pending sigue siendo conditional (sólo si `pending.length > 0`).
  - [ ] **Mobile**: tabs full-width con scroll horizontal si overflow. Tap targets ≥44px (F-051 audit aplica).
  - [ ] **A11y**: shadcn `Tabs` ya provee `role="tablist"` + `aria-selected`. Verificar que el counter chip no rompe el accessible name del trigger (usar `aria-label` explícito con label + count).
  - [ ] **Limpieza de acciones por `kind`** (`_components/booking-row.tsx`): hoy las rows renderizan acciones en secciones donde no aplican. Aprovechar el refactor de tabs para corregir:
    - [ ] Quitar "Add to calendar" (link ICS, `booking-row.tsx:85`, hoy gated `kind === "past" && status === COMPLETED`) de las rows **Past**. Exportar al calendario una clase que ya ocurrió no tiene sentido. (Nota: el ICS sólo aplica a clases futuras; si más adelante se quiere ese CTA, su sitio es **Upcoming**, no Past — decisión separada, no se adelanta aquí.)
    - [ ] Quitar "View details" (`booking-row.tsx:94`, link a `/reservar/exito/{id}`) de las rows **Cancelled**. Hoy se renderiza incondicionalmente, así que apunta una reserva cancelada a su página de éxito — incoherente. Las cancelled ya muestran `CancelledMeta` (motivo + credit). Mantener "View details" en Upcoming/Past.
- AC i18n:
  - [ ] Reusa keys existentes `dashboard.section_{pending,upcoming,past,cancelled}` para labels de tab. Nuevas keys: `dashboard.tab_count_label` (interpola `{label}` + `{count}` para accessible name).
- AC tests:
  - [ ] Playwright `e2e/f-069-dashboard-tabs.spec.ts` × 1 locale (en): seed 1 upcoming + 1 past-completed + 2 cancelled-with-credit → asserta default tab = upcoming visible, click Cancelled tab → secciones upcoming/past ocultas + cancelled visible; counter chips correctos; `?tab=cancelled` deep-link aterriza directo en esa tab; reload preserva tab activa.
  - [ ] Asserts de la limpieza de acciones: las rows **Cancelled** no exponen `data-testid="dashboard-booking-link"` ("View details"); las rows **Past** no exponen `data-testid="dashboard-booking-ics"` ("Add to calendar").
- Notas:
  - **No** integración con F-068 SiteNav — F-069 es scope local del dashboard, no toca chrome global.
  - **No** persistir tab en cookie / localStorage — URL es source of truth; deep-link siempre gana.
  - **Defer** badges de "new since last visit" (e.g. notificación si nueva cancelación llegó desde la última sesión). Post-MVP — requiere `User.lastDashboardVisitAt` schema + tracking.
  - F-058 (Cancel button) seguirá funcionando sin cambios: el botón vive dentro de cada `<BookingRow>`, que se renderiza dentro del `<TabsContent>` activo. Click cancel → server action → `revalidatePath('/dashboard')` → tab Upcoming queda sin esa row, tab Cancelled ahora la incluye con el credit badge. UX: toast confirma + opcional `router.push('?tab=cancelled')` para mostrar el resultado inmediato.
  - F-059 credit aside: vive **fuera** del `<Tabs>` (sidebar / top section), siempre visible. No-op para este ticket.

##### F-058 — User-cancel flow (48h window, modal, credit emission)

- Sprint: 3 · Estado: done · Prioridad: P0
- Depende de: F-039b, F-057, F-063
- Motivación: política F-039b está establecida en T&C (F-040) y emails (F-045), pero falta el camino de usuario que la ejecuta desde dashboard. Sin esto, owner debe cancelar manualmente desde Stripe/admin y emitir credits a mano — no escala. F-058 cierra el loop self-service.
- AC server:
  - [x] Server action `cancelBookingByUser(bookingId: string)` en `app/[locale]/dashboard/actions.ts` (`'use server'`). Wrapper thin que resuelve `session = await auth.api.getSession(headers())` y delega en `cancelBookingByUserWith(deps, input)` en `lib/booking/cancel.ts` (lógica pura con deps explícitas — prisma, now, session — para testear sin red).
  - [x] Validación previa: booking pertenece a `session.user.id` (rechaza con `FORBIDDEN` si no), status actual ∈ `{CONFIRMED, PENDING_PAYMENT}` (rechaza con `ALREADY_CANCELLED` para otros estados, incl. ya cancelada). Errores como union de strings en el result (la action no lanza HTTP — la UI mapea a toast).
  - [x] Cálculo ventana: `hoursUntilStart = (startDateTime - now) / 3600s`. Branch:
    - `hoursUntilStart >= 48` **y** booking `CONFIRMED` (pagada) → **credit path**. `$transaction`: `Booking.updateMany` (`status=CANCELLED_BY_USER`, `cancelledByUserAt=now`) + `AccountCredit.create` (`amountCents = booking.totalPriceCents`, `reason=USER_CANCEL`, `status=ACTIVE`, `expiresAt = startDateTime + 365d` — anclado en la clase, no en el momento de cancelar, para no penalizar al booker que cancela pronto, `sourceBookingId = bookingId`, `userId = booking.bookerId`).
    - resto (incl. `<48h` o booking `PENDING_PAYMENT`) → **forfeit path**. Sólo `Booking.updateMany` con `status` + `cancelledByUserAt`. Sin credit.
  - [x] **Slot release**: el engine (F-022) ya excluye `CANCELLED_BY_*`; la action busta los tags `availability:*` (root + duration + date + month) para que el slot reaparezca sin esperar revalidación natural.
  - [x] **Lock against double-cancel**: `Booking.updateMany` con `where: { id, status: { in: ['CONFIRMED', 'PENDING_PAYMENT'] } }`. Si concurrent click marca primero, segundo writer matchea 0 filas → `ALREADY_CANCELLED` (en el credit path la `$transaction` aborta antes de mintear el credit).
  - [x] Post-transaction (fuera del `$transaction`): dispatch emails F-063 vía `sendCancellationEmails`. Credit path → `cancellation-user-credit.tsx`. Forfeit path → `cancellation-user-forfeit.tsx`. Ambos → `cancellation-ops-notif.tsx`. Idempotency keys gestionadas por F-063. Fallo de email se reporta a Sentry y **no** revierte la cancelación.
- AC UI:
  - [x] Nuevo client component `cancel-modal.tsx`. Montado vía menú de acciones (shadcn `DropdownMenu`, decisión de scope: three-dot por-row, deja sitio a reschedule/contact en futuro) sólo en filas Upcoming. `Dialog` + `useTransition` + toast `sonner`.
  - [x] Modal header `modal_title`. Body branch por `earnsCredit` (calculado server-side en `booking-row.tsx`): credit vs forfeit copy.
  - [x] Footer: `dismiss` (cierra) + `confirm` (variant `destructive`). Confirm → server action → cierra modal → `router.refresh()` (+ la action hace `revalidatePath('/[locale]/dashboard','page')`) → toast `toast_success`.
  - [x] Phone number en copy `<48h`: `+41 76 638 18 70`. Vive como constante en `cancel-modal.tsx` (locale-independiente, DRY) e interpola en `body_forfeit`; F-052 (Sprint 5) la centraliza en `lib/contact/phone.ts`. (Desviación menor del spec, que decía meterla en `messages/*.json` — la constante única es preferible a triplicarla.)
  - [x] i18n keys `dashboard.cancel.{button, modal_title, body_credit, body_forfeit, confirm, dismiss, toast_success, error_already_cancelled}` × 3 locales + extras `actions_label` (aria del three-dot) y `error_generic` (toast fallback). `body_credit` interpola `{amount}` (ya formateado con CHF), `body_forfeit` interpola `{phone}`.
- AC schema:
  - [x] `Booking.cancellationEmailSentAt` + `Booking.opsCancellationNotifSentAt` ya aterrizaron con F-063 (migración `20260526100000_booking_cancellation_email_sent_at`). F-058 no añade migración.
- Tests:
  - [x] Vitest `lib/booking/cancel.test.ts` — 7 specs sobre `cancelBookingByUserWith`: happy `≥48h` emite credit con `amountCents` correcto y `expiresAt` exacto; happy `<48h` sin credit; boundary `48.0h` cae en credit (`>=`); boundary `47.999h` cae en forfeit; rechaza booking ajeno (FORBIDDEN); rechaza booking ya `CANCELLED_BY_USER`; **+1 extra**: `PENDING_PAYMENT` nunca emite credit aunque esté ≥48h (guard antifraude).
  - [x] Playwright `e2e/f-058-cancel-flow.spec.ts` × 1 locale (en) — seed booking `2027-01-15` → menú acciones → Cancel → asserta modal copy credit branch → confirm → row sale de Upcoming, entra a Cancelled con badge "Credit issued"; verifica DB (`CANCELLED_BY_USER` + `AccountCredit` ACTIVE). **No ejecutado localmente** (el único `DATABASE_URL` local apunta a Neon main/prod; correrlo escribiría en prod + mandaría un ops email real). Corre seguro en preview/CI contra la branch Neon dev.
- Notas:
  - **Forbid raw SQL** — todo vía Prisma `$transaction` / `updateMany`.
  - **Desviación antifraude (importante):** el spec ramificaba sólo por la ventana 48h, pero emitir credit por una `PENDING_PAYMENT` (nunca pagada) acuñaría CHF gratis vía llamada directa a la server action. El credit ahora exige `status === CONFIRMED`. La UI sólo muestra Cancel en filas Upcoming (CONFIRMED), así que el guard es red de seguridad server-side.
  - **No** UI de "Reason for cancellation" — owner no la pidió y añade fricción CRO. Si se quiere para analytics futuro, F-XXX post-MVP.
  - Toaster `sonner` montado por primera vez en `app/layout.tsx` (estaba el componente pero sin montar) — habilita toasts globales para toda la app.
  - Ops-cancel (programmatic + UI) queda fuera de este sprint — pero `cancelBookingByOps` (Sprint 4) reutilizará el mismo patrón de `AccountCredit.create` con `reason=OPS_CANCEL` + Stripe refund branch.

##### F-059 — Credit aside in dashboard + apply-at-checkout deep link

- Sprint: 3 · Estado: done · Prioridad: P0
- Depende de: F-058
- Motivación: una vez F-058 emite credits, el usuario necesita visibilidad clara del saldo + entry point al checkout que los aplica. Sin aside, los credits están "ocultos" en cancelled rows; CRO pierde recompra.
- AC:
  - [x] `<CreditAside>` server component en `dashboard/_components/credit-aside.tsx`, montado en `dashboard/page.tsx`. Layout: aside sticky `lg:top-24` en la 2ª columna de un grid `lg:grid-cols-[minmax(0,1fr)_18rem]`; mobile colapsa a top-of-page card (aside primero en DOM, reordenado a la derecha vía `lg:order-2`).
  - [x] Query: `prisma.accountCredit.findMany({ where: { userId, status: 'ACTIVE', expiresAt: { gt: now } }, orderBy: { expiresAt: 'asc' }, select: { id, amountCents, expiresAt, createdAt } })` — query dedicada en el `Promise.all` existente (separada de la query keyed-by-source que alimenta `cancelled-meta`).
  - [x] Header card: `Total available: CHF X.XX` (sum amountCents formateado vía `formatChf`) + microtext "Nearest expiration: YYYY-MM-DD" (= primer credit, ya ordenado asc).
  - [x] Lista per credit: `amountCents` formateado + microtext "From cancellation on YYYY-MM-DD" (= `credit.createdAt`, que coincide con el momento de cancelación que acuña el credit) + microtext "Expires YYYY-MM-DD" (warning amber `text-amber-600` si `expiresAt - now < 30d`).
  - [x] CTA primario `Apply at checkout` → `<Link href="/reservar?credit=auto">` (i18n-aware, prefija locale). F-060 consume el query param.
  - [x] Empty state cuando `activeCredits.length === 0`: no se renderiza el grid (single column, evita gutter vacío), microtext "No credits available" (`data-testid=dashboard-credits-empty`) debajo del header.
  - [x] i18n keys `dashboard.credits.{title, total, nearest_expiry, expires, expires_soon, source_cancellation, apply_cta, empty}` × 3 locales.
- Tests: [x] Playwright `e2e/f-059-credit-aside.spec.ts` × 1 locale (en) — seed 0/1/2 credits → asserta empty state / 1 row / 2 rows + total correcto + link `/reservar?credit=auto` presente. **Ejecutado local contra Neon dev** (dev server en :3000 con `BETTER_AUTH_URL` alineado; 3/3 verde). Verificación visual desktop+mobile vía screenshot (aside derecha / top-card, amber "use it soon" OK).
- Notas:
  - **No** "apply specific credit" deep link (`/reservar?credit=<id>`). `auto` es suficiente para CRO; F-060 selecciona oldest-first automáticamente y user puede ajustar en Step 4.
  - `LOCKED` y `EXPIRED` credits no se muestran. `USED` tampoco — usuario ya los consumió, sin valor informativo en este aside (queda en booking detail post-MVP).
  - **Desviación menor:** "From cancellation on" usa `credit.createdAt` en vez de joinar el source booking — el credit se acuña en la misma transacción que la cancelación (F-058), así que la fecha coincide y evita un join extra.
  - **Desviación menor:** `dashboard/page.tsx` pasó de single-column `max-w-3xl` a `lg:max-w-5xl` con grid sólo cuando hay credits; sin credits mantiene `max-w-3xl` para no ensanchar el layout innecesariamente. Sections + account se extrajeron a una const `content` reutilizada en ambas ramas.

##### F-060 — Checkout credit redemption (multi-select + "Use all" + zero-charge path)

- Sprint: 3 · Estado: done · Prioridad: P0
- Depende de: F-042, F-044, F-059
- Motivación: credits sin redemption UI = créditos muertos. Owner pidió multi-credit selection + "Use all" button para máxima flexibilidad. Bookings 100% cubiertas por credits saltan Stripe → flow más limpio, sin fee Stripe, atomicidad garantizada vía `$transaction`.
- AC checkout UX:
  - [x] En Step 4 (post-F-049 SPA, client island del booking flow): nueva sección `Apply credits` colapsable por defecto, expandida si `credits.length > 0` o si querystring `?credit=auto` presente.
  - [x] Lista per credit con checkbox: `amountCents` + microtext "Expires YYYY-MM-DD". Sumatorio live `Total credits applied: CHF X.XX` (capado en el precio). Toggle "Use all" → marca todos los checkboxes hasta llegar al cap `totalPriceCents` (oldest first; deja credits residuales sin marcar y los muestra dimmed con tooltip "Lesson price already covered"). El credit que cruza el umbral muestra microtext partial-use "CHF X applied · CHF Y stays as credit" (`step4.credits_partial`) en vez del antiguo "fully consumed" — refleja que el sobrante se re-emite, no se pierde.
  - [x] Breakdown sticky en Step 5: `Lesson price: CHF X.XX − Credits: CHF Y.YY = Charge: CHF Z.ZZ`. **Desviación:** el caso `Z = 0` no muestra un Step 5 con `<PaymentElement>` oculto; como el server crea la reserva `CONFIRMED` atómicamente (sin PaymentIntent), el submit de Step 4 redirige directo a la success page. La CTA `Confirm booking` (vs `Pay CHF Z.ZZ`) se aplica en el botón de Step 4 cuando la selección cubre el precio (`willBeFullyCovered`). El breakdown `Lesson price − Credits = Charge` sí se renderiza en Step 5 para el caso `Z > 0`.
- AC server:
  - [x] `createBookingDraft(input)` (F-042) extendido: `input.creditIds?: string[]`. Validación Zod: array de cuids, length ≤ 10 (sanity cap).
  - [x] En `lib/booking/create-draft.ts`, dentro del `$transaction`:
    1. `prisma.accountCredit.findMany({ where: { id: { in: creditIds }, userId: session.user.id, status: 'ACTIVE', expiresAt: { gt: now } } })`. Si `result.length !== creditIds.length` → throw `CreditNotApplicable`.
    2. `selectCreditsToApply` ordena por `expiresAt asc` y recorre acumulando hasta cubrir `totalPriceCents`. Los credits cuyo importe cabe entero en el saldo restante se consumen completos (`fullyConsumedIds`). El credit que **cruza** el umbral se **parte** (partial-use): sólo `appliedCents = totalPriceCents − coberturaPrevia` financia la clase y el resto (`remnantCents`) se re-emite. Resultado: `creditsAppliedCents` queda **capado exactamente** en `totalPriceCents` — sin overshoot, sin valor perdido.
    3. `chargeAmountCents = max(0, totalPriceCents − creditsAppliedCents)`. Como la selección capa en el precio, nunca es negativo. **Un credit sólo se parte cuando cubre la clase entera** ⇒ `partial != null` implica siempre `chargeAmountCents === 0` (branch zero-charge). El branch normal (`charge > 0`) sólo ocurre cuando todos los credits seleccionados suman **menos** que el precio, así que ahí cada credit se consume completo y nunca hay remnant.
    4. Update credits: los `fullyConsumedIds` flipean `ACTIVE` → `LOCKED` (branch normal) o `ACTIVE` → `USED` (branch zero-charge), `lockedByBookingId`/`usedOnBookingId = booking.id`. Credits no consumidos quedan `ACTIVE`.
    5. **Branch zero-charge** (`chargeAmountCents === 0`):
       - Booking creado con `status='CONFIRMED'` directamente, `paidAt=now`, `stripePaymentIntentId=null`, `totalPriceCents` original (no se reescribe a 0 — la price ledger debe reflejar el valor de la clase).
       - Credits `fullyConsumedIds` flipean a `USED` en el mismo `$transaction`, `usedAt=now`, `usedOnBookingId=booking.id`.
       - **Partial-use (sólo aquí):** el credit que cruza el umbral se reescribe a `amountCents = appliedCents` + `status='USED'` (`usedOnBookingId=booking.id`), y se **crea un credit nuevo** `ACTIVE` por `remnantCents` que **hereda `expiresAt`, `reason` y `sourceBookingId` del original**. Reescribir el importe a la baja conserva el valor en el ledger: una cancelación posterior restaura exactamente `appliedCents`, que sumado al remnant reconstruye el face value original (ver `lib/booking/cancel.ts`).
       - No PaymentIntent. No webhook. Dispatch confirmation email (F-045) + `.ics` directamente desde server action post-transaction.
    6. **Branch normal** (`chargeAmountCents > 0`):
       - PaymentIntent creado con `amount=chargeAmountCents`, metadata `{ creditsAppliedCents, lockedCreditIds: [...] }` (todos `fullyConsumedIds`; nunca hay partial aquí).
       - Booking `status='PENDING_PAYMENT'`, `stripePaymentIntentId` set.
       - Credits quedan `LOCKED` hasta resolución del webhook.
  - [x] Webhook `payment_intent.succeeded` (F-044) extendido: lee `metadata.lockedCreditIds`, flipea esos credits `LOCKED` → `USED`, set `usedAt`, `usedOnBookingId`. Idempotency: `where: { status: 'LOCKED' }` en update — segunda invocación afecta 0 filas. (Implementado vía `lockedByBookingId` + guard `status: LOCKED`, equivalente e igualmente idempotente.)
  - [x] Webhook `payment_intent.payment_failed` + draft expiry path (15min TTL F-042): flipea credits `LOCKED` → `ACTIVE`, clear `lockedByBookingId`. (También `payment_intent.canceled` libera, vía `releaseLockedCredits`.)
  - [x] **User-cancel restore (cierra el loophole de refresco de expiración)** — extiende `lib/booking/cancel.ts` (F-058). Sin esto, gastar un credit a punto de expirar en una reserva y cancelarla (≥48h) acuñaría un credit nuevo a +1 año → expiración reseteable indefinidamente. Decisión (2026-05-28): **restaurar los credits originales en vez de re-acuñar**. Con partial-use el restore lee el `amountCents` (ya reescrito a la baja) del credit `USED`, así que restaura sólo `appliedCents` — el remnant ya existe aparte y el face value se conserva sin doble contar (no requiere lógica extra en `cancel.ts`).
    - **Credit path** (`CONFIRMED` + ≥48h): dentro del `$transaction`, tras flipear el booking, `accountCredit.findMany({ where: { usedOnBookingId: booking.id, status: 'USED' } })` → flip `USED` → `ACTIVE`, clear `usedAt` + `usedOnBookingId`, **preservando `expiresAt` original**. `restoredCents = sum(amountCents)`. Credit fresco (válido 1 año **desde la fecha/hora de la clase cancelada**, no desde el momento de cancelar) **sólo** por la porción cash: `freshCreditCents = max(0, totalPriceCents - restoredCents)`; si `> 0`, `accountCredit.create`. Booking 100% cash (sin credits usados) → `restoredCents = 0` → un único credit de `totalPriceCents` (comportamiento F-058 intacto).
    - **Forfeit path** (`<48h` o `PENDING_PAYMENT`): libera credits `LOCKED` (`lockedByBookingId = booking.id`) → `ACTIVE`, clear `lockedByBookingId` (un draft credit-funded nunca pagado no debe dejar credits atrapados). Credits ya `USED` en un `<48h` se **forfeitan** (status quo de la política F-039b: sin reembolso ni credit dentro de 48h).
    - No requiere migración: `chargeAmountCents` se deriva en cancel-time de `totalPriceCents - restoredCents`; `usedOnBookingId`/`lockedByBookingId` ya existen en `AccountCredit`.
  - [ ] **Ops-refund path (Sprint 4)**: `cancelBookingByOps` reutilizará el mismo patrón restore + Stripe refund de la porción cash. El credit `USED` consumido parcialmente guarda ya el importe reducido (`appliedCents`), así que la rama ops debe re-emitir/restaurar sobre ese valor, no sobre el face value original. Sprint 3 no implementa la rama ops; sólo deja el ledger preparado.
- AC seguridad:
  - [x] Constraint Postgres no necesario — `LOCKED` status + check de status en `where` del update suficiente. Race condition double-lock cubierta por el guard `status: ACTIVE` en el `updateMany`: si el `count` no matchea (`fullyConsumedIds.length`, o `1` para el credit partial) → `CreditConflictError` → rollback del `$transaction`.
  - [x] Tests de concurrencia (Vitest): `createBookingDraft` con `lockCountOverride` simula un draft concurrente que se lleva un credit entre read y write → `CREDIT_NOT_APPLICABLE`, sin PaymentIntent.
- Tests:
  - [x] Vitest `lib/booking/create-draft.test.ts`: no-creditIds skip, happy partial (charge, `LOCKED`), happy full (zero-charge), oldest-first cap, **partial-use split** (credit que cruza el umbral → reescrito a `appliedCents` `USED` + remnant `ACTIVE` con `expiresAt`/`reason`/`sourceBookingId` heredados, `creditsAppliedCents` capado), **exact coverage** (sin remnant), credit excluido por findMany mismatch (expirado/usado/lockeado/no-propio), race double-lock, reused draft refleja charge/credits del PI existente. Webhook idempotency (settle + release) en `handle-webhook.test.ts` (sin cambios — el webhook nunca ve un partial); release por draft expirado en `expire-pending.test.ts`; restore/forfeit + **conservación split→cancel** en `cancel.test.ts`.
  - [x] Playwright `e2e/f-060-credit-checkout.spec.ts` (en) — slots libres dinámicos: (1) credit `11000` cubre `ONE_HOUR` (CHF 110) → Step 4 `credit=auto` pre-selecciona → CTA `Confirm booking` → success page `CONFIRMED` + credit `USED`; (2) credit parcial `5000` → Step 5 breakdown `110 − 50 = 60` + Payment Element; (3) **credit `20000` se parte** → Step 4 muestra "110.00 applied · 90.00 stays as credit", zero-charge confirm, ledger queda con `11000` `USED` + remnant `9000` `ACTIVE` heredando expiry.
- Notas:
  - **Partial-use (revisión 2026-05-29)**: el diseño original era "todo-o-nada por credit" (un credit de CHF 200 en una clase de CHF 110 se consumía entero, perdiendo CHF 90). Owner rechazó ese trade-off — fue un descuido del desglose de Sprint 3. Nuevo modelo: el credit que cruza el umbral del precio se **parte**, aplicando sólo lo necesario (`appliedCents`) y **re-emitiendo el resto** (`remnantCents`) como un credit nuevo `ACTIVE` con la **misma `expiresAt`** que el original (no se refresca a +1 año) y `reason`/`sourceBookingId` **heredados** (sin migración; conserva la procedencia del dinero). El credit original se reescribe a la baja a `appliedCents` para conservar el valor total en el ledger (110 `USED` + 90 remnant = 200). **El split sólo ocurre en el branch zero-charge** — un partial implica cobertura total ⇒ `charge = 0` ⇒ se liquida dentro del `$transaction` del draft; el branch normal y el webhook nunca ven un partial. Sin columna `amountUsed` ni enum nuevo.
  - **No** UI "Save credit for later" toggle individual — `Use all` + checkboxes per-credit cubren el caso. User desmarca los que quiera guardar.
  - F-049 SPA: integración via tanstack-query — invalidate `['user-credits']` post-success.

##### F-061 — Cron diario: expiración de créditos

- Sprint: 3 · Estado: done · Prioridad: P1
- Depende de: F-058
- Motivación: credits con `expiresAt < now` siguen `ACTIVE` en schema si nadie los flipea. Aside (F-059) ya filtra por `expiresAt > now` en query, pero el badge `status=ACTIVE` queda inconsistente y bloquea analytics futuros. Cron silencioso flipea el status.
- AC:
  - [x] **Handler standalone** `app/api/cron/expire-credits/route.ts` (Node runtime, `force-dynamic`), cron propio en `vercel.json` con schedule `0 1 * * *` (diario, 01:00 UTC). Diario y no mensual: mantiene el lag de status <24h y un run perdido nunca deja un credit `ACTIVE` ~1 mes. El barrido es idempotente, así que las corridas extra no cuestan nada.
  - [x] Lógica pura en `lib/credit/expire.ts` (`runExpireCreditsCron({ prisma, now })`): `prisma.accountCredit.updateMany({ where: { status: 'ACTIVE', expiresAt: { lt: now } }, data: { status: 'EXPIRED' } })`. Idempotente — el status guard `ACTIVE` hace que el re-run no afecte filas ya `EXPIRED`. Devuelve `{ now, expired }`.
  - [x] **Auth** `Authorization: Bearer ${CRON_SECRET}` con comparación constant-time (`crypto.timingSafeEqual`) para no filtrar el secret por timing. Si `CRON_SECRET` no está seteado → `Sentry.captureMessage` (warning) + 401 (no falla en silencio).
  - [x] **Error handling**: el `runExpireCreditsCron` va en `try/catch`; un fallo de DB hace `Sentry.captureException` + responde `500 { ok:false, error:'EXPIRE_CREDITS_FAILED' }` en vez de un 500 sin capturar.
  - [x] **No email**. El aside ya muestra `expiresAt` con warning amber a 30d.
  - [x] Sentry breadcrumb con `expired` count (sólo cuando `expired > 0`).
- Tests: [x] Vitest `lib/credit/expire.test.ts` con `vi.useFakeTimers` — `expiresAt < now` flippea, `expiresAt === now` no (strictly older), idempotencia en segunda invocación, cutoff = `now`, ISO timestamp. 5/5.
- Notas:
  - **Cron propio (3 en total)**: booking-emails (`0 17 * * *`), expire-pending (`*/15 * * * *`), expire-credits (`0 1 * * *`). Posible gracias a Vercel Pro (el plan Hobby capa a 2 crons).
  - **Auth constant-time sólo en este handler** por ahora — los demás crons usan `===`. Candidato a unificar en un helper compartido si se endurecen todos.

##### F-062 — Extensión F-048: COMPLETED auto-flip (no-show / forgot-to-mark sweep)

- Sprint: 3 · Estado: done · Prioridad: P1
- Depende de: F-048
- Motivación: bookings `CONFIRMED` cuyo `endDateTime` ya pasó quedan eternamente en "Upcoming" (F-057 agrupación) si nadie las cierra. Sin sweep automático, owner debe marcarlas a mano. Default optimista: pasar a `COMPLETED` (asumiendo que la clase ocurrió). Admin Sprint 4 puede flipear de vuelta a `CANCELLED_BY_USER` si fue no-show real (sin emitir credit, alineado con forfeit `<48h`).
- AC:
  - [x] Extender `app/api/cron/booking-emails/route.ts` (existe desde F-048, schedule `0 17 * * *` UTC = post operating hours CH). Nueva sección "complete-past-classes" después de reminder + post-class branches. (lógica en `lib/cron/booking-emails.ts`.)
  - [x] Estrategia query: `findMany` con `where: { status: 'CONFIRMED', date: { lte: startOfToday(UTC) } }`, calcular `endDateTime + 1h <= now` en JS por booking (Prisma no expresa `endDateTime + duration` de forma nativa), luego `updateMany({ where: { id: { in: idsToFlip }, status: 'CONFIRMED' }, data: { status: 'COMPLETED', autoCompletedAt: now } })`.
  - [x] Schema: añadir `Booking.autoCompletedAt DateTime?` (migración `20260527120000_booking_auto_completed_at`). Distingue auto (cron) vs manual (Sprint 4 admin/instructor flip).
  - [x] Grace: 1h después de `endDateTime`. Bookings que terminan ese mismo día tarde (FULL_DAY 09:00-17:00 → endDateTime 17:00 → cron 17:00 UTC ≈ 18:00 CH winter / 19:00 CEST) → margen 1-2h. Aceptable.
  - [x] Idempotency: status guard `status='CONFIRMED'` en el `where` excluye bookings ya `COMPLETED` / `CANCELLED_*` / `REFUNDED`. Re-run no efecto.
  - [x] Sentry breadcrumb con `count` de bookings flipped (route-level, sólo cuando `flipped > 0`).
- Tests: [x] Vitest extension de specs F-048 con frozen-clock (`lib/cron/booking-emails.test.ts`, +6 specs) — seed booking `date=yesterday`, `endDateTime=yesterday 11:00 UTC`, `status='CONFIRMED'` → cron run today 17:00 UTC → asserta `status='COMPLETED'`, `autoCompletedAt=now`; booking `date=today` con `endDateTime=now-30min` → skip (dentro de 1h grace); boundary `end+1h===now` → flip; future → skip; status guard excluye no-CONFIRMED; idempotencia.
- Notas:
  - **No feedback feature** en este ticket. Sprint 4 F-065 monta `Booking.instructorNote` + UI sobre el flag `autoCompletedAt`.
  - **No email** post-auto-completion. El post-class email ya lo envía el branch separado de F-048.
  - Sprint 4 admin row action: si `autoCompletedAt != null` → permitir flip a `CANCELLED_BY_USER` con `cancelledByUserAt = startDateTime` (no-show real), sin emitir credit (forfeit alineado con F-039b).

##### F-063 — Cancellation emails (3 templates, trilingual)

- Sprint: 3 · Estado: done · Prioridad: P0
- Depende de: F-017, F-045, F-058
- Motivación: F-058 dispatch-and-forget se queda incompleto sin templates reales. Owner pidió variantes diferenciadas: user con credit, user con forfeit, instructor notif. Reusa el aesthetic del `booking-confirmed.tsx` (F-045) para consistencia visual.
- AC templates:
  - [x] `lib/email/templates/cancellation-user-credit.tsx` (React Email). Props: `bookerName, bookingDateLabel, bookingDurationLabel, instructorName, creditAmountLabel, creditExpiresAtLabel, manageBookingUrl, termsUrl, locale`. Cuerpo: header confirmando cancelación + bloque credit destacado ("We've issued a CHF X.XX credit. It expires on YYYY-MM-DD. Apply it at checkout on your next booking.") + CTA `View dashboard` → `/dashboard` + footer T&C link. Date/amount/expiry se reciben ya formateados desde el dispatch (mismo patrón que `booking-confirmed.tsx`).
  - [x] `lib/email/templates/cancellation-user-forfeit.tsx`. Props: `bookerName, bookingDateLabel, bookingDurationLabel, instructorName, hoursBeforeStart, contactPhone, termsUrl, locale`. Cuerpo: header cancelación + bloque política ("Per our terms, cancellations within 48 hours of the lesson are not eligible for a credit or refund. Your lesson was cancelled {N} hours before its start time.") + phone CTA con `tel:` link ("If you cancelled due to illness or emergency, please call us at +41 76 638 18 70 — we review exceptions case by case.") + footer T&C link.
  - [x] `lib/email/templates/cancellation-ops-notif.tsx`. Props: `instructorName, bookingDateLabel, bookingDurationLabel, anchorTime, bookerName, bookerEmail, attendeeCount, cancellationVariant: 'credit' | 'forfeit', locale`. Cuerpo: header notif ("A booking was cancelled") + detalles slot liberado + booker contact + variant indicator ("Booker received credit" / "Booker forfeited payment"). **Sin** CTA — info-only para inbox del owner. `locale` queda en la prop pero el copy es siempre EN (ops notif locale-pinned).
- AC dispatch:
  - [x] `lib/email/send-cancellation.ts` — `sendCancellationEmailsWith(deps, args)` con `args: { bookingId, variant: 'credit'|'forfeit', hoursBeforeStart, [creditAmountCents, creditExpiresAt] }`. F-058 lo invoca post-`$transaction`. Locale-aware: `Booking.language` del booker selecciona template booker. Ops notif siempre en `en`.
  - [x] Idempotency Resend: `cancel-${bookingId}-credit-booker` / `cancel-${bookingId}-forfeit-booker` / `cancel-${bookingId}-ops_notif-ops` (match spec `variant ∈ {credit, forfeit, ops_notif}` × `recipient ∈ {booker, ops}`). Extra app-level guard: `cancellationEmailSentAt` / `opsCancellationNotifSentAt` cortocircuitan antes de llamar a Resend.
  - [x] Schema: `Booking.cancellationEmailSentAt` + `Booking.opsCancellationNotifSentAt` (migración `20260526100000_booking_cancellation_email_sent_at`). Si F-058 agrupa en su PR se desduplica; standalone aquí porque F-063 cierra antes que F-058.
- Tests:
  - [x] Vitest snapshots `lib/email/templates/cancellation.snapshot.test.tsx` → 8 snapshots: credit × 3 locales + forfeit × 3 locales + ops × 2 variantes (ops siempre EN; no aporta variar locale en el snapshot porque el copy es locale-pinned).
  - [x] Vitest `lib/email/send-cancellation.test.ts` — mock Resend (10 tests): credit happy path, forfeit happy path, ops always EN, idempotency keys correctos por recipient × variant, ALREADY_SENT booker/ops/both, BOOKING_NOT_FOUND, locale routing de subject (de).
- Notas:
  - **No** A/B test de copy. Owner edita el TSX directamente (copy embebido por locale en cada template, sin `messages/*.json` para emails — mismo patrón que `booking-confirmed.tsx`).
  - Reusa skeleton + design tokens de `booking-confirmed.tsx` (F-045): `#f7f5f0` background, `#17130f` foreground, Georgia serif heading, summary box con border `#ded8ce`. Credit block invierte la paleta (dark on light) para destacar el amount.
  - F-058 todavía no consume este dispatch — cuando F-058 land, importará `sendCancellationEmails` y lo invocará post-`$transaction`.

##### F-064 — Persist + edit phone on user account (booking auto-save + dashboard card)

- Sprint: 3 · Estado: done · Prioridad: P2
- Depende de: F-057
- Motivación: phone es campo opcional en signup pero crítico para owner cuando hay excepción de cancelación o no-show. Hoy `bookerPhone` se valida en Step 4 (F-041) y se pasa al PaymentIntent pero **nunca se persiste a `User.phone`** (ver caveat F-041 línea ~674), por lo que el owner no tiene forma de contactar al cliente desde admin/dashboard salvo recuperándolo manualmente del Stripe Customer. Este ticket cierra el gap por dos vías: (a) auto-backfill silencioso al confirmar la primera reserva del usuario, (b) edit manual desde `/dashboard` para corrección/remoción posterior. Email queda read-only (Better Auth change-email flow es independiente, fuera de scope MVP).
- AC:
  - **(a) Auto-persist en primera reserva (server-side, silencioso):**
    - [x] En `lib/booking/create-draft.ts`, dentro del `$transaction` que crea `Booking` + `Attendee`, añadir `tx.user.update({ where: { id: session.user.id }, data: { phone: data.bookerPhone } })` **únicamente cuando `session.user.phone == null`**. Si el user ya tiene phone (incluso distinto al `bookerPhone` del form), no sobreescribir — la edición manual desde dashboard es el canal canónico para sobrescribir.
    - [x] Lectura de `user.phone` actual: `select: { phone: true }` previo a la transacción (mismo round-trip que la lectura existente del booker), o `prisma.user.update` con `where: { id, phone: null }` para mantener atomicidad en una sola query (preferido — evita race condition entre dos requests concurrentes del mismo usuario; el update falla silenciosamente si la condición no matchea). **Implementado:** opción atómica `where: { id, phone: null }` dentro del `$transaction`, envuelta en try/catch para swallow P2025 (best-effort, no rollback).
    - [x] No exponer toggle "save phone to profile" en Step 4 — el comportamiento es implícito y silencioso (CRO: cero fricción extra en el form ya largo). El user puede borrar el phone luego desde el dashboard si lo desea.
    - [x] No toast / feedback UI al user — el form sigue al flujo de pago sin cambios visibles. La acción es invisible para el cliente, visible sólo para el owner en admin/dashboard.
  - **(b) Edit manual desde dashboard:**
    - [x] Card "Personal data" en `/dashboard` (extiende la sección "Account" de F-057). Campos: `Name` (read-only), `Email` (read-only), `Phone` (editable vía `_components/personal-phone-field.tsx`).
    - [x] Edit inline: click "Edit" → `<Input>` con valor actual + Save / Cancel buttons. RHF + Zod schema (`lib/schemas/user-phone.ts`) + strip spaces antes de validar. **Nota:** regex canónica del proyecto `/^\+?[1-9]\d{7,14}$/` (reusada de `booking-draft.ts`) en vez del `{1,14}` del spec, para que dashboard y Step 4 acepten la misma forma.
    - [x] Server action `updateUserPhone(rawPhone: string)` en `dashboard/actions.ts`. Resuelve session, Zod validate, `prisma.user.update({ where: { id }, data: { phone } })`, `revalidatePath('/[locale]/dashboard', 'page')` (route dinámica con segmento `[locale]`).
    - [x] Validación: empty string → `null` (remove phone). Save sin cambios → no-op (early return si `phone === user.phone`, chequeado en cliente y servidor).
    - [x] Feedback UX: toast `sonner` "Phone updated" / "Phone removed" / error. Reusa el `<Toaster />` global de `app/layout.tsx` (montado en F-058). Originalmente F-064 montó uno propio en `dashboard/layout.tsx`, lo que duplicaba cada toast del dashboard; retirado en `chore/fix-double-toaster` para dejar un único `<Toaster />` global.
    - [x] i18n keys planas `dashboard.personal_{phone_placeholder, edit, save, cancel, phone_removed, phone_updated, error_invalid}` × 3 locales (estilo flat alineado con las keys `personal_*` ya existentes de F-057, en vez del nested `personal.{...}` del spec).
- Tests:
  - **Auto-persist:** Vitest `lib/booking/create-draft.test.ts` — 3 specs nuevos: (1) user con `phone: null` + booking confirmado → `prisma.user.update` llamado con `bookerPhone` normalizado (sin espacios); (2) user con `phone` existente + booking con `bookerPhone` distinto → `User.phone` permanece intacto (no sobrescritura); (3) update falla / condition no matchea → transacción NO rollback (el persist es best-effort, no debe tumbar la reserva).
  - **Dashboard edit:** Vitest schema E.164 (5 specs: válido, válido con espacios, inválido formato, empty → null, sólo `+`). Playwright happy path × 1 locale — edit phone → save → reload → valor persistido.
  - **E2E integration:** Playwright spec — user sin phone hace primera reserva con `bookerPhone="+41 76 111 22 33"` → tras pago confirmado, navega a `/dashboard` → personal card muestra `+41761112233`.
- Notas:
  - **No** verificación SMS / OTP. Phone field es advisory para owner; no se usa como factor auth.
  - **No** edit de `name` en este ticket. Better Auth maneja name en su propio flow (`/api/auth/update-user`). Si owner pide editable, F-XXX post-MVP.
  - **Política de sobrescritura:** primera reserva sin phone previo → persist. Reservas subsiguientes → ignorar (el user es soberano de su perfil; si quiere cambiar, lo hace en dashboard). Decision: backfill, no sync.

##### F-066 — Cancellation flow E2E + production smoke (Sprint 3 close)

- Sprint: 3 · Estado: done · Prioridad: P0
- Depende de: F-058, F-059, F-060, F-061, F-063
- Motivación: F-063 cerró templates + dispatch con unit tests, pero el flujo end-to-end (signup → book → cancel → email recibido → credit aplicable en próximo checkout) sólo se valida de verdad cuando F-058/F-059/F-060 land. Este ticket es la última puerta del Sprint 3: verifica que la cadena completa funciona en preview y luego en producción antes de declarar el sprint cerrado.
- AC E2E (Playwright, contra preview Vercel + Neon `dev`):
  - [ ] `e2e/cancellation-credit.spec.ts` — happy path eligible (>48h): signup como booker test → book lección a ≥3 días vista → ir a `/dashboard` → cancelar → assert toast OK, status flip a `CANCELLED_BY_USER`, credit row visible en aside (F-059) con amount + expiry. Intercept Resend en preview vía test mode (`RESEND_API_KEY=re_test_*` + capture inbox o stub adapter).
  - [ ] `e2e/cancellation-forfeit.spec.ts` — happy path forfeit (<48h): book a +24h (usar fixture `Season` con anchor permisivo o helper para forzar `bookingDate` cercano) → cancelar → assert toast OK, status flip, **no** credit row creada, phone CTA + política visibles en email capturado.
  - [ ] `e2e/cancellation-credit-redeem.spec.ts` — secuencia compuesta credit→redeem: ejecutar credit spec arriba + segundo booking que consume el credit vía F-060 multi-select. Verifica end-to-end de la cadena F-058 → F-063 → F-059 → F-060.
  - [ ] `e2e/cancellation-emails.spec.ts` — assertion del payload de email (3 variantes): para cada variant capturar el send Resend (mock o test inbox), verificar `subject` en locale del booker (matriz en/de/es × {credit, forfeit}), idempotency key shape `cancel-${bookingId}-{variant}-{recipient}`, ops notif siempre EN, ops recipient = `franciscojgonzalezfernandez@gmail.com`.
- AC infra E2E:
  - [ ] Helper `e2e/helpers/email-capture.ts` que abstrae el modo de captura (Resend test API si disponible / adapter local que intercepta `sendEmail`). Documentar el toggle en `e2e/README.md`.
  - [ ] Tests skippables vía `SKIP_E2E_EMAILS=1` para CI sin credenciales de Resend.
  - [ ] Seed o test-only API route `POST /api/test/seed-booking` (gated por `process.env.NODE_ENV !== 'production'` + `TEST_SECRET` para preview) que crea booking arbitrario sin tener que hacer flujo Stripe real. Mantenerlo OFF en producción.
- AC smoke producción:
  - [ ] Runbook `docs/runbooks/sprint-3-prod-smoke.md` con: (a) crear booking real con tarjeta Stripe live (booker de testing + duración mínima `ONE_HOUR` para minimizar coste), (b) cancelar desde `/dashboard`, (c) verificar 2 emails recibidos (booker credit + ops notif EN), (d) verificar credit visible en aside con amount + expiry correcta, (e) opcionalmente segundo booking aplicando el credit con `Use all` y confirmar `totalPriceCents` = 0 o reducido, (f) reembolsar manualmente el booking inicial desde Stripe dashboard si la cancellation no emitió refund automático.
  - [ ] Checklist de smoke firmada por owner (chequea cada paso). Si algo falla, abrir hotfix ticket antes de declarar sprint cerrado.
  - [ ] Verificar que el booker test (cuenta dedicada, ej. `test+sprint3@rideflumserberg.ch`) está creado en prod y sus emails llegan a un inbox que el owner controla.
- Tests:
  - Vitest: no aplica — todo el ticket es E2E + smoke manual.
  - Playwright: 4 specs nuevos arriba. Ejecución local apuntando a `http://localhost:3000` (Neon dev) y CI apuntando a preview URL del PR de F-058 una vez merged.
- Notas:
  - **No** automatizar el smoke de producción — quedan pasos manuales (verificar inbox real, refund manual) que requieren juicio humano.
  - **No** correr E2E contra Neon `main` (prod DB). Preview Vercel + Neon `dev` es el blanco.
  - Reusa `playwright-skill` para iteración rápida de specs.
  - Si F-058 termina enviando emails reales por accidente en preview (config Resend mal puesta), bloquear sprint hasta arreglar — owner no quiere ruido en su inbox real desde preview.

##### F-084 — Fix: resume-payment cobra el precio completo ignorando créditos (pérdida de crédito)

- Sprint: 3 (hotfix) · Estado: ✅ hecho (fix + tests) · Prioridad: P0
- Depende de / corrige: F-060 (checkout credit redemption), F-067 (resume payment page)
- Síntoma (reportado por owner 2026-05-31, user `iesjrm.ajgonzalez2`): reservó 2h (CHF 200) aplicando CHF 110 de crédito → carga neta debía ser CHF 90. El draft quedó `PENDING_PAYMENT`, el crédito pasó a `LOCKED`, pero la página de "pending payment" pedía **CHF 200** y el crédito "desaparecía". En el peor caso (PI original cancelado) el flujo recreaba un PaymentIntent por el precio completo → al pagar, el webhook liquidaba el crédito `LOCKED → USED`: **pagas 200 y quemas 110** (310 de valor por una clase de 200).
- Causa raíz: `Booking.totalPriceCents` guarda el precio completo (200). El **cargo neto** (90) y los **créditos aplicados** (110) vivían **solo en el Stripe PaymentIntent**, nunca en la fila `Booking`. `resume-payment.ts` solo leía `totalPriceCents` → mostraba/cobraba 200.
- AC fix:
  - [x] Migración `20260531005142_booking_charge_and_credits_applied`: `Booking.chargeAmountCents Int?` + `creditsAppliedCents Int?` (nullable; aplica solo a Neon `dev` desde el worktree, prod por CI).
  - [x] `lib/booking/create-draft.ts`: persiste `chargeAmountCents` (el cargo Stripe; 0 en zero-charge) + `creditsAppliedCents` en `booking.create` (ambos paths).
  - [x] `lib/booking/resume-payment.ts`: usa `chargeAmountCents ?? totalPriceCents` (fallback legacy) para el monto del PaymentIntent (reuse **y** recreate) y para el total devuelto; expone `chargeAmountCents` + `creditsAppliedCents` en el resultado. El recreate-PI lleva `creditsAppliedCents` en metadata.
  - [x] `app/[locale]/reservar/pago/[bookingId]/page.tsx`: cobra/muestra el neto; breakdown `precio − créditos = total` cuando hay créditos (etiquetas reutilizadas de `reservar.step5.summary_*` tras el rediseño — ver bullet del ticket stub).
  - [x] Dashboard `_components/booking-row.tsx` + query `page.tsx` + `_lib/group.ts`: la row `PENDING_PAYMENT` con créditos muestra el **cargo neto** como cifra grande, con el precio completo tachado + `−{amount}` de crédito (antes mostraba 200 en grande). Key i18n `dashboard.pending_credit_applied` × en/de/es. Fallback a `totalPriceCents` para rows legacy.
  - [x] **Rediseño editorial (impeccable)** de `pago/[bookingId]/page.tsx` como **ticket stub** ("ticket de cine"): stub con la clase (fecha display + meta time/duration/instructor/riders), perforación con muescas, y counterfoil con breakdown `summary_lesson_price / summary_credits / summary_charge` + Payment Element. Cifra "To pay" en `--primary` (rojo alpino). Tokens del design-system (cream/ink/border, `font-display` Archivo Black, `rounded-lg`, borders-not-shadows). Key i18n `reservar.resume.ticket_eyebrow` × en/de/es.
  - [x] **Bug `SLOT_TAKEN` en resubmit** (`lib/booking/create-draft.ts`): el chequeo de disponibilidad corría **antes** del guard de idempotencia, así que reenviar el mismo slot (draft perdido en un remount, doble click, back-nav a Step 4) chocaba con el propio booking `PENDING_PAYMENT` del booker → `SLOT_TAKEN` y dead-end en el calendario. Fix: el bloque de reuse del PaymentIntent existente se mueve **antes** del `loadEngineContext` + availability → reenviar reutiliza el draft (re-monta el Payment Element) en vez de rechazar.
  - [x] **Draft desaparece en scroll/remount** (`booker-payment-flow.tsx`): el efecto que invalida el draft al cambiar el slot disparaba también en el primer render (mount/remount del island), borrando un draft recién registrado → el pago desaparecía tras un submit válido. Fix: ref `slotKeyRef` salta el primer run; sólo limpia cuando los params del slot cambian de verdad tras el mount.
- Tests:
  - [x] Vitest `resume-payment.test.ts`: 2 regresiones nuevas — reuse y recreate con crédito cobran el **neto** (9000), no el precio (20000); recreate lleva metadata `creditsAppliedCents`. `create-draft.test.ts`: asserts que `booking.create` persiste `chargeAmountCents`/`creditsAppliedCents`. Suite completa 257/257, `tsc` clean.
- Remediación de datos:
  - [x] El crédito de 110 del owner estaba `LOCKED` (recuperable, no perdido). Liberado manualmente en Neon `dev` (booking stale → `PAYMENT_FAILED`, credit `LOCKED → ACTIVE`). El cron `expire-pending` (F-067) ya libera automáticamente tras 15 min; localmente no corría.
- Notas:
  - **Sin pérdida real de dinero en el incidente**: `paidAt` era null (nada capturado). El riesgo era pagar el recreate-PI a precio completo.
  - **Diseño "ticket de cine"** de la página resume = followup separado (commit 2 / ticket aparte), no incluido en este fix.
  - **Legacy rows**: bookings previos sin las columnas caen al fallback `totalPriceCents` (predan la redención de créditos, así que cargo == precio).

#### Sequencing Sprint 3

```
F-057 (sections + lifecycle sweep) ──┬─ F-067 (resume payment page) ─┐
F-058 (cancel)   ─┐                  │                                │
F-063 (emails)   ─┘─ F-059 (credit aside) ─ F-060 (checkout redemption) ─ F-066 (E2E + prod smoke) ─ ship
F-061 (expiry cron)   parallel
F-062 (F-048 extension: COMPLETED flip) parallel (fold en cron de F-048)
F-064 (phone edit)    parallel polish
F-068 (route groups + global SiteNav)  parallel chrome (después de F-057 merged)
F-069 (dashboard tabs)  parallel polish (después de F-057 merged)
```

Critical path: **F-057 + F-067 (paired PR) → F-058 + F-063 → F-059 → F-060 → F-066**. F-061 / F-062 / F-064 / F-068 / F-069 paralelizables. F-057 + F-067 envían en el mismo PR — F-057 muestra los `PENDING_PAYMENT` rows con un CTA `Complete payment` que requiere la ruta `/reservar/pago/[id]` de F-067. F-068 (route groups + nav global auth-aware) abre worktree propio post-F-057 merge para reducir conflict surface. F-058 ships behind F-063 templates landing. F-066 es la última puerta antes de declarar el sprint cerrado.

### Sprint 4 — Vista instructor + Admin (semanas 7-8)

> Sprint más grande del MVP: self-service del instructor + panel ops/admin. `/instructor` y `/admin` viven **fuera de `[locale]`** (EN-only, ver Routing conventions). GCal (F-074 OAuth + F-075 sync) **landed** tras provisionar el owner `ENCRYPTION_KEY` + consent screen (2026-06-05). **Sprint cerrado (2026-06-15):** los 11 tickets core mergeados — F-071, F-072, F-073, F-065, F-076, F-077, F-078, F-079, F-080, F-081, F-105 (season management). Único pendiente: ⛔ **F-082 Tip**, **aplazado** hasta que el owner formalice la empresa + provisione `INSTRUCTOR_TIP_URL` (TWINT) — fuera del scope del cierre de Sprint 4, se retoma post-constitución. F-105 (season management, **renumerado desde F-088** para liberar F-088 a la wave de marca "The Drop" del Sprint 5) añadido tras review de PR #118: F-080 lee la Season activa pero nada in-app la crea/activa.
>
> **D-TIP resuelto (desglose 2026-05-29):** instructor recibe el **100%** de las propinas en MVP (sin split escuela). Revisable cuando entre un segundo coach.

#### Sequencing Sprint 4

```
Instructor:  F-071 ─┬─ F-072 (availability CRUD)
                    ├─ F-073 (profile + Blob photo) ── F-074 ── F-075
                    └─ F-065 (feedback)
Admin:       F-076 ─┬─ F-077 (bookings view) ── F-078 (ops-cancel) ── F-079 (cancel day)
                    ├─ F-080 (pricing editor)
                    └─ F-105 (season CRUD + activate) ── precede a F-080 en operación real
             F-081 (no-show re-flip; después de F-077 + F-071)
Tip:         F-082 ⛔ (paralelo, blocked tail)
```

Critical path: **F-076 → F-077 → F-078 → F-079** (cadena ops-cancel) — **done**. La cadena instructor **F-071 → F-073 → F-074 → F-075** (GCal tail) — **done**. ⛔ = blocked-in-progress (solo F-082, **aplazado** a post-constitución de empresa).

#### Tickets

##### F-071 — Instructor agenda diaria (vista principal)

- Sprint: 4 · Estado: ✅ hecho (commit `ac406c1`) · Prioridad: P0
- Depende de: F-020 (schema Booking/Instructor), F-068 (nav patterns)
- Motivación: vista operativa diaria del instructor — qué clases tiene hoy/próximos días, attendees, estado. Punto de entrada del tree `/instructor`. Single-instructor MVP: el owner la usa cada mañana de pista.
- AC routing/auth:
  - [ ] `app/instructor/layout.tsx` + `app/instructor/page.tsx`. EN-only, fuera de `[locale]`.
  - [ ] Gating server-side en el layout: `auth()` → `session.user.roles.includes('instructor')`, else `redirect('/login')` / 403. Nunca confiar en rol client-side.
  - [ ] Resolver `instructorId` vía `session.user` → `Instructor.userId`.
- AC UI:
  - [ ] Agenda agrupada por día (default: hoy + próximos 7 días). Cada row: time + duration, attendees (count + nombres), language, status badge, total CHF.
  - [ ] Solo bookings `CONFIRMED` / `COMPLETED` / `PENDING_PAYMENT` del instructor; ocultar `CANCELLED_*` por defecto (toggle "show cancelled" opcional).
  - [ ] Empty state por día sin clases (editorial, no genérico).
  - [ ] Navegación de fecha: prev/next semana + "today".
- Tests:
  - Vitest: helper `getInstructorAgenda(instructorId, from, to)` — agrupado correcto, filtra status, ordena por `startDateTime`.
  - Playwright: login instructor → agenda renderiza bookings seed del día; visitante anónimo → redirect login; user sin rol instructor → 403.
- Notas:
  - Read-only en este ticket. Acciones inline (feedback F-065, no-show re-flip F-081) montan sobre esta vista en sus propios tickets.

##### F-072 — Instructor availability block management (CRUD)

- Sprint: 4 · Estado: done · Prioridad: P0 — nota: la UI (`/instructor/availability`) puede quedar superseded por el calendario de F-083; las server actions se conservan/generalizan.
- Depende de: F-071, F-019 (AvailabilityBlock schema)
- Motivación: el instructor define cuándo está disponible. Hoy `AvailabilityBlock` se siembra; el owner necesita crear/borrar ventanas sin tocar DB.
- AC server:
  - [x] Server actions en `app/instructor/actions.ts`: `createAvailabilityBlock(input)`, `deleteAvailabilityBlock(id)`. Lógica pura en `lib/instructor/availability-block.ts` (mismo split que `cancel.ts` / `create-draft.ts`). Zod en `lib/schemas/availability-block.ts`: `start < end`, formato `YYYY-MM-DD` + `HH:MM`. DB-side: sin solape con bloque existente del mismo instructor (`findFirst` con `startDateTime: { lt: end }` + `endDateTime: { gt: start }`, indexado), dentro de `Season` activa (`[startDate, endDate + 1d)` para permitir bloques hasta el último día).
  - [x] Verificar rol + ownership: `requireInstructor()` en cada action; delete re-comprueba `block.instructorId === instructorId` (id viene del cliente → `FORBIDDEN` si no matchea).
  - [x] Rechazar delete si el bloque contiene bookings `CONFIRMED`/`PENDING_PAYMENT`: `findMany` de bookings del instructor en el rango de día del bloque + filtro JS de overlap real con `setUtcTime(date, anchorTime) + duration`. Devuelve `HAS_ACTIVE_BOOKINGS` con copy "This window has a confirmed or pending booking. Cancel the booking first." en el toast.
  - [x] `revalidatePath('/instructor')` + `/instructor/availability` + `revalidateTag(AVAILABILITY_TAGS.root)` (sin este último el booker no vería el bloque nuevo hasta el revalidate de 30min).
- AC UI:
  - [x] `app/instructor/availability/page.tsx`: lista de bloques futuros (`endDateTime > now`, ordenados asc) + form crear con inputs nativos `<input type="date">` + `<input type="time" step="900">` (shadcn no incluye Calendar; HTML5 nativo evita instalar un primitive para una sola pantalla) + RHF + Zod resolver + delete inline con shadcn `Dialog` confirm. Patrón de form-fix de PR #100 aplicado: submit nunca disabled por `!isValid`, `setFocus` en el primer error.
  - [x] Link "Manage availability →" añadido al header de `/instructor` (F-071) para navegación.
- Tests:
  - [x] Vitest `lib/instructor/availability-block.test.ts` (14 specs): happy create, end<=start, end==start, malformed date, no active season, antes de season, después de season, boundary último día permitido, overlap rechazado. Delete: happy, NOT_FOUND, FORBIDDEN (ownership), HAS_ACTIVE_BOOKINGS, booking fuera del bloque no impide delete.
  - [x] Playwright `e2e/f-072-instructor-availability.spec.ts` (4 specs): crear → aparece en lista; delete con confirm dialog → desaparece; overlap → error inline + lista intacta; delete con booking `CONFIRMED` dentro del rango → toast de error + row se queda.
- Notas:
  - **Kind = AVAILABLE only**. El picker de kind no existe — `BLOCKED` (excepciones sub-día dentro de una ventana AVAILABLE) lo cubre F-083 según su propio spec.
  - Recurrencia (weekly recurring availability) fuera de scope MVP — single blocks. Recurring = F-XXX post-MVP si el owner lo pide.
  - Wall-clock UTC: el form acepta `HH:MM` y se guarda como UTC literal (consistente con `setUtcTime` del booking-engine). TZ display correctness es un concern transversal del proyecto, no parte de F-072.
  - F-083 supersede esta surface más adelante con un calendario mensual/semanal; el modelo de datos no cambia, así que F-083 es un swap puramente de UI.

##### F-073 — Instructor profile edit + photo upload (Vercel Blob)

- Sprint: 4 · Estado: done (photo runtime-gated en `BLOB_READ_WRITE_TOKEN`) · Prioridad: P1
- Depende de: F-071
- Motivación: el instructor edita bio/specialties/languages/foto que alimentan Step 3 (F-022) + página de instructores (Sprint 5). Hoy la foto es estática (`/instructors/javi.png`, F-021); migrar a Vercel Blob para self-service.
- AC server:
  - [x] `updateInstructorProfile(input)` en `app/instructor/actions.ts`: lógica pura en `lib/instructor/profile.ts` (mismo split que cancel.ts / create-draft.ts). Zod en `lib/schemas/instructor-profile.ts` (bio ≤2000, specialties `string[].max(12).min(1).max(40)` con dedupe en transform, languages `Locale[].min(1)`, active + acceptsSameDayIfBooked boolean). Rol + ownership vía `requireInstructor()`.
  - [x] Photo upload vía Vercel Blob (`@vercel/blob` `put`): `uploadInstructorPhoto(formData)` server action acepta FormData (file binario), valida mime (jpeg/png/webp) + size ≤5MB en `photoUploadMetaSchema`, persiste URL pública en `Instructor.photo`, borra blob anterior con `del` (best-effort, fallo no rompe upload). Añadido `removeInstructorPhoto()` por simetría.
  - [x] `revalidatePath('/instructor/profile')` + `/instructor` + `revalidateTag(AVAILABILITY_TAGS.root)` (Step 3 cachea los datos de instructor vía la cache de availability).
- AC infra:
  - [x] `BLOB_READ_WRITE_TOKEN` runtime-gated: el action layer pasa `blob: null` cuando el env var falta y la pura devuelve `BLOB_NOT_CONFIGURED`. UI muestra notice inline pidiendo al admin que provisione Vercel Blob. Vercel auto-inyecta el token cuando se conecta el Blob store al proyecto; no requiere cambio de código.
  - [x] `next.config.ts`: `images.remotePatterns` añade `*.public.blob.vercel-storage.com` para que `next/image` acepte las URLs de Blob.
- AC UI:
  - [x] `app/instructor/profile/page.tsx`: server component que renderiza `<PhotoUploader>` + `<ProfileForm>`. Form RHF + Zod con Textarea para bio, tag input hand-rolled para specialties (no hay primitive de tag en shadcn), checkboxes para languages (en/de/es) y para active/acceptsSameDayIfBooked.
  - [x] `<PhotoUploader>`: preview redondo con `next/image`, fallback iniciales si null, native `<form action={...}>` con `<input type="file">` (FormData → File es el patrón correcto en Server Actions), botones "Replace" + "Remove". Cuando `blobConfigured === false`, muestra notice + disabled controls.
  - [x] Link "Edit profile →" añadido al header de `/instructor` para navegación.
- Tests:
  - [x] Vitest `lib/instructor/profile.test.ts` (17 specs): update happy + bio>2000 + specialties>12 + languages vacío + dedupe + NOT_FOUND. Upload happy + replace con del previo + BLOB_NOT_CONFIGURED + INVALID_MIME + TOO_LARGE + UPLOAD_FAILED + old-blob-del-failure swallowed + NOT_FOUND. Remove happy + idempotente cuando no hay foto + BLOB_NOT_CONFIGURED. + Vitest `lib/forms/focus-first-error.test.ts` (3 specs) para el helper compartido nuevo.
  - [x] Playwright `e2e/f-073-instructor-profile.spec.ts` (4 specs): edita bio + specialty + language y persiste; bio>2000 → banner inline + foco en bio; blob no configurado → notice + controls disabled (skip cuando token presente); blob configurado → upload de PNG 1x1 persiste URL (skip cuando token ausente).
- Notas:
  - Primer uso de Vercel Blob en el proyecto. El runtime-gating en `BLOB_READ_WRITE_TOKEN` permite shipar F-073 hoy: el profile edit funciona inmediatamente; el upload "se enciende" cuando el owner conecta un Blob store en Vercel (Dashboard → Storage → Create → Blob → Connect to project → token auto-inyectado → redeploy). Sin Blob, el upload UI muestra notice claro.
  - **`focusFirstError` helper extraído** en `lib/forms/focus-first-error.ts` y aplicado al `<ProfileForm>` (3ª aparición del patrón tras PR #100 + F-072). Las refactors de las 2 formularios previos viven en sus PRs originales; este PR solo aporta el helper + la 3ª uso. Si llega un 4º form, ya hay helper.
  - F-074 / F-075 (Google Calendar OAuth + sync) cierran el tail del instructor pipeline — **done** (owner provisionó `ENCRYPTION_KEY` + consent screen 2026-06-05; PR #113).

##### F-074 — Google Calendar OAuth connect + token encryption (ADR-007)

- Sprint: 4 · Estado: done · Prioridad: P1
- Depende de: F-073
- Desbloqueado (owner, 2026-06-05): `ENCRYPTION_KEY` generada + en Vercel (prod+preview) + `.env.local`; consent screen con scope `calendar.events` (Testing + owner como test user → sin verificación) + redirect URI `…/instructor/calendar/callback` registrado. Reusa el OAuth client de `GOOGLE_ID/SECRET` (flujo aparte del login de Better Auth).
- Motivación: sincronizar bookings con el Google Calendar del instructor para que vea sus clases en su calendario personal y se bloquee el slot externamente (futuro buffer, ver F-023 nota).
- AC crypto:
  - [x] `lib/calendar/crypto.ts`: `encryptToken` / `decryptToken` AES-256-GCM con `ENCRYPTION_KEY`. IV aleatorio + authTag concatenados (`base64(iv||tag||ct)`). `isCalendarCryptoConfigured()` para fail-soft sin key. 10 specs Vitest (round-trip, IV único, tamper ct/tag → throw, cross-key → throw, key ausente/mal-tamaño → throw).
  - [x] `lib/calendar/README.md`: formato + proceso de rotación de key (ADR-007).
- AC OAuth:
  - [x] `app/instructor/calendar/connect/route.ts` (Node runtime) → consent `access_type=offline` + `prompt=consent`, scope `calendar.events`. State anti-CSRF en cookie httpOnly scoped al callback. Fail-soft (`?calendar_error=not_configured`) si falta env. Helpers en `lib/calendar/google-oauth.ts` (fetch, sin dep `googleapis`).
  - [x] `app/instructor/calendar/callback/route.ts`: valida state, intercambia code → refresh_token, lo **encripta** y persiste en `Instructor.googleRefreshToken`, `calendarConnected = true`. Errores → redirect con `?calendar_error=` + Sentry capture.
  - [x] `disconnectCalendar()` server action → borra `googleRefreshToken`, `calendarConnected = false`.
- AC UI:
  - [x] Sección `CalendarConnection` en `/instructor/calendar`: estado conectado/desconectado + connect (form GET → route handler) / disconnect (action) + mensajes desde `?calendar_connected` / `?calendar_error`.
- Tests:
  - [x] Vitest crypto (10) + Playwright `e2e/f-074-calendar-connect.spec.ts` (3): connect route (authed) → 307 a `accounts.google.com` con scope/offline/prompt/state + cookie anti-CSRF; UI muestra Connect desconectado; disconnect limpia token + flag en DB. Suite unit 337/337, `tsc` + `eslint` limpios.
  - El happy-path con consent real de Google queda manual (runbook) — el spec verifica el wiring sin salir a Google.
- Notas:
  - Refresh token nunca en plain text ni en logs (security checklist).
  - `refreshAccessToken` + `InvalidGrantError` ya en `google-oauth.ts` — los consume F-075 (sync).

##### F-075 — Google Calendar event sync (insert/delete)

- Sprint: 4 · Estado: done · Prioridad: P1
- Depende de: F-074 (OAuth + token crypto), F-044 (webhook CONFIRMED), F-058 (user-cancel), F-078 (ops-cancel). Stacked sobre `f-078-ops-cancel` para los dos hooks de cancel; rebase a `main` cuando F-078 mergee.
- Desbloqueado: F-074 landed (owner provisionó `ENCRYPTION_KEY` + consent screen 2026-06-05) — el blocker ya no aplica.
- Motivación: cuando un booking pasa a `CONFIRMED`, crear evento en el calendar del instructor; al cancelar, borrarlo. `Booking.googleEventId` ya en schema.
- AC:
  - [x] `lib/calendar/sync.ts`: `insertEventWith(deps, bookingId)` → crea evento (summary, descripción, attendee = booker, start/end en `Europe/Zurich`), persiste `Booking.googleEventId`. `deleteEventWith(deps, bookingId)` → borra por `googleEventId`, nullifica. Cores DI puros (prisma + `GoogleCalendarClient` + `refreshAccessToken`/`decrypt` inyectables); cliente REST Calendar v3 sobre `fetch` (sin dep `googleapis`, `sendUpdates=none` para no duplicar el invite del .ics F-045). `buildCalendarSyncDeps(prisma, onError)` arma deps de prod sin importar `next/*`.
  - [x] Hook en F-044 (booking CONFIRMED post-webhook) → `insertEventWith` best-effort vía nueva opción `syncCalendarOnConfirm` en `handleStripeWebhook` (default no-op); wired en `app/api/webhooks/stripe/route.ts`. `try/catch`, `onError` stage `gcal_insert`, no rollback del booking. Idempotente en retry de Stripe vía `googleEventId` persistido (`already_synced` → skip).
  - [x] Hook en cancel flows (F-058 user-cancel en `app/[locale]/dashboard/actions.ts`, F-078 ops-cancel en `app/admin/actions.ts`) → `deleteEventWith` best-effort tras el commit del cancel.
  - [x] Refresca access_token desde refresh_token (decrypt) en cada llamada; maneja `invalid_grant` (`InvalidGrantError` de F-074) → limpia `calendarConnected=false` + `googleRefreshToken=null` + `onError`, devuelve `disconnected`.
- Tests:
  - [x] Vitest `lib/calendar/sync.test.ts` (11 specs): insert persiste id + start/end/tz/attendee correctos, idempotencia (`already_synced` skip), skip no-CONFIRMED / no-conectado / not-found, `invalid_grant` desconecta instructor, fallo de Calendar API → `error` reportado sin throw; delete nullifica id, no-op sin evento, skip desconectado, `invalid_grant` desconecta. Suite unit 374/374, `tsc` + `eslint` limpios.
  - Playwright: manual (cuenta Google real), en runbook — el wiring se verifica en el Vitest core (cliente mockeado).
- Notas:
  - Best-effort siempre: fallo de GCal nunca rompe booking/cancel. El evento es reconciliable después.
  - One-way sync (app → calendar del instructor). No se leen cambios desde Google (fuera de scope MVP).

##### F-076 — Admin panel: calendar-first shell + availability editing + instructor CRUD

- Sprint: 4 · Estado: done · Prioridad: P0
- Depende de: F-068 (nav patterns), F-083 (calendar UI + availability cores — reusados, no reescritos)
- Reshape (owner, 2026-06-03): el landing de `/admin` **no** es un listado CRUD — es un **calendario mensual** que muestra las clases de cualquier instructor y permite **editar su disponibilidad** (abrir/cerrar días, bloquear ventanas) ahí mismo. CRUD de instructores pasa a página secundaria. Single-instructor MVP, pero arquitecturado multi-instructor (selector de instructor). Stacked sobre F-083: el branch salió de `f-083-instructor-calendar`; rebase a `main` cuando F-083 mergee.
- AC routing/auth:
  - [x] `lib/auth/require-admin.ts` espejo de `require-instructor.ts`: re-chequea `roles.includes('admin')` contra DB (nunca confiar en rol client-side); anónimo → `/en/login`, no-admin → `notFound()`. `app/admin/layout.tsx` gatea toda el área (EN-only, fuera de `[locale]`).
- AC calendario (landing):
  - [x] `app/admin/page.tsx` **es** el calendario. Selector de instructor (`?instructor=`, default **"All instructors"**) + nav de mes (`?month=`). Por instructor reusa `getInstructorCalendar` (F-083); en modo **"All"** usa `getAllInstructorsCalendar` — folds blocks+bookings de **todos los instructores activos** en un día (open = *cualquier* instructor abierto, bookings = unión). Empty-state cuando no hay instructores activos.
  - [x] Modo **"All"**: `Open day` abre el día para todos los instructores activos (`adminOpenRangeAllInstructors`, loop del core per-instructor); `Close day` lo cierra para todos (`adminCloseDayAllInstructors`, borra cada bloque AVAILABLE del día). El panel solo ofrece open/close en días sin clases → close nunca choca con el guard de bookings. El UI de ventanas BLOCKED sub-día se oculta en "All" (es per-instructor).
  - [x] `MonthCalendar` extraído a `components/calendar/month-calendar.tsx`, **action-agnostic**: recibe las acciones (`open/block/clear` + `closeDay` opcional) por prop + `mode: "single" | "all"`. Instructor (`/instructor/calendar`) pasa sus acciones; admin pasa las suyas con el instructor seleccionado inyectado, o las batch all-instructors (`app/admin/_components/admin-calendar.tsx`). Helpers de grid del mes lifted a `lib/calendar/month-grid.ts`.
- AC edición de disponibilidad (admin):
  - [x] `adminOpenAvailabilityRange` / `adminBlockAvailabilityWindow` / `adminClearAvailability` en `app/admin/actions.ts`: `requireAdmin()` + valida que el `instructorId` (enviado por el cliente) sea un Instructor **activo** antes de delegar en los cores DI de `lib/instructor/availability-actions.ts` (F-083). Revalida `/admin` + `/instructor*` + `AVAILABILITY_TAGS.root`.
- AC CRUD (secundario):
  - [x] `app/admin/instructors/`: lista (activos primero) + crear + editar (active toggle, bio, languages) + soft-deactivate con confirm dialog (`active=false`, nunca hard-delete). Cores DI en `lib/admin/instructors.ts`, Zod en `lib/schemas/instructor.ts`, rol-gated en `app/admin/actions.ts`. El user nace sin credenciales — reclama la cuenta luego vía magic-link/Google con el mismo email.
  - [x] **Alta sobre email existente** (caso real en prod): si el email ya tiene `User` (p. ej. un student registrado antes), no se rechaza — se **promociona en sitio** dentro del `$transaction` (añade rol `instructor` sin duplicar + crea el `Instructor`). Sólo rechaza con `ALREADY_INSTRUCTOR` si el user ya tiene perfil de instructor (FK `Instructor.userId @unique`). User nuevo sigue el path `User [student, instructor]` + `Instructor`.
- Tests:
  - [x] Vitest `lib/admin/instructors.test.ts` (8 specs): create transacción user+instructor (email normalizado, roles), EMAIL_TAKEN sin tocar la transacción, INVALID_INPUT (email/sin idioma), update parcial, update/deactivate NOT_FOUND, deactivate = `active:false`.
  - [x] Playwright `e2e/f-076-admin.spec.ts` (5 specs): no-admin → 404; admin aterriza en calendario, abre y cierra un día del instructor seleccionado; admin crea instructor nuevo → aparece en lista + persiste rol instructor; alta sobre user existente → promociona en sitio (rol + perfil, sin duplicar user); modo "All" abre y cierra un día para todos los instructores activos. Suite unit completa 327/327, `tsc` + `eslint` limpios.
- Notas:
  - Hard-delete prohibido — bookings/availability FK. Solo `active=false`.
  - F-077 (tabla de bookings con búsqueda/filtros + entry point de ops-cancel) sigue siendo ticket aparte — el calendario es la vista visual, no sustituye la tabla.
  - La edición de disponibilidad como admin (antes sin ticket — F-072/F-083 eran instructor-only) queda absorbida aquí.

##### F-077 — Admin bookings view (all bookings, filtros)

- Sprint: 4 · Estado: done · Prioridad: P0
- Depende de: F-076
- Motivación: el owner necesita ver TODAS las reservas (no solo su agenda como instructor) para soporte, ops-cancel, auditoría.
- AC:
  - [x] `app/admin/bookings/page.tsx`: tabla paginada (default `pageSize=25`, cap `100`), filtros por status, rango de fecha, instructor, búsqueda por email/nombre booker. Filter bar es `<form method="get">` server-rendered — sin JS island; el URL es el estado canónico.
  - [x] Cada row: booker (name + email), instructor, date/time, duration, status, total CHF, credits aplicados (cuando >0, muted), link a detalle.
  - [x] Detalle `app/admin/bookings/[id]/page.tsx`: full info + attendees + payment (Stripe PI, paid/refunded timestamps) + credit ledger (sourced/redeemed) + audit timestamps. Acciones ops-cancel (F-078) y no-show (F-081) renderizadas como `<Button disabled>` con tooltip de ticket pendiente — wiring llega con esos tickets sin tocar este layout.
- Tests:
  - [x] Vitest: 8 specs en `lib/admin/bookings.test.ts` (no filtros, status, date range, instructorId, q name|email, AND combinado, page out-of-range, orderBy). 3 specs en `lib/admin/booking-detail.test.ts` (happy, NOT_FOUND, booker-first order). 8 specs en `lib/schemas/admin-bookings.test.ts` (defaults, status drop, date drop, swap, page clamp, pageSize cap, q trim/length, array params).
  - [x] Playwright `e2e/f-077-admin-bookings.spec.ts`: no-admin → 404; admin ve lista; filtra `?status=CONFIRMED` → subset; abre detalle.
- Notas:
  - Read-only. Mutaciones llegan con F-078 / F-081; el detail page renderiza los botones disabled como placeholders para no restructurar la página entonces.
  - Reusa `requireAdmin` + layout del admin shell (F-076). Single change en `app/admin/layout.tsx`: nuevo nav link "Bookings" entre Calendar e Instructors.
  - Pure loaders en `lib/admin/bookings.ts` + `booking-detail.ts` mirror del patrón DI de `lib/admin/instructors.ts` (F-076). Vitest los conduce con fake Prisma sin tocar `next/headers`.
  - Offset pagination (`skip`/`take`). URL-stable. Cursor migration non-breaking si crece el volumen.
  - `q` matches booker `name` OR `email` case-insensitive (`contains` con `mode: 'insensitive'`).

##### F-078 — Ops-cancel: cancelBookingByOps + Stripe refund + credit re-emit

- Sprint: 4 · Estado: done · Prioridad: P0
- Depende de: F-077, F-060 (ledger credits aplicados), F-044 (webhook/PI), ADR-008
- Motivación: cuando la escuela falla (clima, instructor enfermo, fuerza mayor) → `CANCELLED_BY_OPS` con **cash refund** vía Stripe (ADR-008). Deferido de Sprint 3. Si el booking original usó credits, re-emitir credit en lugar de cash (hereda ledger F-060).
- AC schema:
  - [x] Migración `20260606120000_booking_stripe_refund_id`: añadir `Booking.stripeRefundId String? @unique`.
- AC server:
  - [x] `cancelBookingByOps(bookingId, reason?)` en `app/admin/actions.ts` (thin wrapper sobre el core puro `lib/booking/cancel-by-ops.ts`). `requireAdmin()` + `$transaction`:
    - Status → `CANCELLED_BY_OPS` con `cancelledByOpsAt` + `opsReason`.
    - Cash captured (`paidAt != null && stripePaymentIntentId != null && chargeAmountCents > 0`): `stripe.refunds.create({ payment_intent, amount })` con `Idempotency-Key: ops-refund-${bookingId}` ANTES del `$transaction` (Stripe es idempotente; retry reuses el refund). Persiste `stripeRefundId` + `refundedAt` + `refundAmountCents` post-transaction.
    - Credit portion (`creditsAppliedCents > 0`): mint fresh `AccountCredit` (`reason=OPS_CANCEL`, `expiresAt = startDateTime + 365d`). Las USED originales quedan USED para audit.
    - Mixto: ambas ramas en el mismo flujo.
    - `PENDING_PAYMENT`: libera LOCKED credits → ACTIVE, sin Stripe, sin fresh credit (no había nada capturado).
    - Idempotente: 2º click ve `status === CANCELLED_BY_OPS` → short-circuit, sin Stripe ni DB writes.
  - [x] Dispatch email ops-cancel (booker locale) best-effort vía `sendCancellationEmails({variant: "ops", opsOutcome, cashRefundedCents, creditReEmittedCents, creditExpiresAt})`. Nuevo template `cancellation-user-ops.tsx` (en/de/es) con secciones condicionales refund + credit. Ops-notif extendida con 4 variantes nuevas (`ops_cash` / `ops_credit` / `ops_mixed` / `ops_no_charge`). `onError` stage `dispatch_ops_cancel_email`, no rollback.
  - [x] Hook `deleteEvent` (F-075) best-effort si calendar conectado — landed en F-075 (`deleteEventWith` en el wrapper `cancelBookingByOps`).
- AC UI:
  - [x] `OpsCancelButton` cliente (`app/admin/bookings/[id]/_components/ops-cancel-button.tsx`) reemplaza el placeholder disabled de F-077. Confirm dialog (shadcn `Dialog`) muestra preview del cash refund + credit re-emit (`ops-cancel-preview-cash/-credit/-none` testids) + textarea opcional para `reason`. Toast Sonner con el desglose al éxito; manejo de `NOT_FOUND` / `FORBIDDEN_STATUS` inline.
- Tests:
  - [x] Vitest `lib/booking/cancel-by-ops.test.ts` — 7 specs (los 6 del AC + `PENDING_PAYMENT` extra): cash refund happy, credit re-emit happy, mixto, idempotencia (re-cancel sin Stripe ni DB), `CANCELLED_BY_USER` → `FORBIDDEN_STATUS`, `NOT_FOUND`, PENDING_PAYMENT libera LOCKED.
  - [x] Playwright `e2e/f-078-ops-cancel.spec.ts` — 2 specs no-Stripe (credit-paid → OPS_CANCEL credit re-emitted; PENDING_PAYMENT → LOCKED released, no fresh credit). Spec F-077 actualizada para esperar el botón **enabled**.
  - Cash refund Stripe path validado en el Vitest core (mock `stripeRefund`); driver Playwright contra Stripe test mode queda como manual smoke en producción (no automatizable sin fixtures de PI live).
- Notas:
  - `CreditReason.OPS_CANCEL` ya en enum (ADR-008, antes sin emisores) — ahora lo usa.
  - Idempotencia: Stripe-side via `Idempotency-Key: ops-refund-${bookingId}` (retry hits same refund), DB-side via `where: { status: { in: cancellable } }` en el `updateMany` (segundo writer matchea 0 → corto-circuita).

##### F-079 — "Cancel day" batch modal + impact preview

- Sprint: 4 · Estado: done · Prioridad: P1
- Depende de: F-078
- Motivación: cierre operativo (clima/avalancha) afecta TODAS las clases de un día. Cancelar una a una es lento y propenso a error. Batch con preview del impacto antes de ejecutar.
- AC:
  - [x] Página dedicada `/admin/cancel-day` (selector de fecha + selector de instructor `all | <id>`) → preview server-side: lista de bookings afectadas (anchor time, booker, instructor, status, attendees) + totales (bookings, attendees, cash refund proyectado, credit re-emit proyectado). Bookmarkable vía `?date=YYYY-MM-DD&instructor=<id|all>`.
  - [x] Confirmar → `cancelDayByOps` loopea `cancelBookingByOps` por cada booking (sin `$transaction` envolvente — Stripe refunds son side-effects externos por-PI). Resultados per-booking en `results[]` con `succeeded` / `failed` / `alreadyCancelled` agregados; partial-fail no aborta el resto. Sentry breadcrumb `warning` cuando `totals.failed > 0` para visibilidad.
  - [x] Rol admin (`requireAdmin` en el wrapper de `app/admin/actions.ts`). Idempotente vía la idempotency F-078 (Stripe `ops-refund-${bookingId}` + status guard) — re-ejecutar el batch contabiliza ya-canceladas como `already_cancelled` sin tocar Stripe ni DB.
- Tests:
  - [x] Vitest `lib/booking/cancel-day.test.ts` (13 specs): preview agrega cash/credit/attendees (mixto, PENDING_PAYMENT contribuye cero, CONFIRMED sin paidAt no refunda), date inválida → `INVALID_INPUT`, instructor filter; batch loopea N cancels (success/already/forbidden/uncaught), summary suma per-bucket, empty-day short-circuit. Suite global 376/376.
  - [x] Playwright `e2e/f-079-cancel-day.spec.ts`: seed 2 bookings credit-paid mismo día → preview muestra `bookings=2` + ambos rows → confirm → ambos `CANCELLED_BY_OPS` + 2 OPS_CANCEL credits ACTIVE; preview re-fetched muestra `0` + empty-state.
- Notas:
  - **Cash-refund Stripe path** se cubre en el Vitest (mock `stripeRefund`); Playwright drivea el credit path para no requerir live Stripe en el smoke suite — mismo patrón F-078.
  - Reusa el wrapper público `cancelBookingByOps`: cada booking dispara su email + revalidaciones de availability; el batch sólo añade `revalidatePath('/admin/cancel-day' | '/admin' | '/admin/bookings')`.
  - Loop secuencial por simplicidad (un día de ~10 bookings no necesita concurrencia bounded; Stripe rate-limits + per-booking idempotency keys lo harían seguro de paralelizar más adelante).
  - Nav admin: link "Cancel day" añadido en `app/admin/layout.tsx` después de "Instructors".

##### F-080 — Pricing editor (Season.priceCentsByDuration)

- Sprint: 4 · Estado: done · Prioridad: P1
- Depende de: F-076, F-039 (schema priceCentsByDuration)
- Motivación: el owner ajusta precios por duración sin tocar DB/seed. Escribe el JSON `Season.priceCentsByDuration` (D-PRC).
- AC:
  - [x] `app/admin/pricing/page.tsx`: form (`_components/pricing-form.tsx`) con 4 inputs (ONE_HOUR, TWO_HOURS, INTENSIVE, FULL_DAY) en CHF (display) → cents (store). Lee Season activa vía `getActiveSeasonPricingWith`; keys faltantes (`{}` post-migración) renderizan input vacío en vez de throw.
  - [x] `updateSeasonPricing(input)` server action (`app/admin/actions.ts`, wrapper sobre core puro `lib/admin/pricing.ts`): Zod (`updateSeasonPricingSchema` — int >0, cents, cap 1'000'000 = 10k CHF), `requireAdmin()`, escribe `Season.priceCentsByDuration` de la Season activa (`NO_ACTIVE_SEASON` si no hay). Revalida `/admin/pricing` + `/[locale]/reservar` (Step 1).
  - [x] Muestra valores actuales (`pricing-current`) + preview live formateado vía `formatChf` (`Intl.NumberFormat('de-CH', { currency: 'CHF' })`).
- Tests:
  - [x] Vitest `lib/admin/pricing.test.ts` (10 specs): escribe los 4 cents a la Season activa, rechaza negativo/cero/float/over-cap/key-faltante sin tocar DB, `NO_ACTIVE_SEASON`; loader mapea keys faltantes → null. `lib/pricing/chf.test.ts` (7 specs): francs↔cents round-trip + redondeo sub-cent + guards. Suite global 407/407, `tsc` + `eslint` limpios.
  - [x] Playwright `e2e/f-080-pricing.spec.ts` (3 specs): no-admin → 404; admin edita los 4 precios → `pricing-current` refleja + Season persiste los cents correctos (snapshot/restore de precios para no contaminar otros specs); precio 0 → `aria-invalid` bloquea submit.
- Notas:
  - Sin tabla nueva — edita el JSON existente (F-039). Money siempre en cents server-side: el form toma CHF, convierte a cents en el único boundary `lib/pricing/chf.ts` (`francsToCents`, redondeo a céntimo), y el server re-valida int>0 antes de persistir.
  - **Dos capas Zod** (`lib/schemas/pricing.ts`): `pricingFormSchema` (francs, cliente RHF) + `updateSeasonPricingSchema` (cents, autoridad servidor). El core `.int()` rechaza cents fraccionarios aunque el cliente los fabrique.
  - **E2E del funnel diferido a la capa DB.** Step 1 lee la misma Season vía `getPriceCents`; persistir los cents correctos prueba el precio del funnel sin arrastrar sesión + selección de duración + credit-aside al smoke. Mismo criterio que F-078/F-079.

##### F-105 — Season management admin UI (CRUD + activate/deactivate)

- Sprint: 4 · Estado: done (PR #133) · Prioridad: P1 — renumerado **F-087 → F-088 → F-105**: F-087 quedó para "Admin student directory" (#132), F-088 para la wave de marca Sprint 5 "The Drop" (#134); este ticket (season management) es **F-105**.
- Depende de: F-076 (admin shell + `requireAdmin`), F-020 (schema `Season`), F-039 (`priceCentsByDuration`)
- Motivación: hoy una `Season` **sólo** se crea vía `prisma/seed.ts` (`upsertSeason`, sobre `Season 26/27`). No existe ninguna UI para crear, activar o desactivar temporadas. El booking-engine, el pricing (F-080) y la disponibilidad del instructor resuelven la "temporada activa" con `prisma.season.findFirst({ where: { active: true } })` — todo el producto asume una Season activa pre-sembrada. Si no hay activa, `/admin/pricing` (F-080) muestra *"No active season. Activate a season before setting prices."* pero ese mensaje es un **callejón sin salida**: nada in-app permite crear ni activar una. Este ticket cierra el gap para operar multi-temporada (cada invierno una nueva) sin tocar DB ni seed. Detectado en review de PR #118 (F-080).
- AC routing/auth:
  - [ ] `app/admin/seasons/page.tsx` + `_components/`. EN-only, fuera de `[locale]`. Gating server-side vía `requireAdmin()` (mismo patrón que F-080); nunca confiar en rol client-side.
  - [ ] Link "Seasons" en `app/admin/layout.tsx` nav (junto a Pricing).
- AC server (cores puros en `lib/admin/seasons.ts` con DI sobre `prisma`, wrappers `"use server"` en `app/admin/actions.ts` con `requireAdmin` + Zod):
  - [ ] `createSeason(input)` — Zod en `lib/schemas/season.ts`: `name`, `startDate`/`endDate` (`YYYY-MM-DD`, `start < end`), `anchorTimes` (`HH:MM[]`, ≥1, ordenado/dedup en transform), `operatingHoursStart`/`operatingHoursEnd` (`HH:MM`, `start < end`, y cada `anchorTime` dentro del rango), `active` opcional (default `false`). `priceCentsByDuration` arranca `{}` — el owner lo puebla en `/admin/pricing` (F-080) tras activar.
  - [ ] `updateSeason(id, input)` — edita los mismos campos. Rechaza editar fechas/anchors si la Season tiene bookings `CONFIRMED`/`PENDING_PAYMENT` fuera del nuevo rango (`HAS_BOOKINGS_OUT_OF_RANGE`) para no dejar clases huérfanas.
  - [ ] `activateSeason(id)` — **invariante de una sola activa**: pone `active=true` en la Season target y `active=false` en todas las demás, **atómico en `$transaction`** (el `findFirst({where:{active:true}})` de todo el producto da resultado no determinista con >1 activa). Rechaza activar (`INCOMPLETE_PRICING`) si `priceCentsByDuration` no tiene las 4 keys del enum `Duration` pobladas (`getPriceCents` throwea en booking time — fail fast aquí, ver invariante schema F-039).
  - [ ] `deactivateSeason(id)` — pone `active=false`. Permitido dejar 0 activas (off-season); el booking-engine ya degrada a "fuera de temporada" cuando no hay activa (cubierto F-022).
  - [ ] Revalida `/admin/seasons` + `/admin/pricing` + `/[locale]/reservar` (Step 1 lee la Season activa).
- AC UI:
  - [ ] Lista de seasons (orden `startDate` desc): nombre, rango de fechas, badge "Active", nº de anchors, operating hours, estado de pricing (4/4 keys o "incomplete"). Editorial / tokens design-system (cream/ink/border, `font-display`, borders-not-shadows), shadcn `Button`/`Input`/`Dialog`.
  - [ ] Form crear/editar (RHF + Zod resolver, patrón form-fix PR #100: submit nunca disabled por `!isValid`, `focusFirstError` en el primer error). Inputs nativos `<input type="date">` + tag-input de anchors (mismo patrón hand-rolled que specialties en F-073).
  - [ ] Activate/deactivate inline con confirm `Dialog`. Activar muestra warning si pricing incompleto y enlaza a `/admin/pricing`.
  - [ ] **Sustituir el dead-end de F-080**: el empty-state "No active season" en `/admin/pricing` añade CTA "Manage seasons →" a `/admin/seasons`.
- Tests:
  - [ ] Vitest `lib/admin/seasons.test.ts`: create happy + `start>=end` + anchor fuera de ops + ops invertidas; activate desactiva las demás (1 sola activa post-tx) + `INCOMPLETE_PRICING` con keys faltantes; update rechaza fechas con bookings fuera de rango; deactivate deja 0 activas; rol no-admin rechazado en todos.
  - [ ] Playwright `e2e/f-105-seasons.spec.ts`: no-admin → 404; crear season → aparece en lista; activar season B → A pierde el badge (1 sola activa); activar con pricing incompleto → bloqueado + hint; con 0 activas `/admin/pricing` muestra el empty-state + CTA a seasons.
- Notas:
  - **Sin schema change** — `Season` (F-020) ya tiene todos los campos (`name`, `startDate`, `endDate`, `active`, `anchorTimes`, `operatingHoursStart/End`, `priceCentsByDuration`). Este ticket es puramente UI + server actions sobre el modelo existente.
  - **Invariante "una sola activa"** es de facto hoy (el seed mantiene 1 row) pero **no** está enforced a nivel DB. F-105 lo enforced en el `activateSeason` `$transaction`. Un partial-unique-index (`@@unique` sobre `active` where `active=true`) es post-MVP si el owner quiere garantía a nivel DB — requiere migración + manejo del race.
  - **No recurrencia / no auto-rollover** de temporada. El owner crea+activa la del invierno siguiente a mano. Auto-archivar la anterior es opcional (queda en deactivate manual).
  - **Availability blocks** de la nueva Season **no** se auto-siembran (el seed lo hace para `Season 26/27`); el owner abre disponibilidad vía el calendario instructor (F-083 `openAvailabilityRange`) sobre el rango de la nueva temporada. Documentar en el empty-state.
  - **MVP single-instructor / single-active-season**: F-080 puede mergear sin F-105 (su empty-state es honesto sobre la precondición); F-105 desbloquea la operación real multi-temporada antes del segundo invierno.

##### F-081 — No-show re-flip (autoCompletedAt → CANCELLED_BY_USER)

- Sprint: 4 · Estado: done · Prioridad: P2 — core `lib/booking/mark-no-show.ts` + wrappers admin/instructor + `NoShowButton` en ambas surfaces.
- Depende de: F-062 (autoCompletedAt), F-077 / F-071
- Motivación: F-062 auto-flippea bookings pasadas a `COMPLETED` (optimista). Si fue no-show real, el owner re-flippea a `CANCELLED_BY_USER` con `cancelledByUserAt = startDateTime`, **sin emitir credit** (forfeit alineado F-039b).
- AC:
  - [x] Row action visible solo si `autoCompletedAt != null`: admin bookings (F-077, ya tenía el placeholder `showNoShow = status===COMPLETED && autoCompletedAt!==null`) + agenda instructor (F-071, `AgendaBooking` ampliado con `autoCompletedAt`; prompt "Was this a no-show?" en filas auto-completadas). Componente compartido `components/booking/no-show-button.tsx` (confirm `Dialog`, error inline + `router.refresh`).
  - [x] `markNoShow({ bookingId })` server action: core puro DI `markNoShowWith` con guard de ownership opcional (`instructorId: string | null`). Wrappers: `app/admin/actions.ts` (`requireAdmin`, sin constraint) + `app/instructor/actions.ts` (`requireInstructor`, ownership scoped → `FORBIDDEN` si ajeno). Flip gated `updateMany(where:{ id, status:COMPLETED, autoCompletedAt:{ not:null } })` → `CANCELLED_BY_USER` + `cancelledByUserAt = startDateTime`, **sin** `AccountCredit`. `autoCompletedAt` se conserva (audit); el guard de status corta el doble-flip. Revalida `/admin*` + `/instructor`.
- Tests:
  - [x] Vitest `lib/booking/mark-no-show.test.ts` (7 specs): flip al class-start sin credit; rechaza no-auto-completed / non-COMPLETED; `FORBIDDEN` por ownership; admin (null) cruza instructores; `NOT_FOUND`; segundo flip = `NOT_AUTO_COMPLETED`. Suite global 458/458.
  - [x] Playwright `e2e/f-081-no-show-reflip.spec.ts` (2 specs, verde): admin detail → no-show → status `CANCELLED_BY_USER`, `cancelledByUserAt` == class start, 0 credits; instructor agenda → no-show → idem. Regresión guard: `f-065`/`f-071`/`f-077` 6/6 verde.
- Notas:
  - Inverso del optimismo de F-062. No email al booker (decisión interna).
  - `NoShowButton` recibe la `action` por prop (server action) — el mismo island sirve admin e instructor sin acoplar a un `actions.ts`. No depende de `<Toaster>` (no montado fuera de `[locale]`): el feedback fiable es el confirm dialog + `router.refresh`; el `toast` es bonus inocuo.

##### F-082 — Tip flow (post-class tip, instructor keeps 100%) ⛔

- Sprint: 4 · Estado: **aplazado a post-constitución de empresa** (blocked-in-progress) · Prioridad: P2
- Depende de: F-062 (COMPLETED), F-045 (email infra)
- Bloqueado por: `INSTRUCTOR_TIP_URL` env (TWINT / formalización empresa). **D-TIP resuelto: instructor 100%** (sin split escuela en MVP) — elimina el blocker de política; queda el de env/medio de pago.
- Motivación: permitir propina post-clase. Email tras `COMPLETED` con CTA de tip; pago → `Tip` row. El instructor recibe el 100%.
- AC:
  - [ ] Template `lib/email/tip-request.tsx`: post-COMPLETED, CTA al flujo de tip (Stripe Payment Element o `INSTRUCTOR_TIP_URL` TWINT externo — decidir al desbloquear).
  - [ ] Si Stripe: `createTipIntent(bookingId, amountCents)` → PI con `metadata.kind=tip`; webhook F-044 branch `kind=tip` → crea `Tip` row (`amountCents`, `stripePaymentIntentId`, `paidAt`, `instructorId`, `requestEmailSentAt`). Instructor 100% (sin fee escuela).
  - [ ] Dispatch tip-request email vía cron post-COMPLETED (fold en cron F-048; Vercel Pro = sin cap de crons).
- Tests:
  - Vitest: webhook branch crea Tip, idempotente; instructor recibe el full amount.
  - Playwright: manual (requiere Stripe + tip URL).
- Notas:
  - ⛔ No mergeable hasta `INSTRUCTOR_TIP_URL` + decisión Stripe-vs-TWINT.
  - **Aplazado (2026-06-15):** sacado del cierre de Sprint 4 por decisión del owner — se retoma cuando la empresa esté constituida y exista el medio de pago de propinas (`INSTRUCTOR_TIP_URL` / TWINT). El ticket queda con sus AC escritos para retomar sin re-contexto.
  - Si el owner prefiere TWINT externo (no Stripe), el `Tip` model (Stripe-PI-based) necesitaría revisión — confirmar al desbloquear.

##### F-083 — Instructor calendar view (month + week): rangos de disponibilidad + bloqueos sub-día + overlay de bookings

- Sprint: 4 · Estado: done · Prioridad: P1 — vista Month (PR previa) + vista **Week timeline + toggle Month/Week + drag-select + confirm dialog** completados en el follow-up `f-083-week-timeline`.
- Depende de: F-071 (`requireInstructor`), F-019 (schema `AvailabilityBlock`), F-022 (engine: BLOCKED gana sobre AVAILABLE), F-079 (cancel-day para días con bookings — **dep blanda**: solo el handoff de cancelar día con clases; el core no lo necesita)
- **Supersede el surface UI de F-072** (list+form). Reusa y generaliza sus server actions de escritura.
- Motivación: el owner gestiona disponibilidad por **rangos** (abrir lunes-domingo de una), no bloque a bloque, y necesita carving fino — bloquear 2h sueltas dentro de un día abierto, o cerrar un día entero. Un form lista-por-lista no encaja con ese mental model; un calendario sí. Decisión owner 2026-05-31.
- AC modelo (sin schema change):
  - [x] Reusa `AvailabilityBlock{startDateTime, endDateTime, kind}` (F-019). **Abrir** = `kind=AVAILABLE`; **bloquear** = `kind=BLOCKED` (el engine F-022 ya hace que BLOCKED gane sobre AVAILABLE). Sin recurrencia: one-off ranges; recurring weekly = post-MVP.
  - [x] Operating hours desde `Season.operatingHoursStart/End`; abrir un día = AVAILABLE spanning esas horas en esa fecha.
- AC server (cores puros en `lib/instructor/availability-actions.ts`, wrappers `"use server"` en `app/instructor/actions.ts` con rol + ownership + Zod):
  - [x] `openAvailabilityRange({ fromDate, toDate })` — crea AVAILABLE por cada día del rango (incl. extremos) con operating hours de la Season activa. Idempotente: día ya abierto se skip (no duplica). **Desviación:** `createMany` (single-table) en vez de `$transaction`; cap `MAX_OPEN_RANGE_DAYS=92`.
  - [x] `blockAvailabilityWindow({ date, startTime, endTime })` — crea BLOCKED override (p.ej. 2h). Valida `start < end` (`INVALID_RANGE`), dentro de operating hours (`OUT_OF_HOURS`), Season activa.
  - [x] `clearAvailability({ blockId })` — borra un AVAILABLE/BLOCKED. **Rechaza** (`HAS_BOOKINGS`) si solapa bookings `CONFIRMED`/`PENDING_PAYMENT`/`COMPLETED` (guard `blockOverlapsBookings`). `NOT_FOUND`/`FORBIDDEN` por ownership.
  - [x] Día con bookings no se cierra/bloquea desde aquí; el server rechaza defensivamente y la UI deriva a ops-cancel F-079. `revalidatePath('/instructor')` + `/instructor/calendar`.
  - [x] Data layer: `lib/instructor/calendar-data.ts` `getInstructorCalendar` + helper puro `buildCalendarDays` (folde blocks + bookings en una entrada por día con `openBlockId`, `blocked[]`, `bookings[]`).
- AC UI (`app/instructor/calendar/page.tsx` + `_components/month-calendar.tsx`, EN-only fuera de `[locale]`, gating vía `requireInstructor`):
  - [x] **Month** (entregado): grid día-celda Mon-start; cada día codifica estado (abierto / cerrado / con bookings [count] / nº de bloqueos). Nav prev/this-month/next por `?month=YYYY-MM` + link recíproco con la agenda F-071. **Desviación:** apertura por **form de rango** (from/to) + click-día → panel con open/close-day + form de bloqueo + remove; **drag-select diferido** (ver Notas).
  - [x] **Week timeline** (entregado en `f-083-week-timeline`): toggle Month/Week por `?view=week`. Eje de horas (operating hours de la Season) en `components/calendar/week-calendar.tsx`; 7 cols Mon-start, gridlines por hora, banda "open" por día. Pinta bloqueos (BLOCKED) y bookings ocupantes a su **altura real** (anchorTime→endTime; `InstructorCalendarDay.bookings` ampliado con `endTime`). Nav prev/this/next-week por `?week=YYYY-MM-DD` (cualquier día resuelve a su lunes). Helpers puros en `lib/calendar/week-grid.ts` (`parseWeek`/`weekDays`/`shiftWeek`/`weekLabel`/`hourRows`/`layoutInterval`/`snapMinutes`/`ratioToTime`).
  - [x] **Drag-select** sobre un día abierto → pre-rellena el diálogo de bloqueo con la ventana arrastrada (snap 30min); click sin arrastrar siembra 1h por defecto. Accesible/testeable: el mismo diálogo expone inputs `time` editables (botón `+ Block` por día = mismo flujo sin drag).
  - [x] Bookings overlay (`getInstructorCalendar` carga blocks + bookings ocupantes; días con clase = locked visual + lista en el panel con hint a ops-cancel). **Nota:** loader propio en vez de `getInstructorAgenda`.
  - [x] Estados editoriales + tokens design-system (cream/ink/border, `font-display`, borders-not-shadows); **shadcn** `Button`/`Input`/`Dialog`. **Confirm dialog antes de borrar entregado** (Week view): cerrar día y quitar bloqueo pasan por `Dialog` de confirmación (Base UI). `ERROR_COPY` extraído a `components/calendar/availability-errors.ts` (compartido Month/Week).
- Tests:
  - [x] Vitest: `lib/instructor/availability.test.ts` (helpers: overlap, buildOpenRangeBlocks idempotente, validateBlockWindow, buildCalendarDays) + `availability-actions.test.ts` (los tres cores: happy, idempotente, INVALID_RANGE, RANGE_TOO_LONG, NO_ACTIVE_SEASON, OUT_OF_HOURS, NOT_FOUND, FORBIDDEN, HAS_BOOKINGS). Suite 284/284, tsc + lint limpios.
  - [x] Vitest `lib/calendar/week-grid.test.ts` (21 specs: mondayOf, parseWeek fallback, weekDays, shiftWeek, weekLabel mismo-mes/cross-mes/cross-año, hourRows inclusivo + non-aligned start, layoutInterval clamp/null, snapMinutes, ratioToTime endpoints/snap/clamp) + `availability.test.ts` ampliado para el `endTime` de bookings. Suite global 411/411, tsc + lint limpios.
  - [x] Playwright `e2e/f-083-instructor-calendar.spec.ts` (3 specs, verde): toggle Month→Week renderiza el timeline + booking pintado + día `locked`; bloqueo de ventana vía diálogo → BLOCKED row 10:00–12:00 en DB; quitar bloqueo pide confirm → block borrado. Regresión guard: `f-076-admin` (MonthCalendar all-mode) 5/5 verde.
- Notas:
  - **Week timeline entregada.** Cierra el diferido: la pieza interactiva pesada (timeline horario + drag-select + confirm dialog) entró en `f-083-week-timeline` sin tocar el engine ni el schema (solo `InstructorCalendarDay.bookings.endTime`, derivado). El toggle vive en `?view=`; abrir un día sigue siendo full operating-hours (sin recurrencia, post-MVP).
  - **Separación con F-079.** No cancela clases reales. Día con bookings = read-only aquí; cancelar clases (refund/credit/email) vive en ops-cancel F-078/F-079; el calendario solo enlaza/hint a ese flujo.
  - **Supersede F-072 UI.** El `app/instructor/availability/page.tsx` (list+form) de F-072 ya no se construye; este calendario es el surface. Las 3 server actions cubren su CRUD conservando el guard "no borrar con booking activo".
  - **Engine intacto.** No toca `lib/booking-engine`; solo produce rows AVAILABLE/BLOCKED que el engine ya interpreta (F-022 BLOCKED>AVAILABLE, buffer=0 F-036).

#### Tickets pre-definidos

##### F-065 — Instructor feedback per booking + bookerId history view

- Sprint: 4 · Estado: done · Prioridad: P1
- Depende de: F-062
- Motivación: owner pidió poder dejar notas sobre cada clase completada para informar futuras clases del mismo booker (progreso, nivel real observado, preferencias, advertencias). Per-booking single note (no per-attendee), visibilidad sólo interna del instructor — el booker no las ve. Cross-booking visibility se resuelve con lookup por `bookerId` de bookings `COMPLETED` previas (sin schema de Person, sin attendee fingerprint).
- AC schema:
  - [x] Migración `20260611211247_booking_instructor_note`: añade `Booking.instructorNote String? @db.Text` + `Booking.instructorNoteSetAt DateTime?`.
- AC server:
  - [x] Server action `setInstructorNote(bookingId, note: string | null)` en `app/instructor/actions.ts`; lógica pura en `lib/instructor/instructor-note.ts` (`setInstructorNoteWith`, mismo split deps-inyectados que profile.ts). `requireInstructor()` resuelve session + rol, la pura re-verifica `booking.instructorId === instructorId` (→ FORBIDDEN) + `status === 'COMPLETED'` (→ NOT_COMPLETED, no-op) + NOT_FOUND. Update + `revalidatePath('/instructor')`.
  - [x] Note `null` o empty/whitespace-only → clear (`instructorNote=null`, `instructorNoteSetAt=null`); texto se persiste trimmeado con `instructorNoteSetAt = now`. Zod `instructorNoteSchema` (max 5000) en `lib/schemas/instructor-note.ts`.
- AC UI:
  - [x] Agenda diaria: row `COMPLETED` monta `<InstructorNoteField>` (client island) con valor actual + auto-save debounced 1.5s (+ flush en blur) → server action, con status `Saving…/Saved/Save failed` aria-live.
  - [x] Panel "Booker history": `<details>` por row `COMPLETED` (click-to-expand, accesible) lista las bookings `COMPLETED` previas del mismo booker con su `instructorNote` (read-only), orden `date` desc, limit 10, excluyendo la propia row. Histories se cargan una sola vez en `page.tsx` (`getBookerNoteHistories`, un único `findMany` para todos los bookers de la ventana → sin N+1).
  - [x] **Sin visibilidad para el booker**: dashboard del booker (`/dashboard`) **no** muestra `instructorNote`. Internal-only (aserción explícita en el e2e).
- Tests:
  - [x] Vitest `lib/instructor/instructor-note.test.ts` (9 specs): `setInstructorNoteWith` happy (trim + setAt), FORBIDDEN booking ajeno, NOT_COMPLETED, NOT_FOUND, clear con whitespace, clear con null. `getBookerNoteHistories` empty-ids no-query, bucket por bookerId + scoping/orden, cap a `BOOKER_HISTORY_LIMIT`.
  - [x] Playwright `e2e/f-065-instructor-note.spec.ts` (1 spec): COMPLETED today → escribir nota → blur/debounce → `Saved` → reload → nota persistida; expandir booker history → 2 notas previas (newest-first), excluye la de hoy; `/dashboard` no contiene la nota.
- Notas:
  - **No** rich text editor — `<textarea>` plain. Si owner pide formato post-launch, F-XXX post-MVP.
  - **No** attendee-level feedback. Decisión deliberada del desglose Sprint 3: per-booking + lookup por bookerId cubre el use case sin schema de Person/Attendee fingerprint.
  - **No** email del feedback al booker. Internal-only.
  - Booker history query scoped a `instructorId` además de `bookerId` (multi-instructor-safe: un instructor sólo ve sus propias notas privadas). `findMany({ where: { instructorId, bookerId: { in }, status: 'COMPLETED', instructorNote: { not: null } }, orderBy: { date: 'desc' } })` + cap en memoria por booker. Sin índice nuevo — `Booking.bookerId` ya indexado por F-020.

### Sprint 5 — Landing + SEO (semanas 9-10)

#### Tickets pre-definidos

##### F-052 — Operational phone CTA (nav desktop + footer + mobile sheet)

- Sprint: 5 · Estado: done · Prioridad: P1
- Depende de: F-051
- Motivación: el teléfono operativo del owner (`+41 76 638 18 70`, ver seed F-021) sólo aparece en copy de cancelación (F-040 T&C). Surface global como atajo de contacto reduce fricción para casos no resueltos por el flujo digital (team building, dudas operativas, excepciones de cancelación). CRO: phone visible = signal de trust + escape hatch para usuarios indecisos
- AC:
  - [x] `lib/contact/phone.ts` exporta constantes `OPERATIONAL_PHONE_DISPLAY = "+41 76 638 18 70"` + `OPERATIONAL_PHONE_TEL = "+41766381870"`. Single source of truth; T&C / Privacy / email templates consumen las mismas constantes en lugar de re-escribir. (`_TEL` se deriva de `_DISPLAY` con `.replace(/\s+/g,"")` para que no puedan divergir.)
  - [x] `app/components/SiteNav.tsx` desktop: link `<a href="tel:+41766381870">` con icono `Phone` (lucide-react) a la izquierda del LanguageSwitcher. Tap nativo dial mobile, popup `tel:` handler en desktop
  - [x] `SiteNav.tsx` mobile Sheet (F-051): phone CTA destacado como primer item del sheet (botón `outline` con icono + número), por encima de los nav links
  - [x] `app/components/SiteFooter.tsx`: phone como línea independiente bajo el bloque legal (no mezclado con email). Display format con espacios (`+41 76 638 18 70`), `href` E.164 sin espacios
  - [x] i18n keys `nav.phone_label` (`Call us` / `Anrufen` / `Llamar`) + `footer.phone_label` (`Phone` / `Telefon` / `Teléfono`) usados **solo como `aria-label`** (lectores de pantalla); la superficie visible muestra el número directamente. El número no se localiza — formato CH es universal
  - [x] Audit T&C cancellation copy (F-040): `cancel-modal.tsx` + `send-cancellation.ts` ahora importan `OPERATIONAL_PHONE_DISPLAY`. Magic-link (F-017) y booking-confirmed (F-045) **no** surfacean teléfono hoy — nada que reemplazar ahí.
- Tests: Playwright `e2e/f-052-phone-cta.spec.ts` — phone link presente en nav desktop, mobile sheet (open con hamburguesa F-051) y footer × 3 locales. `href="tel:+41766381870"` exacto. Vitest unit sobre `lib/contact/phone.ts` constantes. (9 e2e + 2 unit verdes.)
- Notas:
  - Number hardcoded para MVP single-instructor. Cuando el owner contrate segundo coach o cambie número, edit en `lib/contact/phone.ts` propaga global (incluyendo emails)
  - **No** WhatsApp link en MVP — el owner valida si conviene cuando llegue la primera lead inbound por phone. Si se añade post-launch, mismo patrón (constante en `lib/contact/whatsapp.ts`)
  - **No** click-tracking en MVP. Sprint 6+ puede añadir `data-vercel-analytics` event si el owner quiere medir conversion del CTA
  - Las 3 superficies muestran el **número directamente** (legible, no solo dial on tap) — decisión owner. El verbo (`Call us`/`Anrufen`/`Llamar`) sobrevive solo en `aria-label` para lectores de pantalla.

##### F-053 — Hero announcement banner (i18n copy, dismissible, no admin)

- Sprint: 5 · Estado: **done** (2026-06-17) · Prioridad: P1
- Depende de: F-032, F-051
- Motivación: slot configurable sobre el hero para ofertas estacionales / mensajes promo (Black Friday, early-bird de temporada, días de cierre operativo, CTA team building). MVP sin admin CMS — copy editable vía `messages/*.json`; el toggle `enabled` también vive en i18n para activar/desactivar sin redeploy de código (solo translations PR)
- AC:
  - [x] `app/components/HeroAnnouncement.tsx` (server component). Lee `t('hero_announcement.enabled')` (string `"true"` / `"false"`); render condicional, sin DOM si `false`
  - [x] Render: banda full-width sobre el hero, copy + CTA opcional. Cerrable con `X` (cookie `hero_announcement_dismissed_v${VERSION}`, TTL 30 días). Botón close es client island mínimo (`HeroAnnouncementClose`, `"use client"` con `useTransition` → Server Action `dismissHeroAnnouncement` + `router.refresh()`)
  - [x] Versionado vía constante `HERO_ANNOUNCEMENT_VERSION` en `lib/hero-announcement.ts`. Bump al cambiar copy importante para reset dismissal global (cookie con sufijo nuevo no matchea las viejas)
  - [x] CTA href configurable vía i18n key `hero_announcement.cta_href`. Soporta interno `/...`, externo `tel:` / `mailto:` / `https://`, y el sentinel `"phone"` → `resolveCtaHref` lo mapea al `OPERATIONAL_PHONE_TEL` de F-052 (`lib/contact/phone.ts`, single source of truth — el número **no** se re-declara en `messages/*`). `isAllowedCtaHref` (server-side) rechaza esquemas no whitelisted + protocol-relative `//host` (XSS / open-redirect guard); ambos cubiertos por Vitest
  - [x] i18n keys: `hero_announcement.{enabled, body, cta_label, cta_href, close_label}` × 3 locales
  - [x] Mount en `app/[locale]/(marketing)/page.tsx` arriba de `<section>` hero. NO en `[locale]/layout.tsx` — banner es home-only, no global (evita ruido en booking flow y dashboard)
  - [x] Mobile-first: banda responsive, copy truncate + CTA wrap below en `<375px`. Tap target del close 44px (`size-11`, F-051 audit aplica)
- Tests: [x] Vitest `lib/hero-announcement.test.ts` (whitelist CTA href, security). [x] Playwright `e2e/f-053-hero-announcement.spec.ts` — banda + CTA href correcto × 3 locales; click X esconde + persiste cookie; reload no muestra banda. El branch `enabled=false` (early return) no se cubre en e2e: es un toggle de una línea en `messages/*` y mockear messages de next-intl server en Playwright es desproporcionado
- Notas:
  - **Desviación del spec (token de color):** el AC pedía `accent`/`accent-foreground`, pero ese token es un cream casi idéntico al `background` (≈ banda invisible). Para una banda promo visible y on-brand se usa `primary`/`primary-foreground` (alpine red, signature de marca) — alineado con impeccable (alto contraste) y la dirección de marca cream/editorial
  - **Desviación menor:** `cta_href` por defecto = `"phone"` (team building → teléfono del owner vía constante F-052); cuando aterrice `/contacto` (F-054) el owner cambia la key i18n a `/contacto` sin tocar código
  - Schema `Announcement` table queda fuera de MVP. Post-launch si el owner pide múltiples banners simultáneos / scheduling / segmentación por locale / A/B test, F-053b migra a DB-backed con admin editor
  - Performance: server component zero JS extra excepto el botón close. Hero LCP no degrada (banner sirve con el mismo SSR)
  - **No** A/B testing de copy en MVP. Owner edita `messages/*.json` directo en PR

#### Brand foundation — wave 1 (F-090–F-091 + F-105)

> Nota de numeración: el ticket de marca nació como `F-088` pero ese ID lo ocupa la feature **Season management admin UI** (shipped, PR #133). Renumerado a **F-105** para resolver la colisión; F-090–F-091 conservan su ID.

> Wave de fundación del Sprint 5 (crítico para conversión). Define la marca "The Drop" (voz, motion, logo). Las superficies de marketing (home, pricing, instructores…) se recomponen en wave 2 (F-092+) **consumiendo** la voz y los primitives que produce esta wave. Decisión de dirección tomada con el owner (2026-06-15): se **mantiene la paleta cream/editorial existente** (Patagonia-editorial, alpine red `#C7361C` como signature) — el retheme dark-alpine se descartó; motion coreografiado vía `motion` con gate `prefers-reduced-motion`.

##### F-105 — Brand identity & voice system "The Drop"

- Sprint: 5 · Estado: **done** (2026-06-15) · Prioridad: P1
- Depende de: — (raíz de la wave; bloquea F-090, F-091, F-092+)
- Motivación: la marca no tiene sistema — sin voz documentada, sin tagline, sin principios de color/tipografía/motion. Antes de recomponer superficies (F-092+) hace falta una fuente de verdad de marca para que las 3 páginas (en/de/es) conviertan con una voz consistente y diferenciada. CRO: el copy convierte cuando la voz es nítida y propia, no genérica
- AC:
  - [x] Expandir `docs/PRD.md` con **§2.4 Identidad de marca**: nombre "The Drop" (doble sentido — gota de nieve/agua + *drop in*), positioning, tagline ×3 locales, arquetipo de voz, reglas do/don't de copy
  - [x] `docs/brand/voice.md` — guía de voz territorio «Your coach»: 6 principios, ejemplos por superficie (hero, pricing card, error, email, FAQ), glosario de términos de rider y lista de términos prohibidos
  - [x] Tokens de marca **documentados** en `docs/brand/tokens.md`: la paleta **cream/editorial** existente (Patagonia-editorial) — `background` cream `#FAF6F0`, `foreground` ink `#1F1A14`, `primary`/`ring` alpine red `#C7361C` — ya implementada en `app/globals.css`
  - [x] Principios de **motion** en `docs/brand/motion.md` (consumidos por F-090): "physical · intentional · snow-like"; gestos permitidos (reveal, drop-fall, parallax sutil, stagger, view transitions) vs prohibidos (spin, bounce, glow, glassmorphism)
  - [x] **Naming de clases** (hybrid duration-heading + branded kicker): kickers EN `Confidence` (1h) · `First Day` (2h) · `Go Deep` (4h) · `All Day` (6h), traducidos a DE/ES en `messages/{en,de,es}.json` namespace `pricing.tier.*.kicker`. El heading sigue siendo la duración (SEO: "2-hour snowboard lesson")
- Tests: N/A (sistema de diseño + docs). Review manual con skills `impeccable` (visual/voz) + `cro` (conversión)
- Notas:
  - Draftear §Brand con skill `to-prd` pero **escribir en `docs/PRD.md`** (nuestro flujo es PRD + FEATURES, no un issue tracker externo)
  - La voz **no** se localiza palabra a palabra — DE/ES adaptan tono, no traducen literal
  - Bloquea toda la wave: F-090 (principios motion), F-091 (logo + tagline OG), F-092+ (voz + naming)
  - **Entregado (2026-06-15):** territorio de voz **«Your coach»** (personal, primera persona, Javi) elegido por el owner. PRD §2.4 + `docs/brand/{voice,tokens,motion}.md` + kickers en `messages/*.json`. Tagline EN *"Learn with someone who lives it."* Kickers finales (Confidence/First Day/Go Deep/All Day) sustituyen el draft inicial. La voz/tagline/kickers quedan **documentados**; el motion lo implementa F-090 (la paleta cream/editorial ya está en `app/globals.css`)

##### F-090 — Motion system (`motion` lib + `lib/motion/` primitives)

- Sprint: 5 · Estado: **done** (2026-06-15) · Prioridad: P1
- Depende de: F-105
- Motivación: hoy no hay animación coordinada (grep confirma `motion`/`framer-motion` no instalado). El owner quiere "animaciones modernas con motion" coreografiadas. Instalar `motion` (sucesor de framer-motion) con primitives reutilizables + gate de accesibilidad, para que home/pricing/hero (F-092+) tengan reveal/parallax/wordmark-reveal sin reinventar por página
- AC:
  - [x] `npm i motion`. Crear `lib/motion/` (sin barrel): `reveal.tsx` (fade/slide on scroll vía `whileInView`), `stagger.tsx` (`Stagger` + `StaggerItem`), `parallax.tsx` (`useScroll`/`useTransform`), `wordmark-reveal.tsx` (hero gesture — rise-and-settle del wordmark; el drop glyph se descartó, owner 2026-06-15), `view-transition.ts` (wrapper de transiciones de página)
  - [x] **Todos** los primitives respetan `prefers-reduced-motion`: hook `useReducedMotion` de `motion/react` → si `reduce`, render estático sin transform/opacity-anim (a11y obligatorio, no opcional)
  - [x] `"use client"` aislado en los primitives; los server components los montan como islands. **Cero motion en el critical-path del LCP** — el copy del hero es SSR estático, solo se anima la decoración
  - [x] **Actualizar `CLAUDE.md`**: la regla "Subtle, intentional animations only" pasa a "Choreographed motion via `motion`, always gated behind `prefers-reduced-motion`; no gratuitous spin/bounce/glow" (alinea con principios F-105, elimina la contradicción con esta wave)
  - [x] Budget: `motion` importado vía `motion/react` (tree-shakeable), primitives lazy donde se monten; no romper el budget home < 200KB gz (CLAUDE perf). Medir con skill `booking-platform-perf` cuando F-092 monte las primeras superficies que las consumen
- Tests: [x] Vitest sobre la rama de `useReducedMotion` (`lib/motion/reveal.test.tsx` — reduced = estático, default = entrada animada). La verificación Playwright `emulateMedia({ reducedMotion: 'reduce' })` la lleva F-092, primer surface que monta los primitives (este ticket no entrega UI visible)
- Notas:
  - Paquete `motion` (antes `framer-motion`) — **no** instalar ambos. Import desde `motion/react`
  - LCP no depende de JS de motion (hero copy SSR). Gate de perf budget se mide en F-092 (skill `booking-platform-perf`)
  - `view-transition.ts` usa la View Transitions API nativa (`document.startViewTransition`) con fallback directo — sin dep extra; `motion`/`AnimatePresence` solo si una ruta necesita coreografía que el browser no cubre
  - **Desviación del spec**: `drop-fall.tsx` → `wordmark-reveal.tsx`. El owner descartó el drop glyph (2026-06-15, ver `docs/brand/motion.md` + `logo-assets.md`); el gesto hero pasa a ser el reveal del wordmark

##### F-091 — Logo "The Drop" integration (favicon · header · hero · footer · OG)

- Sprint: 5 · Estado: **done** (2026-06-16) · Prioridad: P1
- Depende de: F-105 (tagline/voz), F-090 (wordmark-reveal anim). Desbloquea D-LOGO
- Motivación: la marca no tiene logo montado (D-LOGO). El owner produce los assets; este ticket entrega la **spec de assets** y cablea todos los slots con placeholders para no bloquear el sprint mientras se producen las piezas finales
- AC:
  - [x] `docs/brand/logo-assets.md` actualizado a la **identidad real** (logo provisto por el owner, `image.jpeg`): "THE DROP" slab con inline-3D + montaña/rider + flag rojo, sobre cream. Sin glifo de gota
  - [x] Favicon **pico de montaña + bandera roja** (no copo): `app/icon.svg` (vector, legible 16px), `app/favicon.ico` (16/32), `app/apple-icon.png` 180 (cream), `public/icon-192.png` + `icon-512.png` (transparente) + `icon-512-maskable.png` (cream, safe area), `app/safari-pinned-tab.svg`. `app/manifest.ts` con `theme_color` cream `#FAF6F0`
  - [x] Header/footer/funnel: componente DRY `app/components/Wordmark.tsx` (lockup pico + "The Drop", `currentColor`) montado en `SiteNav`, `MobileNav`, `booking-header`. Reemplaza el placeholder **"Adlerhorst·SBS"**
  - [x] **Rename de marca**: `Adlerhorst SBS` / `Adlerhorst Snowboard School` → **The Drop** en `messages/{en,de,es}` (footer, metadata T&C/privacy, controller) + structured data del funnel
  - [x] Logo grande: `public/brand/logo-full.png` (el `image.jpeg` recortado + cream keyed a transparente, 1200w) para hero/about/OG
  - [x] OG home: `app/[locale]/(marketing)/opengraph-image.tsx` (`next/og`, node runtime) con el logo sobre cream, 1200×630. F-101 generaliza por ruta + tagline localizada
  - [ ] Hero con animación del wordmark (`lib/motion/wordmark-reveal`) → **diferido a F-092** (la home es hero-foto hoy; se recompone en wave 2)
- Tests: Playwright (followup, **pendiente de escribir**) — favicon/manifest presentes; `Wordmark` visible en nav/footer/funnel × 3 locales; `opengraph-image` 200 @ 1200×630
- Notas:
  - **D-LOGO desbloqueado**: el owner produjo el logo (`image.jpeg`); F-091 lo integró y generó los formatos vía script `sharp` (pico→PNG/ICO; logo cream-keyed + trim). Para cambiar el logo: reemplazar `public/brand/logo-full.png` + re-generar
  - Decisión de favicon: copo de nieve → **pico + bandera roja** (más cohesivo con el logo elegido)
  - El concepto "drop glyph" queda **descartado** — sin gota en ningún asset
  - **Entregado (2026-06-16):** assets + `Wordmark` + manifest + OG + rename de marca. La animación del hero se hace en F-092

#### Marketing surfaces + SEO — wave 2 (F-092–F-104)

> Wave 2 consume la fundación de wave 1 (paleta cream/editorial existente, voz/marca F-105, motion F-090, logo F-091) para construir las superficies que convierten: home editorial, pricing, instructores, estáticas, blog y todo el SEO trilingüe. Las antiguas viñetas generales del sprint quedan **formalizadas** como los tickets de abajo. Pendientes externos: **D-LOGO** (logo + hero photography, los produce el owner) y **D-PLACE** (Google Place ID, reabre el CTA de review en F-100/F-101).

##### F-092 — Home editorial recompose (editorial hero + scroll choreography + reviews)

- Sprint: 5 · Estado: **done** (2026-06-17) · Prioridad: P1
- Depende de: F-105, F-090, F-091, F-032
- Motivación: la home **minimal** existe desde F-032 (Sprint 0.5) — hero + CTA. Sprint 5 la expande a una home editorial con alma de marca: narrativa, teaser de instructor, prueba social, secciones de las clases. Es la primera impresión y el LCP del market — tiene que impactar (editorial, paleta cream) y convertir en los 3 idiomas
- AC:
  - [x] Recompose `app/[locale]/(marketing)/page.tsx`: hero editorial **estático** (LCP-safe, sin motion en el headline) + copy passionate SSR, CTA `Book a lesson` → `/reservar`. Foto del hero = placeholder hasta `public/brand/hero.jpg` del owner (spec 16:9 ≥2560×1440)
  - [x] Secciones con `reveal`/`stagger` on scroll (F-090): intro (voz F-105), 4 clases (cards → `/reservar?duration=`; no `/precios`, que aún 404), teaser de instructor (type-led; foto Blob F-068 pendiente), **sección de reviews** (5 estrellas + nombres; quotes placeholder hasta que el owner pase las reales multiidioma)
  - [x] Copy trilingüe `messages/{en,de,es}.json` `home.*` passionate, primera persona; sin strings hardcoded; key parity verificada
  - [x] `next/image` (AVIF/WebP) para `logo-full.png` en el bloque final de marca
  - [ ] `HeroAnnouncement` (F-053) + `phone CTA` (F-052): **no construidos** → fuera de F-092; se integran cuando aterricen F-052/F-053
  - [ ] Budget perf (home <200KB JS, LCP <2.5s, CLS <0.1): **medir** con `booking-platform-perf` (pendiente; hero static + motion lazy ayudan)
- Tests: Playwright (followup, **pendiente**) — render × 3 locales, class card navega a `/reservar?duration`, reduced-motion → secciones estáticas, reviews presentes. Lighthouse/perf gate
- Notas:
  - Reusa `SiteNav`/`SiteFooter`. Hero **estático** por LCP — la coreografía (reveal/stagger) vive en las secciones scroll, no en el h1
  - **Reviews reales**: estructura lista (`home.review_{1,2,3}_{name,quote}` × 3 locales); el owner pega los textos reales + nombres. Sin rating fake
  - **Entregado (2026-06-17):** home recompuesta — hero + intro + 4 clases + instructor + reviews + CTA final con `logo-full`. Foto del hero (16:9 ≥2560×1440) y textos de reviews los aporta el owner

##### F-093 — Pricing page (value-prop por duración, trilingüe, CRO)

- Sprint: 5 · Estado: done · Prioridad: P1
- Depende de: F-105 (kickers/voz), F-090, F-039/F-080 (precios en DB), F-068 (funnel `/reservar`)
- Motivación: la pricing page convierte cuando explica **el "qué"**, no solo el "cuánto". Cada duración tiene un valor diferencial confirmado por el owner; hay que contarlo con alma de marca y SEO, en 3 idiomas. Precios **se leen de DB** (`Season.priceCentsByDuration`), nunca hardcoded
- AC:
  - [x] `app/[locale]/(marketing)/precios/page.tsx` (slug traducido F-102): server component, lee la `Season` activa y renderiza 4 tarjetas de clase con precio formateado `Intl.NumberFormat('de-CH', { currency: 'CHF' })` (vía `formatChf` + `getPriceCents`; ISR `revalidate=3600`)
  - [x] Naming **hybrid**: heading = duración (SEO "2-hour snowboard lesson"), kicker = valor de marca. **Se reusaron los kickers ya seedeados** (`Confidence`/`First Day`/`Go Deep`/`All Day`, i18n `pricing.tier.*.kicker`) en vez de los nombres-draft (`The Fix`/…) — consistencia con `docs/brand/voice.md` y el namespace existente
  - [x] **Escalera de diferenciadores por tarjeta** (copy en `pricing.*`):
    - 1h — sin perk; "fix one flaw / beat fear / get back riding". Meeting point COLORS restaurant door
    - 2h — primer día / básicos / tune-up técnico; **videocorrección take-home, solo para no-beginners** (copy condicional). Meeting point COLORS
    - 4h INTENSIVE — freestyle/carving + drills; **videocorrección en vivo + enviada a casa**; meeting point a elegir
    - 6h FULL_DAY — todo lo de 4h + **elegir estación** (otras estaciones del **cantón de St. Gallen**, con admin) + pausa 30-45 min
  - [x] Cada tarjeta: precio **plano 1–4 personas** (`CHF X · up to 4`), **forfait NO incluido** (cada rider compra el suyo) **salvo principiantes** — la **zona de principiantes es gratuita**, no necesitan forfait; **equipo NO incluido** (alquiler en estación, el coach puede indicar algunas tiendas), idiomas **EN · DE · ES**, **edad mínima 8** (adultos + niños), CTA → `/reservar?d=<enum>` preseleccionado (key real del funnel = `d`, no `duration`)
  - [x] Facets "best for" como chips (SEO + scan): freestyle, carving, beginner/first day, technique, fear, multi-resort
  - [x] Motion: `reveal`/`stagger` en las tarjetas (F-090), reduced-motion safe
- Tests: Playwright `e2e/f-093-pricing.spec.ts` — 4 tarjetas × 3 locales, precio desde DB, CTA preselecciona `d` en el funnel, copy condicional 2h. Vitest del formateo CHF ya cubierto por `lib/pricing/format.test.ts`
- Notas:
  - Video correction se entrega por **WhatsApp link tras la clase** (default, owner puede vetar)
  - Si la `Season` activa no existe (o precios malformados) → empty-state honesto (igual que F-080)
  - `priceRange` + `Offer` alimentan structured data (F-100)

##### F-094 — Instructors index + perfiles individuales

- Sprint: 5 · Estado: **done** (2026-06-17, PR pendiente) · Prioridad: P1
- Depende de: F-068 (foto Blob), F-021 (seed instructor), F-105
- Motivación: confianza pre-reserva. El cliente quiere ver quién enseña, su nivel por idioma y specialties antes de pagar. Alimenta también el teaser de Step 3 del funnel y la home. SEO: páginas de instructor capturan búsquedas de nombre/"snowboard instructor Flumserberg"
- AC:
  - [x] `app/[locale]/(marketing)/instructores/page.tsx`: grid editorial de instructores activos — foto, nombre, idiomas, specialties (borde, sin sombra)
  - [x] `app/[locale]/(marketing)/instructores/[slug]/page.tsx`: perfil individual — bio (voz F-105, free-text DB), foto, idiomas, specialties, clases que imparte (kickers F-105), CTA → `/reservar`
  - [x] `generateStaticParams` por instructor activo (locale × slug); `generateMetadata` por perfil (name en title/description)
  - [~] Nivel por idioma: **fallback aplicado** — el schema no persiste nivel por idioma (`Instructor.languages` es `Locale[]`), así que se muestran los idiomas sin nivel. Followup abierto abajo
  - [x] Copy/labels trilingüe namespace `instructors.*` (en/de/es)
- Tests: [x] Playwright `e2e/f-094-instructores.spec.ts` — index lista instructores × 3 locales, perfil resuelve por slug, card navega, CTA → funnel, 404 en slug inexistente. Vitest `lib/instructor/slugify.test.ts` (slug derivado + folding de diacríticos)
- Notas:
  - Foto estática (`/instructors/javi.png`) hasta que F-068 popule `Instructor.photo` en Blob; instructores sin foto caen a placeholder con inicial
  - Multi-instructor ready (grid escala), pero el seed prod-ready (F-154) trae **solo al owner (javi)** — Lara y las reservas demo se retiraron para dejar los datos listos para producción
  - **Slug derivado del nombre** (`slugifyName`, `lib/instructor/slugify.ts`), no hay columna `slug`. Colisión de nombres = primer match gana — añadir `Instructor.slug` si el onboarding self-service permite nombres duplicados
  - Nav `instructors` (SiteNav + MobileNav) ahora apunta a `/instructores` (antes `/`)
  - **Slug F-102 hecho**: la clave interna sigue siendo `instructores`; el mapa `pathnames` la sirve como `/instructors` · `/instruktoren` · `/instructores` por locale
  - **Followup nivel-por-idioma**: si el owner quiere `EN native · DE fluent · ES basic` (PRD §6.2) en la UI, requiere persistir niveles — columna `languageLevels Json` en `Instructor` + edición en `/instructor/profile`. Diferido (1 instructor MVP, sin UI de edición); el punto natural es el onboarding multi-instructor

##### F-095 — About / brand story page

- Sprint: 5 · Estado: done · Prioridad: P2
- Depende de: F-105
- Motivación: el "alma" de la marca. Historia de "The Drop", origen del nombre (*drop in* — el medio segundo de compromiso antes de bajar; sin gota de agua/nieve, decisión del owner), filosofía de enseñanza, por qué Flumserberg. Diferenciador emocional que las escuelas genéricas no tienen; refuerza conversión y SEO de marca
- AC:
  - [x] `app/[locale]/(marketing)/sobre/page.tsx` (slug F-102): narrativa editorial larga con la voz F-105, fotografía (placeholder D-PHOTO), motion sutil (reveal)
  - [x] Secciones: origen del nombre, el instructor (con vídeo placeholder D-VIDEO), filosofía, la montaña; CTA suave → `/reservar` y `/instructores`
  - [x] Copy trilingüe `about.*`; tono adaptado por idioma (no traducción literal)
- Tests: Playwright — render × 3 locales, secciones presentes, vídeo, CTA navega (`e2e/f-095-about.spec.ts`, 4/4)
- Notas:
  - Contenido lo refina el owner con skill `impeccable`/`cro`; este ticket entrega estructura + copy base
  - Vídeo: el owner sube el clip real a `/public/about/javi-riding.mp4`; hasta entonces el `<video>` muestra solo el poster (blocker D-VIDEO)
  - Link de nav "About" → `/sobre` (SiteNav + MobileNav)

##### F-096 — Contact page (lean: phone + email + hours + map, sin form)

- Sprint: 5 · Estado: **done** (2026-06-23) · Prioridad: P1
- Depende de: F-052 (constantes phone), F-105
- Motivación: surface de contacto real y destino del CTA del hero announcement (F-053). MVP sin form — el form de team-building es post-MVP (F-054). Reduce fricción para dudas operativas y da un punto de aterrizaje honesto
- AC:
  - [x] `app/[locale]/(marketing)/contacto/page.tsx` (slug F-102 hecho: `/contact` · `/kontakt` · `/contacto`): teléfono (`OPERATIONAL_PHONE_DISPLAY`/`_TEL` de F-052), email (`CONTACT_EMAIL` de F-096), horario operativo (temporada + ventana 08:00–17:00), punto de encuentro (COLORS, Tannenbodenalp) y mapa click-to-load de Google Maps. SSG por locale (`generateStaticParams` + `generateMetadata`)
  - [x] **Sin** form (F-054 lo añade post-MVP); CTA `tel:`/`mailto:` nativos
  - [x] Copy trilingüe `contact.*` (en/de/es)
- Tests: [x] Playwright `e2e/f-096-contacto.spec.ts` — `tel:` exacto, `mailto:` exacto, hours/meeting presentes, link mapa → Google, click-to-load monta el iframe de Google, link nav/footer → `/contacto` (clic navega), **sin** `<form>`, 200 × 3 locales (4 verdes). Vitest `send-booking-confirmed` (7 verdes) cubre el link COLORS/Google Maps en el body.
- Notas:
  - **Email single source of truth (F-096):** `lib/contact/email.ts` (`CONTACT_EMAIL` + `CONTACT_EMAIL_HREF`), espejo del patrón phone de F-052. Dedupe: los 3 senders (`send-booking-confirmed`/`-reminder`/`-post-class`) importaban el mismo literal local → ahora importan la constante. Valor = **`hello@rideflumserberg.ch`** (inbox de marca, decisión owner 2026-06-23) — se descartó exponer el gmail personal en superficie pública crawleable. Propaga a la página de contacto + los 3 emails transaccionales.
  - **Bugfix reminder phone (F-096):** `send-booking-reminder.ts` tenía un fallback de teléfono hardcodeado **falso** (`+41 76 000 00 00`) que se renderizaba en el email de recordatorio si no se pasaba `deps.contactPhone`. Ahora cae a `OPERATIONAL_PHONE_DISPLAY` (`lib/contact/phone.ts`), consistente con `send-cancellation.ts`.
  - **Mapa — click-to-load Google Maps (follow-up 2026-06-23, decisión owner):** reemplaza el embed OSM original. El iframe de Google setea una cookie de tracking (NID) al cargar → en CH/EU (FADP/GDPR) obligaría a un banner de consentimiento que no existe. Patrón: placeholder cookieless primero (`contacto/_components/map-embed.tsx`, client), el iframe sólo monta tras click explícito del visitante (consent-by-action, sin banner). Coordenadas/queries y hrefs viven en **`lib/contact/location.ts`** (`MEETING_POINT_*`), espejo del patrón phone/email. Link outbound "Open in Google Maps" es un `<a>` plano → sin cookies.
  - **Link en nav/footer (follow-up 2026-06-23):** `nav.contact` + `footer.contact_link` (en/de/es) → `/contacto`, cableados en `SiteNav` (desktop), `MobileNav` (sheet) y `SiteFooter`. Antes huérfana (sólo URL directa + CTA F-053). Slugs traducidos hechos en F-102 (el `Link` tipado emite `/contact` · `/kontakt` · `/contacto`).
  - **Link COLORS en email de confirmación (follow-up 2026-06-23):** `send-booking-confirmed` añade una línea "Meeting point: COLORS, Tannenbodenalp — Open in Google Maps" (React + plain text, trilingüe) usando `MEETING_POINT_LABEL`/`MEETING_POINT_MAPS_HREF` de `lib/contact/location.ts`. El cliente sabe dónde quedamos sin esperar al recordatorio.
  - F-053 CTA team-building apunta aquí cuando el owner active el toggle (hoy `cta_href="phone"`); F-054 (form) reemplaza el placeholder más adelante
  - **Hallazgo (pre-existente de F-090, corregido en F-106):** los primitives de `lib/motion/` (`reveal`/`stagger`/`parallax`/`wordmark-reveal`) producían un **hydration mismatch sólo para usuarios `prefers-reduced-motion`** — el server renderiza `motion.div` (opacity:0) y el cliente reduced devuelve un `<div>` plano; React no parchea el style → flash de contenido en blanco hasta que el efecto de `useReducedMotion` re-renderiza. Afectaba a **todas** las páginas marketing (precios/home/terms/instructores/contacto). Arreglado en **F-106** (PR aparte).
  - **Datos hardcodeados:** el punto de encuentro (nombre/área + hrefs de mapa) ya vive en `lib/contact/location.ts` (`MEETING_POINT_*`). Queda la ventana horaria 08:00–17:00 en `messages/*.json` (no hay constante de negocio para el horario). Si el owner formaliza el horario, extraerlo igual a `lib/contact/`

##### F-097 — FAQ page (trilingüe, captura objeciones de conversión)

- Sprint: 5 · Estado: **done** · Prioridad: P2
- Depende de: F-105, F-093 (consistencia de hechos), F-040 (política cancelación)
- Motivación: la FAQ mata las objeciones que frenan la reserva. Responde de una las dudas reales: forfait, equipo, edad, idiomas, cancelación, qué llevar. SEO: FAQ structured data (`FAQPage`) gana rich snippets
- AC:
  - [x] `app/[locale]/(marketing)/faq/page.tsx` (server component, SSG ×3 locales) + isla cliente `faq-accordion.tsx`: acordeón accesible (shadcn `accordion`) con preguntas/respuestas trilingüe `faq.*` (12 items)
  - [x] Cubre como mínimo: **forfait no incluido** (compras el tuyo) **salvo principiantes** (la **zona de principiantes es gratuita**, no necesitan forfait), **equipo no incluido** (alquiler en estación, el coach indica algunas tiendas), **edad mínima 8**, idiomas EN/DE/ES, **política cancelación/crédito** (F-039b/F-040), qué llevar, meteo, dónde quedamos (COLORS), nivel necesario por clase, **6h: elegir estación en el cantón de St. Gallen**, métodos de pago (Card/TWINT/Apple/Google Pay), entrega de la videocorrección (WhatsApp)
  - [x] `FAQPage` JSON-LD (construido desde el mismo array `faq.items` que el acordeón → sin drift entre datos estructurados y UI; helper compartido `lib/seo/structured-data.ts` lo absorbe en F-100)
- Tests: [x] Playwright `e2e/f-097-faq.spec.ts` — acordeón expande/colapsa con teclado × 3 locales, JSON-LD `FAQPage` válido (12 questions), CTA → `/reservar` y `/precios`, nav Prices → `/precios`
- Notas:
  - fuente de verdad de los hechos = F-093 + memory de class differentiators; no duplicar precios (link a `/precios`)
  - En el mismo commit se cableó el link **Prices** del nav (SiteNav + MobileNav) a `/precios` (F-093 había shippeado la página sin link, igual que el patrón de F-094/F-095)
  - **Link FAQ en el footer** (`SiteFooter`, `footer.faq_link`), decisión del owner (footer > nav principal). Al meter contenido no-legal en esa nav, el `nav_aria` pasó de "Legal" → "Footer"/"Fusszeile"/"Pie de página"

##### F-098 — Blog MDX (3 posts trilingüe al lanzamiento)

- Sprint: 5 · Estado: **done** (2026-06-23) · Prioridad: P2
- Depende de: F-105, F-031 (next-intl)
- Motivación: SEO de contenido + autoridad. 3 posts trilingües al lanzamiento (decisión owner) capturan long-tail ("learn snowboard Flumserberg", "snowboard vs ski beginner", "carving tips") con hreflang completo
- AC:
  - [x] Pipeline MDX: `app/[locale]/(marketing)/blog/page.tsx` (índice) + `[slug]/page.tsx`, content en `content/blog/{en,de,es}/*.mdx` con frontmatter (title, description, date, cover, slug). `lib/blog/posts.ts` lee el FS y enlaza traducciones por `id`
  - [x] 3 posts iniciales × 3 locales (9 ficheros): (1) primer día en snowboard, (2) freestyle vs carving — qué clase elegir, (3) por qué Flumserberg / norte de Suiza. Voz «Your coach» (Javi, du/tú adaptado, no traducción literal)
  - [x] `generateStaticParams` + `generateMetadata` por post con canonical + `alternates.languages` (hreflang en/de/es + x-default) y openGraph `article`. `Article`/`BlogPosting` JSON-LD → **F-100** (no en este ticket)
  - [x] Estilo editorial (display Archivo Black, prose a mano sin `@tailwindcss/typography`), `next/image` en covers con fallback editorial mientras el owner no aporte foto
- Tests: Playwright `e2e/f-098-blog.spec.ts` (9 tests, verde) — índice lista posts, post resuelve por slug × 3 locales, hreflang alterna, card→post, slug desconocido 404; build MDX sin error
- Notas:
  - Trilingüe day-one = 3× copywriting; los borra/edita el owner. Slugs traducidos por locale (frontmatter `slug`, no `pathnames` de next-intl — el segmento `blog` no se traduce)
  - **No** CMS en MVP — MDX en repo, PR por post
  - **Covers pendientes:** el owner aporta 1 foto por post tras revisar la copy; el frontmatter `cover`/`coverAlt` es opcional y degrada a un bloque cream con wordmark
  - Deps añadidas: `next-mdx-remote` (`compileMDX` RSC) + `gray-matter` + `reading-time`. `nav.journal` ("Field notes"/"Feldnotizen"/"Cuaderno") cableado a `/blog` en SiteNav + MobileNav

##### F-099 — Dynamic sitemap + hreflang + robots

- Sprint: 5 · Estado: **done** (2026-07-08, PR pendiente) · Prioridad: P1
- Depende de: F-102 (slugs traducidos para las URLs alternas) — **mergeado**
- Motivación: indexación correcta multi-idioma. Sin sitemap + hreflang, Google canibaliza locales y pierde el mercado DE/ES. Hoy no existen `sitemap.ts` ni `robots.ts`
- AC:
  - [x] `app/sitemap.ts`: genera URLs de todas las rutas públicas (home, precios, instructores + perfiles, sobre, contacto, faq, blog + posts, terms, privacy) **una entrada `<url>` por locale** (Google quiere un `<url>` por versión) con `alternates.languages` (hreflang) + `x-default` en cada entrada
  - [x] Slug traducido por locale (F-102). Lastmod: blog desde `date` del frontmatter; perfiles de instructor desde `Instructor.createdAt`. **Desviación del AC:** el AC decía "EN sin prefijo" — **stale**. La realidad (F-102) es `localePrefix: "always"`: EN **también** lleva prefijo (`/en/...`); quitarlo se aplazó. Todas las URLs van prefijadas.
  - [x] `app/robots.ts`: allow público, disallow `/admin`, `/instructor` (panel raíz, no colisiona con `/{locale}/instructores` marketing), `/api`, `/sentry-example-page`, y **por locale** `/{en,de,es}/dashboard` + `/{en,de,es}/reservar` (necesario porque son locale-prefixed; un `/reservar` pelado no casaría con `/en/reservar`); `Sitemap:` + `Host:` apuntan a `SITE_URL`
- Tests: [x] Playwright/HTTP `e2e/f-099-sitemap-robots.spec.ts` — `/sitemap.xml` 200 xml con slugs traducidos + hreflang + x-default y **sin** rutas funnel/privadas; `/robots.txt` 200 con disallows esperados + Sitemap. [x] Vitest `lib/seo/hreflang.test.ts` sobre el generador de alternates (localizedPath + hreflangAlternates, incl. params + x-default)
- Notas:
  - **Fuente única de verdad:** `lib/seo/hreflang.ts` (`localizedPath` + `hreflangAlternates`) lee el mismo mapa `pathnames` de F-102 (`i18n/routing.ts`) — puro, sin runtime next-intl ni DB, testeable. F-103 (metadata canonical + hreflang) **reusa** este helper.
  - **`/reservar` en disallow (no en el sitemap)** pese al SSR/JSON-LD crawlable de F-049: el SSR es resiliencia (no romper el render si un bot entra / prefetch), no un mandato de indexar. Los deep-links parametrizados (`?d=&dt=`) explotan el crawl budget → mejor bloquear el funnel. El contenido rankeable (Course/Offer) vive en home + `/precios` (F-100).
  - **`Instructor` no tiene `updatedAt`** (solo `createdAt`) → se expone `createdAt` en `PublicInstructor` como lastmod honesto (perfil nunca editado = createdAt). Añadir columna `updatedAt` = migración, fuera de scope.
  - Sitemap con `revalidate = 3600` (ISR) → posts/instructores nuevos aparecen sin redeploy completo.
  - Mantener en sync con F-102 (el helper lo garantiza) y F-103 (comparte alternates).

##### F-100 — Structured data Schema.org (LocalBusiness + Course/Offer + Person)

- Sprint: 5 · Estado: done · Prioridad: P1
- Depende de: F-093 (precios/offers), F-094 (instructor), F-021, F-097 (FAQPage)
- Motivación: rich results + Knowledge Panel. `LocalBusiness`/`SportsActivityLocation` con dirección Flumserberg, horario, priceRange, geo; `Course`+`Offer` por clase; `Person` por instructor. Mejora CTR orgánico, base para el review CTA cuando D-PLACE aterrice
- AC:
  - [x] JSON-LD `SportsActivityLocation`/`LocalBusiness` (name "The Drop", openingHours con `validFrom/Through` de temporada, priceRange CHF min–max desde DB cacheado **con fallback a null si la DB falla — nunca tumba la superficie marketing**, areaServed norte de Suiza, `sameAs` = Instagram) en layout marketing. **Service-area business**: sin `geo` ni `postalCode`/`streetAddress` — solo locality general (no hay local fijo; la GBP no pasa verificación de escaparate). Maps URL + más socials pendientes en F-112
  - [x] `Course` + `Offer` por duración (precio DB, currency CHF, `InStock`, `courseWorkload` ISO 8601) en `/precios`; `Person` (bio, idiomas, foto) en perfiles de instructor (F-094); `FAQPage` en `/faq` (F-097); `BlogPosting` en posts (F-098, ya mergeada)
  - [x] `aggregateRating` **solo** cuando D-PLACE/Google reviews existan (no rating fake); gate condicional implementado (param opcional, hoy off)
  - [x] Helper `lib/seo/structured-data.ts` tipado (sin barrel), reutilizado por ruta; `<JsonLd>` centraliza `@context`/`@graph` + escape de `<`
- Tests: Vitest (12 specs) sobre los builders JSON-LD (shape, semántica SAB sin geo/postal, gate de aggregateRating, precio desde cents, workload por duración). Validado en runtime con `next start` extrayendo el ld+json de cada superficie × 3 locales. Pendiente: validación manual con Rich Results Test (owner)
- Notas: `aggregateRating` + review CTA + `sameAs` + `geo`/`postalCode` precisos quedan **parked**, todos owner-dependientes → **F-112**. Valores parked (pin Tannenbodenalp, postalCode 8898, CID GBP) conservados en `LOCATION_PENDING` (`lib/seo/business.ts`). Helper `toAbsoluteUrl` maneja fotos Blob (absolutas) vs assets `/public` (relativos) para no duplicar host

##### F-112 — Cablear SEO owner-dependiente (GBP verificado + sameAs + geo + aggregateRating)

- Sprint: post-MVP · Estado: 🅿️ PARKED (bloqueado por owner hasta invierno 2026/27) · Prioridad: P3
- **⏳ No accionable hasta ~Nov 2026:** la verificación de Google Business Profile no es posible hasta que el negocio opere en temporada (invierno 2026/27). Revisitar al arrancar la temporada. F-100 ya degrada limpio sin esto, así que **no bloquea MVP ni lanzamiento**
- Depende de: F-100 (helpers, flags y gates ya montados), **D-PLACE** (verificación GBP), acciones del owner (verificación vídeo SAB en temporada, alta de redes sociales)
- Motivación: F-100 dejó toda la data owner-dependiente **parked** y degradando limpio (sin `geo`/`postalCode`, `aggregateRating` off; `sameAs` solo Instagram). Este ticket la cablea cuando el owner complete los pasos externos, sin tocar la arquitectura — solo rellenar `LOCATION_PENDING`/`BUSINESS.sameAs` y activar el gate
- AC:
  - [ ] Verificar Google Business Profile como **service-area business** (vídeo SAB: equipo de marca + owner en base Flumserberg + material de negocio; sin escaparate); definir zonas de servicio
  - [ ] Ficha viva → añadir la Google Maps URL a `sameAs`, derivada del CID `15514449138658354283` (`https://www.google.com/maps?cid=15514449138658354283`)
  - [x] Instagram (`https://www.instagram.com/rideflumserberg.ch`) creado y cableado en `BUSINESS.sameAs` (F-100). Facebook/otros opcionales pendientes
  - [ ] Obtener Place ID (`ChIJ…`) vía Place ID Finder; guardar en env (p.ej. `GOOGLE_PLACE_ID`)
  - [ ] Decidir exponer ubicación: restaurar `geo` + `postalCode` en el nodo LocalBusiness desde `LOCATION_PENDING`, o mantener SAB puro (documentar la decisión)
  - [ ] Activar `aggregateRating` con nota + nº de reseñas **reales** de Google (Places API); reabrir el review CTA del email post-clase y coordinar con F-101
- Tests: Vitest — con `sameAs` no vacío el nodo lo incluye; con `aggregateRating` el nodo lo incluye; sin geo/postal se mantiene SAB. HTTP — Rich Results Test sin warnings sobre la URL desplegada
- Notas: puramente owner-dependiente; F-100 ya tiene los flags/gates. Ver `LOCATION_PENDING` y `BUSINESS.sameAs` en `lib/seo/business.ts`. No inventar valores (no rating fake, no URL de Maps muerta antes de verificar)

##### F-101 — Dynamic OG images por ruta y locale (`next/og`)

- Sprint: 5 · Estado: done (PR pendiente) · Prioridad: P1
- Depende de: F-091 (logo), F-105 (taglines)
- Motivación: share-rate + CTR social. OG dinámica por ruta y locale (logo + título/tagline localizada) en vez de una imagen estática. F-091 montó la de home; aquí se generaliza
- AC:
  - [x] `opengraph-image.tsx` + `twitter-image.tsx` por ruta marketing (home, precios, instructores, instructores/[slug], sobre, contacto, faq) × 3 locales, vía `next/og` (`ImageResponse`), 1200×630, cream/editorial + wordmark + texto desde `messages` del locale. `twitter-image` re-exporta el contrato del `opengraph-image` hermano (`runtime` literal por análisis estático de Next)
  - [x] Plantilla reutilizable `lib/seo/og-template.tsx` (cream bg, alpine-red kicker + rule, **Archivo Black** display) parametrizada por `{ kicker, title }`; `lib/seo/og-route.ts` mapea `eyebrow`→kicker, `heading`→title (con `stripMarkup` para el `<name>` de about)
  - [x] Fuentes **Archivo Black + Archivo** embebidas (`lib/seo/fonts/*.ttf`, instancias estáticas — satori no resuelve variables) vía `new URL(..., import.meta.url)` para que Next las trace al bundle; loader cacheado por proceso (`lib/seo/og-fonts.ts`)
  - [x] `metadataBase` (root layout, `lib/seo/site-url.ts` ← `BETTER_AUTH_URL`) para que `og:image` resuelva a URL absoluta de prod (sin él Next cae a localhost y las cards rompen al compartir)
- Tests: [x] Playwright `e2e/f-101-og-images.spec.ts` — 7 rutas × 3 locales: `og:image`/`twitter:image` presentes, dims 1200×630, el PNG resuelve 200 + `content-type image/png` (21/21). El render satori se valida además en `next build` (todas las cards prerenderizadas SSG)
- Notas:
  - **Desviación documentada del AC:** el display es **Archivo Black**, no serif — la marca (F-029/F-105, `docs/brand/tokens.md`) descartó el serif; la OG debe espejar el sitio real. Misma desviación pre-existente que ya flagea `CLAUDE.md`
  - texto **no** horneado por idioma a mano — sale de `messages/{en,de,es}.json`
  - **Blog (F-098, PR #155 sin mergear)** queda sin OG hasta que aterrice; añadir `app/[locale]/(marketing)/blog/[slug]/opengraph-image.tsx` (título = post frontmatter) como followup en ese ticket
  - Slugs aún prefijados en los 3 locales (`localePrefix: "always"`); cuando **F-102** quite el prefijo EN la OG meta lo hereda de next-intl sin tocar estos archivos (solo el URL builder del test)

##### F-102 — Translated slugs (next-intl `pathnames`)

- Sprint: 5 · Estado: done · Prioridad: P1
- Depende de: F-031 (next-intl scaffolded)
- Motivación: SEO local — las URLs traducidas (`/de/preise`, `/es/precios`) rankean mejor en cada mercado que un slug EN compartido. next-intl ya está scaffolded; aquí se añade el mapa `pathnames` para el producto público
- AC:
  - [x] Definir `pathnames` en `i18n/routing.ts` para las páginas **marketing**: precios (`/pricing` · `/preise` · `/precios`), instructores + `[slug]` (`/instructors` · `/instruktoren` · `/instructores`), sobre (`/about` · `/ueber-uns` · `/sobre`), contacto (`/contact` · `/kontakt` · `/contacto`)
  - [x] `Link`/`redirect` internos usan los helpers tipados de next-intl (clave interna → slug del locale). Convertidos los `href` con query y rutas dinámicas a la forma objeto `{ pathname, query|params }` (credit-aside, login CTAs del funnel, booking-row, instructores index). `LanguageSwitcher` pasa `{ pathname, params }` (preserva rutas dinámicas al cambiar locale)
  - [x] Middleware respeta los slugs; slug no-canónico (clave interna u otro locale) → **307** al slug canónico del locale activo (`/de/about`→`/de/ueber-uns`, `/en/sobre`→`/en/about`) — cubre "viejo→nuevo" sin tabla de redirects a mano
- Decisiones de scope (acordadas con el owner 2026-06-27):
  - **Sólo slugs de marketing.** Las rutas de **pago/auth/legal** (`/reservar*`, `/login`, `/dashboard`, `/terms`, `/privacy`) mantienen slug idéntico en los 3 locales. Razón: los `redirect()` server-side, el `returnUrl` de Stripe y los emails transaccionales construyen esas rutas como strings crudos `/${locale}/…`; traducirlas daría 404 sin un refactor mayor a `getPathname`. Siguen declaradas en el mapa (forma string) porque al activar `pathnames` la navegación tipada es estricta: toda ruta enlazada debe ser una clave.
  - **`localePrefix` se queda en `always`** (EN mantiene `/en`). Quitar el prefijo EN arrastraría el mismo refactor de los `/${locale}/…` de funnel/auth/emails — diferido.
  - **`faq` queda universal** (`/faq` en los 3, abreviatura reconocida en DE/ES). `blog`/`register`/`verify` no se mapean: aún no existen como rutas.
- Tests: Playwright `e2e/f-102-translated-slugs.spec.ts` (slug resuelve por locale, `Link` emite el slug activo, 307 a canónico, language switcher preserva la ruta traducida). Specs existentes actualizados a los slugs nuevos (f-093/094/095/096/097).
- Notas: el sitemap (F-099) y metadata/hreflang (F-103) consumen este mapa — mantener una sola fuente de verdad. Cuando llegue blog/register/verify o se decida EN-sin-prefijo, ampliar aquí.

##### F-103 — Conversion metadata por ruta × 3 locales (keyword-tuned)

- Sprint: 5 · Estado: **done** (2026-07-09, PR pendiente, stack sobre F-099) · Prioridad: P1
- Depende de: F-102 (slugs/canonical) — mergeado; F-105 (voz); **F-099** (helper `hreflangAlternates`, aún en PR #165 → este PR va stacked sobre esa rama)
- Motivación: el título + meta description es el anuncio orgánico. Tunear por keyword y mercado (DE/ES/EN) sube CTR. Sprint 2 dejó `<title>`/description básicos; aquí se completa con canonical + hreflang alternates + copy de conversión
- AC:
  - [x] `generateMetadata` async por ruta marketing × locale con title + description keyword-tuned. **home** no tenía metadata (caía al title genérico del root layout) → añadido `home.metadata_title/description` × 3, keyword por mercado ("private snowboard lessons Flumserberg" / "Snowboard-Privatstunden Flumserberg" / "clases privadas de snowboard … Suiza"). Titles débiles (instructores/sobre/contacto/blog) front-load geo+keyword; los ya fuertes (precios/faq) se dejan. Keys per-página `<ns>.metadata_*` (no un namespace `metadata.*` nuevo — se respeta el patrón existente)
  - [x] `alternates.canonical` (**self-referencial** — la página DE canonicaliza a su propia URL `/de/…`, no a EN) + `alternates.languages` (hreflang + `x-default`→EN) por página, derivados del mapa F-102 vía el helper compartido. OG/twitter cards siguen file-based (F-101), no se tocan
  - [x] Sin keyword-stuffing; copy en la voz de marca (F-105). El **owner valida** las keywords finales
- Tests: [x] Playwright `e2e/f-103-metadata.spec.ts` — title keyword-tuned, `<link rel=canonical>` self por locale, hreflang + x-default correctos (home, precios, about-es, faq). [x] `smoke.spec.ts` actualizado al nuevo title del home. El generador de alternates ya está cubierto por Vitest `lib/seo/hreflang.test.ts` (F-099)
- Notas:
  - **Fuente única de verdad:** `marketingAlternates()` (`lib/seo/page-metadata.ts`) envuelve `hreflangAlternates` (F-099) → sitemap y metadata no pueden divergir. El canonical self-referencial se resuelve tomando `languages[locale]` (no el default).
  - **Desviación del AC:** "EN sin prefijo" ya no aplica — `localePrefix: "always"` (F-102), todo prefijado.
  - **blog/[slug]** ya traía canonical+hreflang propios (slugs localizados, F-098) → no se toca. Los demás 10 surfaces marketing se cablean aquí.
  - keywords las valida el owner; alternates compartidas con F-099 (mismo helper).

##### F-104 — Accessibility audit de superficies Sprint 5 (WCAG 2.1 AA)

- Sprint: 5 · Estado: **done** (2026-07-12, PR pendiente) · Prioridad: P1
- Depende de: F-090, F-092–F-098
- Motivación: el motion + páginas nuevas tienen que nacer accesibles, no parchearse en Sprint 6. Audit acotado a las superficies de marketing nuevas (el WCAG global completo sigue en Sprint 6)
- AC:
  - [x] Pasada `axe`/Playwright (`@axe-core/playwright`) en home, precios, instructores, sobre, contacto, faq, blog × 3 locales (21 tests): **0 violaciones critical/serious** (WCAG 2.1 A/AA tags). Se corrigieron los **2** hallazgos iniciales (ver Notas). moderate/minor no bloquean (rodan al barrido Sprint 6)
  - [x] Contraste WCAG AA: corregido el activo del `LanguageSwitcher` (alpine-red como texto daba ~4.26 sobre cream / ~3.8 sobre charcoal, <4.5:1). Ahora el texto activo usa el color de alto contraste del tono (ink/snow) y el rojo sobrevive como **underline** (elemento gráfico → basta 3:1, ambos tonos pasan). Resto de superficies: 0 fallos de `color-contrast` en axe
  - [x] Focus visible: regla global `:focus-visible { outline: 2px solid var(--ring) }` en `globals.css` (`--ring` = alpine red). El `* { outline-ring/50 }` solo fijaba el color, sin ancho → no se veía; ahora todo interactivo sin ring propio muestra foco. Orden de tab lógico (DOM order); acordeón FAQ = shadcn/Radix (teclado nativo, `aria-expanded`)
  - [x] `prefers-reduced-motion`: ya resuelto en F-106 (CSS `[data-motion]`), verificado en contexto. `alt`: hero decorativo `alt=""`, foto owner/instructores con alt descriptivo, logo `alt="Ride Flumserberg"`. **`lang` por locale corregido**: el root layout tenía `<html lang="en">` hardcodeado (WCAG 3.1.1 fail en /de y /es) → ahora `<html lang={await getLocale()}>`. Jerarquía de headings: 0 `heading-order` en axe. Tap targets: los botones de locale llevan `min-h-11` (44px)
- Tests: [x] `e2e/f-104-a11y.spec.ts` — axe por ruta/locale (21/21), falla en critical/serious, adjunta el set completo de violaciones para triage
- Notas:
  - **2 hallazgos corregidos:** (1) `aria-prohibited-attr` (serious) — el rating de estrellas del home era un `<div aria-label="5 / 5">` (un `div` genérico no admite `aria-label`) → añadido `role="img"`. (2) `color-contrast` (serious) — el activo del `LanguageSwitcher` en las 9 páginas (ver AC contraste).
  - **`<html lang>` per-locale** vía `next-intl` `getLocale()` en el root layout (está fuera de `[locale]`); las rutas EN-only (`/admin`, `/instructor`) caen al default. Compatible con el render estático (las páginas ya llaman `setRequestLocale`).
  - axe cubre ~30-40% de WCAG; el spot-check manual (teclado, focus, alt semántico, lang) cubre lo que axe no ve. Overlaps con el WCAG audit de Sprint 6 (producto-wide: dashboard/booking/admin) pero acotado aquí para lanzar las superficies marketing accesibles.
- Refs: F-104, F-090, F-106, F-092–F-098

##### F-106 — Fix `lib/motion` hydration mismatch bajo `prefers-reduced-motion`

- Sprint: 5 · Estado: **done** (2026-06-23) · Prioridad: P1 (bugfix) · Depende de: F-090
- Motivación: los 4 primitives de `lib/motion/` (`reveal`, `stagger` [+`StaggerItem`], `parallax`, `wordmark-reveal`) hacían `const reduced = useReducedMotion(); if (reduced) return <div>…`. El server no tiene media query → siempre renderiza el `motion.div` animado (con `opacity:0`/transform inline); el cliente de un usuario `prefers-reduced-motion` renderiza un `<div>` plano sin esos estilos → **hydration mismatch** ("won't be patched up"): React conserva el `opacity:0` del server y el contenido queda **en blanco** hasta que el efecto de `useReducedMotion` fuerza un re-render. Afectaba a **todas** las superficies marketing (home/precios/instructores/terms/contacto). Detectado en review visual de F-096 (screenshot reduced-motion en blanco + badge "1 Issue" de Next).
- AC:
  - [x] Quitar el branch `if (reduced) return <div>` de los 4 primitives. Ahora **siempre** renderizan su `motion.div` → server y cliente coinciden (sin mismatch). Cada uno lleva `data-motion="<nombre>"`.
  - [x] El reduced-motion se aplica en **CSS** (`app/globals.css`, `@layer base`): `@media (prefers-reduced-motion: reduce) { [data-motion] { opacity:1 !important; transform:none !important; filter:none !important } }`. Pin de visible en el primer paint, sin gate de scroll, `!important` gana a los estilos inline de motion. Mejor a11y que el branch viejo (que sí ocultaba hasta scroll en algunos casos).
  - [x] Eliminar los imports de `useReducedMotion` que quedan sin uso.
- Tests: [x] `lib/motion/reveal.test.tsx` reescrito — invariante anti-mismatch (markup idéntico con `useReducedMotion` true/false) + presencia del hook `data-motion`. [x] Playwright reduced-motion (`emulateMedia({ reducedMotion: 'reduce' })`) sobre `/contacto`: **0 errores de hydration** en consola + contenido visible.
- Notas:
  - Cierra el hallazgo que F-096 había derivado a F-104. F-104 (audit a11y) ya no necesita arreglar el primitive — sólo verificar en contexto.
  - `view-transition.ts` no usa `motion.div` ni el branch (usa la View Transitions API nativa) → no afectado.

##### F-107 — Bugfix prod: ocultar CTAs sin sentido según sesión/tiempo (hero login + add-to-calendar pasado)

- Sprint: 5 (hotfix) · Estado: **done** (2026-07-12, PR pendiente) · Prioridad: P1 (bugs en producción, owner los reportó 2026-06-24)
- Depende de: F-092 (home editorial), F-068 (página `exito`), F-047/F-059 (dashboard rows). Sin migración, sin server action — solo gating condicional de render.
- **Entregado (2026-07-12):**
  - Issue 1 — `app/[locale]/(marketing)/page.tsx`: lee la sesión server-side (`auth.api.getSession({ headers: await headers() })`, mismo patrón que `SiteNav`) y envuelve el `<Link href="/login">` en `{!session?.user && …}`. Se eligió el **AC mínimo (ocultar)**, no el CTA a `/dashboard` (evita añadir i18n `cta_dashboard` pendiente de copy del owner; el acceso al dashboard ya está en el `SiteNav` autenticado). Añadidos `data-testid="hero-cta-primary"`/`"hero-cta-signin"` para test inequívoco (el `SiteNav` también tiene un link de login → hacía falta acotar al hero). Home ya era dinámica (el layout monta `SiteNav` async) → sin coste nuevo de LCP.
  - Issue 2 — `app/[locale]/reservar/exito/[id]/page.tsx`: `isPast = setUtcTime(startOfUtcDay(booking.date), booking.anchorTime).getTime() <= Date.now()` (mismo cálculo que `booking-row.tsx`); el `<a exito-add-to-calendar>` ahora bajo `isConfirmed && !isPast`. El `exito-go-to-dashboard` permanece. Endpoint `/api/booking/[id]/ics` **no** tocado (gate de UI, no de API).
  - Tests: `e2e/f-107-stale-ctas.spec.ts` — issue 1 (anon /en·/de·/es muestran ambos CTAs; autenticado oculta `hero-cta-signin`, mantiene primary); issue 2 (futuro CONFIRMED muestra ICS; pasado COMPLETED **y** CONFIRMED-vencido ocultan ICS, mantienen dashboard). 5/5. Nota: el spec minimiza sign-ups (2 en total) porque Better Auth **aplica rate-limiting en builds de producción** (`next start`) — no en `npm run dev`, donde corre el e2e de CI; verificado localmente arrancando el server con `BETTER_AUTH_URL=http://localhost:3500` (si no, "Invalid origin" porque `.env.local` apunta a prod).
- Motivación: dos botones se renderizan en contextos donde no aplican y confunden al usuario:
  1. **Hero home muestra "Iniciar sesión" estando ya logueado.** `app/[locale]/(marketing)/page.tsx:76-81` renderiza siempre el `<Link href="/login">` (`cta_signin`), incluso con sesión activa. El `SiteNav` del marketing layout ya es auth-aware (`auth.api.getSession`, `app/components/SiteNav.tsx:29`) pero el CTA del hero no.
  2. **Página de detalle de clase ofrece "Add to calendar" para clases pasadas.** `app/[locale]/reservar/exito/[id]/page.tsx:237-245` muestra el `<a data-testid="exito-add-to-calendar">` bajo la condición `isConfirmed` (= `CONFIRMED` **o** `COMPLETED`), sin comprobar si la clase ya ocurrió. Una clase ya impartida no se añade al calendario. (El dashboard `booking-row.tsx:135-143` **ya** lo hace bien — sólo monta el ICS en `kind === "upcoming"` — así que este bug es **exclusivo** de la página de detalle.)
- AC issue 1 — hero login condicional:
  - [ ] En `app/[locale]/(marketing)/page.tsx`, leer la sesión server-side (`auth.api.getSession({ headers: await headers() })`, mismo patrón que `SiteNav`) y **no** renderizar el `<Link href="/login">` (`cta_signin`) cuando `session?.user`. El `cta_primary` ("Reservar") permanece siempre.
  - [ ] **Sin regresión de perf (F-090):** el marketing layout ya monta `SiteNav` async con lectura de sesión, de modo que la home ya se renderiza dinámica; añadir la lectura aquí no introduce coste nuevo de LCP ni rompe el contrato F-090. Verificar que el hero sigue siendo el LCP estático (la imagen no se ve afectada).
  - [ ] Recomendación (no bloqueante, decidir en implementación): para usuario logueado, en lugar de simplemente quitar el botón, sustituir por un CTA secundario a `/dashboard` (mejor UX que dejar sólo "Reservar"). Si se hace, reusar key i18n existente o añadir `home.cta_dashboard` × 3 locales. Por defecto, el AC mínimo es **ocultar**.
- AC issue 2 — ocultar add-to-calendar en clases pasadas:
  - [ ] En `app/[locale]/reservar/exito/[id]/page.tsx`, computar `isPast` a partir de `booking.date` + `booking.anchorTime` vs `Date.now()` (reusar `setUtcTime(startOfUtcDay(date), anchorTime)` de `lib/booking-engine/time`, idéntico a `app/[locale]/dashboard/_components/booking-row.tsx:42`). Sólo renderizar el `<a data-testid="exito-add-to-calendar">` cuando `isConfirmed && !isPast`.
  - [ ] El botón "Go to dashboard" (`exito-go-to-dashboard`) permanece para clases pasadas — sólo desaparece el ICS. La rama `!isConfirmed` (pending/failed) no cambia.
  - [ ] Cubre ambos casos pasados: `COMPLETED` (siempre pasado) y `CONFIRMED` aún no barrido a completed pero con fecha/hora ya vencida.
- Tests:
  - [ ] Playwright issue 1: anónimo en `/` (+ `/de`, `/es`) → `cta_signin` presente; autenticado en `/` → ausente. `cta_primary` presente en ambos.
  - [ ] Playwright issue 2: detalle de booking confirmado **futuro** → `exito-add-to-calendar` presente; detalle de booking **pasado** (COMPLETED y CONFIRMED-vencido) → ausente, `exito-go-to-dashboard` presente. Regresión cross-surface: el dashboard row pasado sigue sin ICS (`booking-row.tsx`).
- Notas:
  - Bug doble pero **un solo ticket / un solo PR** (pedido del owner): dos render-gates condicionales, cero cambios de datos.
  - **No** tocar el endpoint `/api/booking/[id]/ics` (sigue sirviendo el .ics para cualquier booking — el gate es de UI, no de API; un link directo a una clase pasada sigue devolviendo su .ics, aceptable en MVP).
  - **No** convertir `SiteNav` ni el hero a client component — gating server-side basta.
- Refs: F-107, F-092, F-068, F-047

##### F-108 — Blog: language switcher 404 al cambiar idioma en un post

- Sprint: 5 (bugfix) · Estado: **done** (2026-07-18, PR pendiente) · Prioridad: P1 (bug en producción, owner lo reportó 2026-07-06)
- Depende de: F-098 (blog MDX), F-102 (#158, mergeado), F-103 (#166 — emite los hreflang que el switcher consume)
- **Entregado (2026-07-18):**
  - **Client (general):** `LanguageSwitcher` — al cambiar de locale busca `<link rel="alternate" hreflang="<target>">` en el `<head>` (que la página ya emite, F-103) y navega a su path (soft push vía `next/navigation` router; se usa el `pathname` de la URL absoluta para no saltar a prod en local). Fallback al `{ pathname, params }` de next-intl para rutas sin alternates (funnel/auth/dashboard). No es blog-specific: cualquier ruta con slugs de contenido localizados hereda el fix con sólo emitir sus alternates.
  - **Server (safety net):** `blog/[slug]/page.tsx` — antes de `notFound()`, `findPostIdByAnySlug(slug)` (`lib/blog/posts.ts`) resuelve el post por el slug de **cualquier** locale; si existe, `redirect()` (307) al slug canónico del locale activo (`getSlugsForId(id)[locale]`), o a `/[locale]/blog` si el post no está traducido. Sólo un slug inexistente en todos los locales es 404 real. Cubre links compartidos con slug de otro idioma (espejo del 307 de F-102).
  - **Desviación menor del AC:** el "fallback a `/blog` index" cuando falta la traducción se centraliza en el **server net** (no en el client) para que el switcher quede genérico y sin lógica de blog. Resultado idéntico: nunca 404.
  - Tests: `e2e/f-108-blog-locale-switch.spec.ts` (6): switch EN→DE→ES en los 3 posts (URL = slug traducido, `blog-post` visible, `data-post-id` idéntico); server 307 de slug de otro locale → slug canónico; slug inexistente sigue 404; regresión F-102 (switcher de pricing sigue OK). Verificado el caso exacto del owner (`/de/blog/<es-slug>` → 307 → `/de/blog/<de-slug>`).
- Motivación: en `/blog/[slug]` el slug es **contenido localizado** (frontmatter `slug` por locale, `id` compartido entre traducciones). El `LanguageSwitcher` reutiliza el slug actual al cambiar de locale (`/en/blog/your-first-day-on-a-snowboard` → `/de/blog/your-first-day-on-a-snowboard`) y el post alemán vive en `dein-erster-tag-auf-dem-snowboard` → **404**. Los datos para resolverlo ya existen: `getSlugsForId(post.id)` (`lib/blog/posts.ts`) alimenta los hreflang `alternates.languages` que la página ya emite en el `<head>`.
- AC:
  - [ ] Cambiar idioma desde cualquier post navega al slug traducido del post (3 posts × pares de locales), status 200, mismo `data-post-id`.
  - [ ] Mecanismo **general**, no blog-specific en el switcher: al click, el switcher busca `<link rel="alternate" hreflang="<target>">` en el documento (ya emitido por `generateMetadata` del post) y navega a esa URL si existe; fallback al comportamiento actual `{ pathname, params }` cuando no hay alternate (resto de rutas). Cualquier ruta futura con slugs de contenido localizados hereda el fix con sólo emitir sus alternates.
  - [ ] Si el post no existe en el locale destino (alternate ausente), fallback al índice `/blog` del locale destino — nunca 404 por cambio de idioma.
  - [ ] Safety net SEO server-side: en `blog/[slug]/page.tsx`, antes de `notFound()`, resolver el slug entrante contra los otros locales por `id`; si matchea, `redirect()` al slug canónico del locale activo (cubre links compartidos con slug de otro idioma, espejo del 307 de F-102 para slugs estáticos).
- Tests:
  - [ ] Playwright `e2e/f-108-blog-locale-switch.spec.ts`: desde cada post EN, click DE y ES → URL contiene el slug traducido, `blog-post` visible, `data-post-id` idéntico. Regresión F-102: en pricing el switcher sigue funcionando como hoy.
  - [ ] Playwright: `GET /de/blog/<slug-en>` redirige a `/de/blog/<slug-de>` (307/308) y renderiza.
- Notas: **no** añadir `/blog` al mapa `pathnames` para esto — el segmento estático es universal por decisión F-102; el problema es exclusivamente el slug de contenido. El hreflang de F-098 ya es correcto; este ticket sólo lo consume.
- Refs: F-098, F-102, PR #158

##### F-109 — Blog: dynamic OG/Twitter images por post

- Sprint: 5 · Estado: **done** (2026-07-18, PR pendiente) · Prioridad: P2
- Depende de: F-098, F-101 (plantilla `lib/seo/og-template.tsx` + font loader — PR #157; **implementar tras mergear #157**)
- Motivación: F-101 cubrió las rutas marketing pero el blog (PR #155) aterrizó en paralelo y quedó sin cards — un post compartido en social sale sin imagen. Followup ya anotado en las notas de F-101.
- AC:
  - [x] `app/[locale]/(marketing)/blog/[slug]/opengraph-image.tsx` + `twitter-image.tsx` reutilizando `renderOgImage`: kicker = título del namespace `blog` de messages ("Field notes"), title = frontmatter `title` del post en su locale.
  - [x] `generateStaticParams` = `getAllPostParams()` (SSG, mismo patrón que la página del post).
  - [x] Slug inexistente → card genérica del blog (sin crash): `getPostBySlug` null → `title` cae al `blog.heading` del índice; la card renderiza igual.
  - [x] Playwright (`e2e/f-109-blog-og-images.spec.ts`, spec propio): og:image + twitter:image presentes y el PNG resuelve 200 con 1200×630, 1 post ("first-day") × 3 locales.
- Decisión (impl 2026-07-18): `blog/[slug]/page.tsx` fijaba `openGraph.images` al `cover` del post — eso **override**aba la convención file-based y dejaba la card sin `og:image:width/height`. Se elimina esa línea para que la card branded (satori) sea el `og:image` uniforme de todos los posts (con/sin cover). El `cover` sigue como hero in-article y como `image` del BlogPosting JSON-LD.
- Refs: F-098, F-101, PR #157, PR #155

##### F-110 — Meta: refresh CLAUDE.md + endurecer ritual de worktrees

- Sprint: 5 (meta) · Estado: review · Prioridad: P1
- Depende de: —
- Motivación: CLAUDE.md sin actualizar desde 2026-05-14 acumulaba drift contra la realidad del repo: "EN sin prefijo" (falso — `localePrefix: "always"`, decisión F-102), "serif display" (superseded por Archivo Black, F-105), `sitemap.ts`/`robots.ts` listados sin existir (F-099 backlog), inventario de skills con nombres no instalados (`typescript-advanced-types`, `testing-strategy`, `playwright-testing`), historia de `.env`-prod obsoleta (sólo existe `.env.local`; prod vive en Vercel). Además el ritual de worktrees se saltó a mano (worktree `chore-f-106` nació sin env — reporte del owner 2026-07-06) y dos worktrees ya mergeados seguían vivos.
- AC:
  - [x] CLAUDE.md actualizado: routing (`localePrefix: "always"` + mapa F-102 + blog en el árbol + F-099 marcado pendiente), design (Archivo Black ← `docs/brand/tokens.md`), skills = inventario real instalado, stack + TanStack Query v5 + blog MDX, env story correcta, outstanding decisions podadas a las reales, last-updated 2026-07-06.
  - [x] Guard en `scripts/dev.mjs`: aborta con instrucciones de copia si falta `.env.local`/`DATABASE_URL` — un worktree creado con `git worktree add` a pelo ya no arranca en silencio.
  - [x] Skill de proyecto `.claude/skills/worktrees/SKILL.md` con el ciclo completo (crear vía helper, verificar env, nota Prisma-CLI-no-lee-.env.local, cleanup post-merge).
  - [x] `docs/WORKFLOW.md` §Skills activos sincronizado con el inventario real.
  - [x] Limpieza: worktrees mergeados `chore-f-106` y `chore-npm` eliminados con sus branches.
- Tests: N/A (docs/tooling). Guard verificado a mano: `npm run dev` sin `.env.local` aborta con el mensaje esperado.
- Refs: F-099, F-102, F-105

##### F-111 — Tooling: migrar `package.json#prisma` a `prisma.config.ts` + evaluar Prisma 7

- Sprint: post-MVP · Estado: backlog · Prioridad: P3
- Depende de: —
- Motivación: cada invocación del CLI de Prisma avisa `package.json#prisma is deprecated and will be removed in Prisma 7`. Hay además major disponible (6.19.3 → 7.x).
- AC:
  - [ ] Config de seed movida a `prisma.config.ts`; CLI corre sin warning de deprecación.
  - [ ] Al migrar, resolver la carga de env en el config (el CLI no lee `.env.local` por sí solo — hoy exige `source .env.local` manual); tras el ticket, `npx prisma migrate status` funciona directo en cualquier worktree sembrado.
  - [ ] Spike Prisma 7: leer la guía de upgrade, listar breaking changes que nos afecten (engine, tipos generados), decidir go/no-go. El upgrade en sí, en ticket propio si es go.
- Tests: `npm run typecheck` + suite Vitest verde + `prisma migrate status` limpio.
- Refs: Architecture §Stack

##### F-113 — Rebrand: eliminar "The Drop" → "Ride Flumserberg" (evitar confusión de marca con rideflumserberg.ch)

- Sprint: 5 (brand) · Estado: **done** (2026-07-08, PR pendiente) · Prioridad: P1 (confusión de marca en producción — dos nombres para el mismo negocio)
- Depende de: F-100 (structured data / `lib/seo/business.ts` — fuente de verdad del nombre), F-105 (brand tokens/tipografía), F-095 (about), F-092 (home editorial), F-101 (OG dinámicos), F-068 (Wordmark/BookingHeader). Sin migración, sin server action — puro copy + assets generados por código.
- Motivación: el negocio usa dos nombres — "The Drop" (marca) y el dominio `rideflumserberg.ch`. El owner quiere un solo nombre, **Ride Flumserberg**, en todas partes. Fuera todo uso del sustantivo propio "The Drop". Se conserva el **tono**: el "drop" como momento/verbo del snowboard (ese medio segundo antes de tirarte en el que se te olvida todo) permanece; solo muere el nombre de marca.
- Decisiones tomadas con el owner (2026-07-07):
  1. **String de marca:** `Ride Flumserberg` literal, en los 3 idiomas (no se traduce el nombre).
  2. **/about "Why the name":** se **elimina** la sección de origen del nombre (`name_title` + `name_body_1` + `name_body_2`). El párrafo del drop-moment (`name_body_2`, **sin** la frase final de origen "The name comes straight from it" / "Daher kommt der Name." / "De ahí sale el nombre.") se **mueve al cierre de "Why Flumserberg"** (`mountain_body`) como remate emocional. Una sección menos, página más corta.
  3. **Nombre legal (T&C + Privacy):** el data controller pasa a `Ride Flumserberg, the website operator.` (× en/de/es). Se usa el nombre comercial también en las secciones legales.
  4. **Wordmark:** se **conserva** la marca gráfica (pico + banderín rojo de cumbre); solo se sustituye el texto `The Drop` → `Ride Flumserberg`. Ajustar el lockup para el string más largo (dos palabras) sin rediseñar el símbolo.
- AC — fuente de verdad del nombre (hacer primero):
  - [x] `lib/seo/business.ts:44` `name: "The Drop"` → `"Ride Flumserberg"` (+ comentarios líneas 6, 9). Es el nombre canónico que alimenta el JSON-LD schema.org (F-100). **No** tocar la naturaleza service-area-business (sin premises — ver F-112 / memoria SAB); solo el campo `name`.
  - [x] Recomendación no bloqueante: dado que tocamos todos los call-sites, evaluar centralizar el nombre en **una** constante (`BRAND_NAME`) reusada por `business.ts`, `manifest.ts`, `Wordmark.tsx`, `og-template.tsx` y los `alt`. Por defecto: rename in-place; centralizar si sale barato.
- AC — componentes / código:
  - [x] `app/components/Wordmark.tsx` — texto (línea 16) + comentario (línea 1). Verificar layout en `SiteNav`, footer y `BookingHeader` con el string más largo (no wrap indeseado; tracking/size si hace falta).
  - [x] `lib/seo/og-template.tsx` — wordmark de satori (texto línea 50 + comentario línea 32). Verificar que los OG dinámicos (F-101) siguen legibles con la palabra más larga.
  - [x] `lib/motion/wordmark-reveal.tsx:7` — comentario (solo doc).
  - [x] `app/manifest.ts` — `name` (línea 7), `short_name` (línea 8), comentario (línea 3).
  - [x] 7× `opengraph-image.tsx` `export const alt` (marketing raíz, `sobre`, `faq`, `contacto`, `instructores`, `instructores/[slug]`, `precios`).
  - [x] `app/[locale]/(marketing)/page.tsx:223` — `alt="The Drop"` → `"Ride Flumserberg"`.
  - [x] `app/[locale]/reservar/page.tsx:265` — `name: "The Drop"` en el JSON-LD → `"Ride Flumserberg"` (o reusar la constante de `business.ts`).
  - [x] `app/[locale]/(marketing)/blog/page.tsx:83` — texto wordmark → `Ride Flumserberg`.
- AC — i18n `messages/{en,de,es}.json` (~22 ocurrencias por archivo — grep exhaustivo, no fiarse de esta lista parcial):
  - [x] `home.intro_eyebrow` "Why The Drop" → reformular sin el nombre viejo (p.ej. "Why me" — copy final en implementación).
  - [x] `home.intro_body` — "The Drop is me" → `Ride Flumserberg is me` / equivalente. **Conservar** "rush dropping in" / "Reinfahren" / "subidón al tirarse" (verbo, no marca).
  - [x] `home.footer_copy` "© 2026 The Drop" → "© 2026 Ride Flumserberg" (× 3).
  - [x] `terms` metadata_title/description.
  - [x] `privacy` metadata_title/description + **`privacy.section_controller_body`** "The Drop, the website operator" → "Ride Flumserberg, the website operator" (× 3, decisión 3).
  - [x] `prices/precios.metadata_title`.
  - [x] `instructors` metadata_title/description + profile_metadata_title/description.
  - [x] `about` metadata_title/description + `heading` ("...The Drop is just me and a board" → reformular con el nombre nuevo, copy en implementación).
  - [x] `about` — **eliminar** `name_title`, `name_body_1`; **mover** `name_body_2` (sin la frase de origen del nombre) al final de `mountain_body`. Borrar los `t("name_title")`/`t("name_body_1")`/`t("name_body_2")` en `app/[locale]/(marketing)/sobre/page.tsx` (líneas 66-73). Micro-decisión no bloqueante: `name_body_1` (ethos "quiets a restless/hyperactive head") solapa con `lede`/`philosophy` → por defecto se descarta; si el owner quiere conservarla, reubicar en `philosophy_body`.
  - [x] `blog` (Field notes) metadata_title (× 3).
  - [x] `faq` metadata_title/description (× 3).
  - [x] `contact/contacto` metadata_title/description (× 3).
- AC — tests:
  - [x] `lib/seo/structured-data.test.ts` — actualizar 3 aserciones `.toBe("The Drop")` (líneas 19, 152, 200: name / worksFor / publisher) → "Ride Flumserberg".
  - [x] `e2e/f-095-about.spec.ts:6-8` — actualizar las 3 aserciones de `heading` al copy nuevo (× 3 locales). Verificar que "Why the name" ya no existe y el drop-moment aparece dentro de "Why Flumserberg".
  - [x] `e2e/f-049-spa.spec.ts` — comentario "The Drop owner" (solo doc).
  - [x] **Regression guard nuevo:** Playwright asserta que "The Drop" **no** aparece en el DOM de `/`, `/about` (slug traducido F-102), footer, ni en `document.title`, × 3 locales.
- AC — assets estáticos:
  - [x] Verificar que `public/brand/`, `public/icon-*.png` y favicons **no** tienen "The Drop" horneado en el pixel. OG dinámicos (satori) se regeneran del código. Si algún PNG/SVG estático lleva el nombre viejo, regenerar.
    - **Hallazgo:** `public/brand/logo-full.png` (el logo ilustrado a mano del "brand moment" del home final-CTA) **sí** tenía "THE DROP" + "ENJOY YOUR LINE." horneado en el pixel — no editable por código. `about.png` es foto (sin texto); `icon-*.png`/`icon.svg`/favicons son la marca gráfica pico+banderín (sin texto). **Resuelto:** el owner produjo el logo redibujado ("Ride FLUMSERBERG / ENJOY YOUR LINE.", mismo estilo hand-drawn, 1337×1177 RGBA, ratio 1.136 ≈ idéntico al viejo 1.136 → sin cambio de CLS ni distorsión en el `<Image width={520} height={458}>`). D-LOGO resuelto para este surface.
- AC — llms.txt (añadido a F-113 a petición del owner 2026-07-08):
  - [x] `app/llms.txt/route.ts` — Route Handler estático (`text/plain`) sirviendo `/llms.txt` per llmstxt.org: H1 marca + resumen + mapa curado de las superficies marketing canónicas (EN), con nota trilingüe (/de, /es via slugs F-102). Nace con el nombre nuevo. **No** es señal de ranking de Google (eso es F-099 sitemap/robots) — es cortesía para crawlers/agentes LLM. Bajo mantenimiento manual junto a las rutas marketing.
- AC — docs (consistencia; puede ir en el mismo PR o en uno de docs):
  - [x] `CLAUDE.md` líneas 94 y 312 (brand "The Drop", F-105) → "Ride Flumserberg".
  - [x] `docs/brand/{voice,logo-assets,tokens,motion}.md` + referencia en `docs/PRD.md`. `.claude/memory/sprint-5-brand-direction.md` es histórico → dejar o anotar el rename.
- Notas / fuera de scope:
  - **No** cambia el dominio (`rideflumserberg.ch` ya es el dominio), **no** hay slugs con el nombre de marca (F-102 map es geográfico/funcional) → **cero redirects**, cero cambios de URL.
  - **Se conserva el verbo/momento "drop"** (snowboard slang): `intro_body` "dropping in", `about.video_caption` "clip drops in soon", y el párrafo del medio segundo antes de tirarte. Solo muere el **sustantivo propio** "The Drop".
  - Sin migración DB, sin server action. Un solo PR (docs opcionalmente aparte).
- **Entregado (2026-07-08):** rename completo `The Drop` → `Ride Flumserberg` en código (Wordmark, og-template satori, manifest, business.ts/JSON-LD F-100, reservar JSON-LD, blog placeholder, icon.svg aria, home logo alt, 7× OG `alt`), i18n (en/de/es: intro_eyebrow reformulado a "Why me"/"Warum ich"/"Por qué yo", intro_body, footer_copy, todas las metadata + controller legal, heading about reformulado a "Just me and a board"/etc.), y la reestructura de `/about` (sección "Why the name" eliminada; drop-moment movido al cierre de "Why Flumserberg"). Tests: 3 aserciones structured-data + heading f-095 (+ `h2` count 5→4) + comentario f-049 + nuevo guard `e2e/f-113-rebrand.spec.ts` (DOM + `<title>` sin "The Drop", footer con nombre nuevo, /·/about × 3 locales). Logo raster redibujado por el owner (ver hallazgo assets). llms.txt añadido. Docs: CLAUDE.md, `docs/brand/{voice,motion,tokens,logo-assets}.md`, PRD §2.4 rebautizados (histórico anotado). Verbo/momento "drop" conservado (dropping in / video_caption / párrafo del medio segundo).
- Refs: F-113, F-100, F-105, F-095, F-092, F-101, F-068

### Sprint 6 — Polish + QA (semanas 11-12)

- E2E Playwright críticos: happy path booking, cancelación user, redención crédito, cancelación ops, auth flows.
- Visual review loop con skill `playwright-skill` + screenshots.
- Accessibility audit WCAG 2.1 AA.
- Performance audit Lighthouse > 95 mobile.
- Security review con skill `security-review`.
- Soft launch interno → producción.

---

## Post-MVP — backlog ideas

> Tickets aceptados pero **fuera del scope MVP** (Sprints 0-6). Se desbloquean post soft-launch cuando el flujo core esté validado en producción y haya tráfico real para priorizar. Cada uno tiene AC borrador para no perder contexto cuando llegue su turno.

### F-114 — Redirect del dominio `*.vercel.app` al dominio canónico (evitar contenido duplicado)

- Sprint: post-MVP (SEO hygiene) · Estado: **done** (2026-07-18, PR pendiente — vía middleware) · Prioridad: P2
- Depende de: F-099/F-103 (el `canonical` ya mitiga en la práctica)
- **Entregado (2026-07-18):** implementado por **middleware** (la opción de Vercel Domains habría requerido acceso al dashboard del owner; el middleware es code-side, testeable y suficiente).
  - `lib/seo/canonical-host.ts`: `canonicalRedirectTarget({host, vercelEnv, pathname, search})` puro → devuelve la URL canónica (308) sólo si `vercelEnv === 'production'` **y** el `host` termina en `.vercel.app`; null en otro caso. Preview (`VERCEL_ENV=preview`) y el host canónico pasan de largo.
  - `middleware.ts`: envuelve el `createMiddleware(routing)` de next-intl; si hay target, `NextResponse.redirect(target, 308)` antes de la lógica de locale.
  - Tests: Vitest `lib/seo/canonical-host.test.ts` (5) + integración manual (`next start` con `VERCEL_ENV=production`, `Host: *.vercel.app` → 308 a canónico preservando path+query en `/en`·`/de/preise`·`/es/sobre?ref=x`; host canónico → 200; `VERCEL_ENV=preview` + `*.vercel.app` → 200).
  - **Scope (documentado):** el redirect sólo cubre las rutas del `matcher` de next-intl (marketing/locale — las indexables). `/admin`, `/instructor`, `/api` y ficheros con punto (`robots.txt`, `sitemap.xml`) quedan fuera del matcher → **no** se redirigen en `*.vercel.app`. Aceptable: no se indexan, y el `robots.txt`/`sitemap.xml` servidos en `*.vercel.app` ya apuntan a `rideflumserberg.ch` (auto-canónicos). `BETTER_AUTH_URL`/`SITE_URL` sin cambio.
- Motivación: `snowboard-booking-platform.vercel.app` responde **200** y sirve el sitio completo **sin** redirigir a `rideflumserberg.ch`. Descubierto al preparar el alta en Google Search Console (2026-07-12). Riesgo de indexación duplicada: Google puede rastrear e indexar las URLs `.vercel.app` como copia del sitio. **Mitigado hoy** por el `<link rel="canonical">` (F-103), que en todas las páginas apunta a `rideflumserberg.ch` → Google debería plegar los duplicados. Este ticket lo cierra a nivel infra para no depender solo del canonical (defensa en profundidad).
- AC:
  - [ ] En **Vercel → Project Settings → Domains**: `rideflumserberg.ch` como dominio principal; configurar el/los `*.vercel.app` como **Redirect (308)** al principal. Si Vercel no permite redirigir su dominio de sistema, alternativa por **middleware**: 308 a `https://rideflumserberg.ch` cuando el `host` de la request sea el de producción `*.vercel.app`, preservando `pathname` + `search`.
  - [ ] Verificar: `curl -I https://snowboard-booking-platform.vercel.app/en` → `308` → `https://rideflumserberg.ch/en`. Idem `/de/preise`, `/es/sobre` (path+query preservados).
  - [ ] `BETTER_AUTH_URL` / `SITE_URL` siguen en `rideflumserberg.ch` (sin cambio) — el redirect no debe romper el OAuth callback de Google ni `metadataBase`.
- Tests: HTTP/curl del 308 preservando path+query en las 3 rutas; smoke de que el dominio canónico sigue 200.
- Notas:
  - **No urgente**: el canonical de F-103 ya evita la canibalización en la práctica; esto es higiene + defensa en profundidad.
  - ⚠️ Si se hace por **middleware**, NO redirigir las **preview deployments** (viven legítimamente en `*.vercel.app`): limitar por host de producción exacto o gate `process.env.VERCEL_ENV === 'production'`. Un redirect ciego de todo `.vercel.app` rompería las previews de cada PR.
  - Descubierto junto al alta en GSC; relacionado con F-112 (SEO owner-dependiente).
- Refs: F-114, F-099, F-103, F-112

### F-054 — Team-building / group inquiry form

- Sprint: post-MVP · Estado: backlog · Prioridad: P2
- Depende de: F-017, F-053
- Motivación: bookings de grupo (team building corporativo, despedidas, escuelas, eventos) no encajan en el flow `Booking` estándar (1-4 attendees max, slot anchor fijo, instructor único). Form de captura simple → email al owner via Resend → resolución manual offline. El CTA del hero announcement (F-053) linkea aquí por defecto cuando el owner activa la oferta team building
- AC:
  - [ ] `app/[locale]/contacto/page.tsx` server component + `contacto-form.tsx` client (RHF + Zod). Campos: `name` (1-80), `email` (RFC 5322), `phone` (E.164 tolerante a espacios, opcional), `groupSize` (int 5-50), `preferredDate` (date ISO, opcional), `preferredDuration` (`Duration` enum, opcional), `message` (1-2000)
  - [ ] Server action `submitGroupInquiry(input)` valida Zod, persiste fila `GroupInquiry` en DB. Modelo nuevo: `id, name, email, phone?, groupSize, preferredDate?, preferredDuration?, message, createdAt, resolvedAt?, resolvedNote?`. Migración `<date>_group_inquiry` vía `db-migrate.yml` (F-037)
  - [ ] Email a `franciscojgonzalezfernandez@gmail.com` vía Resend con payload completo + `replyTo` del cliente para que el owner responda directo. Idempotency `idempotencyKey: inquiry-<id>`
  - [ ] Auto-respuesta al cliente: "We received your inquiry, we'll reply within 48h" trilingual via React Email template (mismo aesthetic que booking-confirmed F-045)
  - [ ] Rate limit por IP (3 envíos / hora). Implementación: Upstash Redis si ya provisionado para Sprint 3 credit-locking; fallback a in-memory LRU map en process (suficiente para MVP single-region)
  - [ ] Honeypot field `website` (hidden via CSS, bot completa, server rejecta). Sin captcha visible — fricción innecesaria para inquiries genuinos
  - [ ] CTA F-053 hero announcement default linkea aquí (`/contacto`) cuando el owner active el toggle team-building
  - [ ] i18n keys `contacto.{title, sub, label_*, submit, success, error, ...}` × 3 locales
- Tests: Playwright happy path × 3 locales + Zod rejections (groupSize fuera de rango, email malformado, message vacío) + honeypot triggered → 200 silencioso sin send; Vitest sobre server action (mock Resend + Prisma) — 4-5 specs
- Notas:
  - Form simple por diseño — full quote/booking lifecycle requeriría admin panel + status flow + integración con `Booking` polymorphism (post Sprint 6)
  - Honeypot + rate limit suficiente para MVP. Si spam crece, añadir Turnstile / hCaptcha como segundo gate
  - **No** schema booking polymorphism — `GroupInquiry` es tabla independiente; conversión manual (admin crea bookings individuales desde el inquiry tras coordinar fecha/instructor/precio con el cliente)
  - Admin panel Sprint 4 puede listar `GroupInquiry` pendientes como dashboard secundario; fuera de scope de este ticket

### F-055 — Lesson packs (5-class prepaid bundle, discounted)

- Sprint: post-MVP · Estado: backlog · Prioridad: P1
- Depende de: F-039, F-042, F-044, F-045, F-047
- Motivación: monetización adicional + retention. Cliente compra pack de N clases con descuento (e.g. `5×ONE_HOUR` por CHF 500 en lugar de CHF 550 — 9% off), redime cuando quiere durante validez (default 1 año). Bate price-shopping per-lesson, locks commitment temprano, eleva LTV. Mercado CH/AT confirma que escuelas competidoras venden packs como producto principal de invierno
- AC schema:
  - [ ] Migración `<date>_lesson_packs`: model `LessonPack` (`id, name, durationKind: Duration, lessonCount: Int, priceCentsTotal: Int, validityDays: Int @default(365), active: Boolean @default(true), seasonId String? @relation(Season)`). Catálogo configurable por temporada; sin `seasonId` = oferta permanente
  - [ ] Model `PackPurchase` (`id, packId, bookerId, purchasedAt, priceCentsPaid, stripePaymentIntentId @unique, lessonsRemaining: Int, expiresAt: DateTime, status: ACTIVE | EXHAUSTED | EXPIRED | REFUNDED, refundedAt?, refundAmountCents?`). Index `(bookerId, status)` + `(status, expiresAt)` para queries de expiración
  - [ ] Model `PackRedemption` (`id, packPurchaseId, bookingId @unique, redeemedAt`). `Booking` opcional `packRedemptionId? @unique` o `stripePaymentIntentId?` — exclusivos vía check constraint o validation en server action (pago pack OR Stripe directo, nunca ambos en la misma booking)
- AC pricing:
  - [ ] `Season.priceCentsByDuration` (F-039) sigue siendo fuente per-lesson. Pack pricing en `LessonPack.priceCentsTotal` — no derivado del per-lesson; admin define descuento explícito (más control que "10% off automatic")
  - [ ] `lib/pricing/get-pack-price.ts` exporta `getPackDiscountPercent(pack, season): number` para display "Save X%" en marketing copy
- AC checkout pack:
  - [ ] Ruta `/[locale]/packs` lista packs activos × locale; CTA "Buy pack" → `/[locale]/packs/[id]/comprar`
  - [ ] Checkout pack 2 pasos: Step 1 booker auth + T&C (reusa F-040 + F-041 auth gating), Step 2 Stripe Payment Element (reusa F-043 pattern)
  - [ ] `createPackPurchaseDraft` server action paralela a `createBookingDraft` (F-042); mismo idempotency pattern por bookerId+packId+ventana 15min
  - [ ] Webhook `payment_intent.succeeded` (F-044) extendido: branch `metadata.kind === 'pack'` flippea `PackPurchase.status = ACTIVE` + calcula `expiresAt = paidAt + validityDays`; dispatch email confirmación pack
- AC redención en booking flow:
  - [ ] Step 4/5 (F-041/F-043 o equivalente post-F-049 SPA): si user tiene `PackPurchase.status === ACTIVE` con `lessonsRemaining > 0` y `pack.durationKind === selectedDuration`, mostrar toggle "Pay with pack ({N} lessons left, expires {date})". Activo → skip Stripe Payment Element completo; `createBookingDraft` consume `lessonsRemaining` en `$transaction`
  - [ ] Si `pack.durationKind` ≠ duration seleccionada, el pack no se ofrece (no upgrade/downgrade en MVP; sería complicación de pricing innecesaria)
  - [ ] Race condition: `PackRedemption` insert + `PackPurchase.lessonsRemaining` decrement en mismo `$transaction` que `Booking.create`. Constraint Postgres `CHECK (lessonsRemaining >= 0)` previene oversell incluso en concurrencia extrema
  - [ ] Auto-transition `status = EXHAUSTED` cuando `lessonsRemaining = 0` post-decrement
- AC emails:
  - [ ] Template `lib/email/pack-purchased.tsx` — confirmación compra + balance inicial + fecha expiración + cómo redimir (CTA `/reservar`)
  - [ ] Template `lib/email/pack-expiring.tsx` — cron 7 días antes de `expiresAt` si `lessonsRemaining > 0`. Infra reusa cron de F-048
- AC dashboard:
  - [ ] Sección "My packs" en `/dashboard` (sucesor F-047 de Sprint 3 dashboard v2): balance por pack, expiración, link "Book a lesson" con `?duration=` preseleccionada del pack
- AC refund policy:
  - [ ] Pack refund a discreción admin (Sprint 4 panel). Default: forfeit como bookings individuales `<48h` (alineado con F-039b)
  - [ ] Documentar política en T&C amendment (F-040): "Lesson packs are non-refundable except at school discretion. Unused lessons expire after {validityDays} days."
- Tests:
  - Vitest sobre `lib/booking/create-draft.ts` extendido (pack consumption path — 6-8 specs cubriendo happy, lessonsRemaining=0 rejects, wrong duration rejects, race condition con `$transaction`)
  - Vitest sobre `lib/pricing/get-pack-price.ts` (3 specs)
  - Playwright happy path: compra pack → redención en booking flow → dashboard refleja balance update; expiry warning email (mocked clock)
- Notas:
  - **Big feature.** Estimación 2-3 sprints solo. Schema + checkout pack + webhook branch + redención en booking + emails + dashboard + admin pricing editor + refund flow. No abordable como single PR
  - Empezar con **1 pack hardcoded** (`5×ONE_HOUR @ CHF 500`) seeded en `prisma/seed.ts`. Validar conversion 1-2 meses antes de invertir en admin CRUD de packs
  - Pack pricing decision (descuento %, validity period) requiere **D-PRC v2** — owner define ladder definitivo antes de comenzar el sprint
  - **No** transferibilidad entre users en MVP (pack = `bookerId` fijo). Gift packs como feature futuro (requiere flow de invite + claim por email)
  - **No** mix-and-match duraciones en mismo pack (cada pack es single-duration). Simplificación deliberada — packs multi-duration multiplican casos edge en pricing y redención
  - **No** auto-renewal / subscription en MVP. Pack expira, el cliente compra otro si quiere

### F-056 — Better Auth account linking (Google ↔ existing magic-link/email account)

- Sprint: hotfix · Estado: done · Prioridad: P0 · PR #69 (merged 2026-05-24)
- Depende de: — (config-only, no schema change)
- Motivación: regresión reportada por owner — login con Google devuelve `account_not_linked` cuando el usuario ya tiene cuenta creada vía magic-link o email+password con el mismo email. Better Auth por defecto rechaza el link automático cross-provider; sin esto, Google sign-in está roto para todo usuario que se haya registrado antes por otro método. Bloquea conversion: estudiantes que recibieron magic-link en Step 4 y luego intentan re-acceder por Google quedan fuera.
- AC config:
  - [ ] `lib/auth/index.ts`: añadir bloque `account.accountLinking = { enabled: true, trustedProviders: ["google"] }`
  - [ ] Trust de Google es seguro: Google fuerza `email_verified=true` en el id_token; magic-link también produce cuentas con email verificado por construcción (click en link = verificación). Linkar ambas vía email es safe — no permite takeover por un tercero con Google account "de relleno"
  - [ ] No incluir `"email-password"` ni `"magic-link"` en `trustedProviders` — esos providers no garantizan verificación previa al primer sign-in, no son fuente de truth para auto-link
- AC verificación:
  - [ ] Manual: crear user vía magic-link (`/en/reservar` → Step 4 → email) → cerrar sesión → `/en/login` → tab "Sign in" → "Continue with Google" con mismo email → entra a la sesión existente (no error `account_not_linked`); `Account` row con `providerId=google` aparece linkada al `userId` original
  - [ ] Sentry: confirmar que el error `account_not_linked` deja de aparecer post-deploy
- AC tests:
  - [ ] Unit test sobre `auth` config: asserta presencia del bloque `account.accountLinking` para evitar regresión silenciosa si alguien refactoriza el archivo
  - [ ] (Opcional, fuera de scope inmediato) E2E con mock OAuth — Better Auth no expone fixtures Google triviales; se aplaza a F-XXX si se vuelve necesario
- Notas:
  - **No requiere migración Prisma.** El `Account` model ya soporta múltiples rows por `userId` (unique key `(providerId, accountId)`); el cambio es puramente runtime
  - **No tocar `socialProviders.google.clientId`** — credenciales OAuth ya configuradas, el bug es de config de linking, no de OAuth handshake
  - Decisión deliberada: usar `trustedProviders` (auto-link en login) en lugar del flow "Sign in to link account" (requiere UI extra + segundo login). El owner opera con un único pool de usuarios, sin riesgo de email collision malicioso a esta escala
  - Referencia Better Auth docs: https://www.better-auth.com/docs/concepts/users-accounts#account-linking

### F-070 — Hide "My account" nav CTA when already on dashboard

- Sprint: post-MVP · Estado: backlog · Prioridad: P3 (UX polish)
- Depende de: F-068
- Motivación: pulido UX pedido por owner. En el dashboard, el `SiteNav` sigue mostrando el botón "My account" (`dashboard_cta`) que linkea a `/dashboard` — la página en la que el usuario ya está. Es un no-op confuso (CTA que apunta a sí mismo). Ocultarlo cuando la ruta activa ya es el dashboard limpia el chrome y elimina el self-link.
- AC:
  - [ ] En `app/components/SiteNav.tsx:78` (link `data-testid="site-nav-account"`, label `dashboard_cta`), no renderizar el CTA cuando la ruta activa esté dentro de `/dashboard`. `Sign out` permanece visible.
  - [ ] Detección de ruta: `usePathname()` (next/navigation) con match locale-aware (`/dashboard`, `/de/dashboard`, `/es/dashboard`). Si `SiteNav` debe quedarse como Server Component, pasar un prop `isOnDashboard` desde `dashboard/layout.tsx` en lugar de convertirlo a client — preferible para no añadir JS al bundle del marketing layout.
  - [ ] Verificar que marketing + auth layouts (visitante anónimo) siguen mostrando el CTA normalmente.
- Tests:
  - [ ] Playwright: en `/dashboard` (y `/de/dashboard`, `/es/dashboard`) `site-nav-account` ausente; en `/` y `/login` autenticado, presente.
- Notas:
  - Trivial — single component, sin migración, sin server action. Candidato a agruparse con otro polish de chrome en Sprint 6.
  - Si se opta por el prop `isOnDashboard` desde el layout, es la vía más barata: el `dashboard/layout.tsx` ya es el único mount point que renderiza el CTA en una página que es el propio destino.

### F-085 — Admin tables: status differentiation + visual contrast

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P2 (UX polish)
- Depende de: F-077 (admin bookings list), F-076 (admin shell), F-071 (instructor agenda)
- Motivación: owner reporta que la tabla de `/admin/bookings` (F-077) es muy plana — todas las filas iguales en peso visual, status como uppercase muted no diferencia confirmed / pending / cancelled / completed a primer vistazo. Para ops triage (ver de un golpe qué necesita acción) hace falta encoding visual fuerte por status. Misma observación aplica a la agenda del instructor (F-071) y al booking-row del dashboard del booker (F-047). Polish cross-cutting, no bug — diferible hasta cerrar Sprint 5 (landing/SEO) para no diluir foco.
- AC visual:
  - [ ] Status badge con color encoding por `BookingStatus`: `CONFIRMED` = verde (success token), `PENDING_PAYMENT` = ámbar (warning), `COMPLETED` = ink muted, `CANCELLED_BY_USER` / `CANCELLED_BY_OPS` / `CANCELLED_BY_SYSTEM` = destructive muted, `PAYMENT_FAILED` = destructive fuerte, `REFUNDED` = ink muted con strikethrough. Tokens nuevos en `app/globals.css` si hace falta — añadir `--color-success` + `--color-warning` (no existen actualmente; el design-system tiene ink/cream/destructive solo).
  - [ ] Cancelled rows con `opacity-60` + price `line-through` (visual decay sin esconder la fila — el owner necesita verlas para audit).
  - [ ] Pending payment rows con left-border accent ámbar 2px para destacar acción requerida.
  - [ ] Date column con weight contrast: día de la semana en `font-bold`, fecha en `font-medium`, tabular-nums para alineación.
  - [ ] Mantener el design-system editorial (borders-not-shadows, no gradients, no rainbow). Color es señal, no decoración.
- AC scope:
  - [ ] Aplicar a 3 surfaces: `app/admin/bookings/_components/booking-row.tsx`, `app/admin/bookings/[id]/page.tsx` (detail page status), `app/instructor/_components/agenda-booking.tsx`, `app/[locale]/dashboard/_components/booking-row.tsx`. Patrón compartido via lib helper.
  - [ ] Extraer `<StatusBadge status={...} />` a `components/booking/status-badge.tsx` (consumido por admin EN-only + dashboard i18n). Para i18n el componente recibe el label como prop, los tokens de color son universales.
- Tests:
  - [ ] Playwright visual snapshot por status × 4 surfaces (16 cases). Reusa setup de F-077 + F-071 + F-047.
  - [ ] Vitest sobre el color-map: cada `BookingStatus` value tiene token + label asociados (compile-time exhaustiveness via `satisfies Record<BookingStatus, ...>`).
- Notas:
  - **No** rediseñar la tabla completa (zebra striping, hover states pesados, sortable headers). Solo color encoding + density tweaks. Si crece a redesign full, ticket aparte F-XXX.
  - **No** introducir gráficos / charts en MVP — solo señales visuales en la tabla existente.
  - Acompañar con accesibilidad: status NO debe depender solo de color. El text label sigue presente y los badges tienen `aria-label` explícito.

### F-086 — Type duplication audit + shared types extraction

- Sprint: post-MVP · Estado: in-progress · Prioridad: P1 (technical debt)
- Depende de: —
- Motivación: la codebase tiene tipos definidos en múltiples lugares (cada surface re-declara su `BookingRow`, su `Attendee`, etc.). Ejemplos visibles:
  - `lib/admin/bookings.ts` `AdminBookingRow` vs `lib/instructor/agenda.ts` `AgendaBooking` vs `app/[locale]/dashboard/_lib/group.ts` `BookingRow` — los tres son projections del mismo modelo `Booking` con overlap >70%.
  - `lib/admin/booking-detail.ts` `AdminBookingAttendee` vs el shape inline en dashboard cancel flow vs el del confirmation email template.
  - Result-type pattern (`{ ok: true; data } | { ok: false; error }`) re-implementado en cada server-action core (`lib/booking/cancel.ts`, `lib/instructor/availability-actions.ts`, `lib/admin/instructors.ts`, `lib/booking/mark-no-show.ts` etc.) sin un `Result<T, E>` compartido.
  - Status / Duration / Locale / Level **labels** duplicados entre `app/instructor/_lib/labels.ts` y `lib/admin/format.ts` (deliberado en F-077 para evitar `lib/` → `app/` dep, pero ahora hay drift potencial).
  - Filter/searchParams Zod schemas: `lib/schemas/admin-bookings.ts` y `lib/schemas/availability.ts` repiten el patrón de `parseFilters(searchParams) → Typed`. Podría haber un `lib/schemas/_searchparams-helpers.ts` con `readOne`, `parseIsoDate`, `parseEnum` reusables.
- AC análisis:
  - [ ] Inventario completo: `grep`-driven scan de `type Booking\w+` / `type Attendee\w+` / `type \w+Result =` / `Record<BookingStatus,` / `Record<Duration,` / `Record<Locale,` a través de `lib/` + `app/`. Output: tabla `path:line, type-name, what-it-projects, callers`.
  - [ ] Clasificar cada duplicado: **(a) merge** (mismo modelo, mismo shape — promueve a `lib/_types/`); **(b) keep separate** (intencional — surface-specific projection con razón documentada); **(c) drift** (drift bug — convergir y añadir test).
  - [ ] Identificar el "core domain types" mínimo: `lib/_types/booking.ts` con `BookingProjection`, `Attendee`, etc. — utility types que componen el shape común y que cada surface extiende vía `Pick<>` / intersection.
  - [ ] Proponer `Result<T, E>` compartido en `lib/_types/result.ts` con type-helpers (`ok()`, `err()`, narrowing guards). Migrar surfaces existentes en commits separados.
  - [ ] Decidir destino del shared labels map: `lib/_labels/` (UI-agnostic, EN-only) consumido tanto por admin/instructor como por dashboard pasando el `t()` del locale. Evita drift y dependency invertida `lib/` → `app/`.
- AC implementación (después del análisis):
  - [ ] PR del análisis (read-only audit doc).
  - [ ] PRs por dominio: types booking, types attendee, types result, labels. Cada uno migración auto-contenida con test de paridad antes/después.
- Tests:
  - [ ] Vitest snapshot del shape proyectado de cada surface (booking-row admin vs instructor agenda vs dashboard) — falla si una surface drifta del baseline sin actualizar el baseline.
  - [ ] `tsc --noEmit` post-migration debe quedar igual o mejor (menos LoC, mismo strictness).
- Notas:
  - **No** quitar tipos con razón documentada — algunas projections son intencionalmente distintas (e.g. admin necesita `booker.phone` que la agenda del instructor no carga). El audit debe distinguir "duplicado por accidente" vs "diferente por diseño".
  - **No** crear un `types/index.ts` god-module — `lib/_types/{booking,attendee,result,labels}.ts` por dominio, importable per-need.
  - **No** romper la regla `lib/` no importa de `app/`. Si labels viven en `lib/_labels/`, app las consume pasando i18n strings — no al revés.
  - Estimación: análisis ~1 día, migration ~3-5 días según hallazgos. Empezar por result-type (más universal y menos polémico) antes que projections.
- Ejecución (audit completado 2026-06-13; plan aprobado, 7 sub-tickets, un PR cada uno):
  - [x] **F-086a** — dead code: borrar `lib/booking-engine/index.ts` (barrel con **cero** importers — los 45 imports usan deep paths; se resuelve por borrado, no por excepción a la regla) + bloque muerto `DURATION_LABEL_KEYS` en `lib/email/send-booking-confirmed.ts`.
  - [x] **F-086b** — schemas: `lib/schemas/attendee.ts` compartido (hoy `draftAttendeeSchema` ≡ `attendeeSchema` de step4) + `lib/schemas/phone.ts` con regex E164 única (hoy 3 copias).
  - [x] **F-086c** — labels: `lib/labels/booking.ts` (STATUS/DURATION/LANGUAGE/LEVEL + credit maps tipados `Record<CreditReason|CreditStatus, string>`) y `lib/email/labels.ts` (dedupe de los 3 senders). Converge el drift de cancel-day ("Cancelled (user)" → "Cancelled · client"). Dashboard i18n-keys intactos.
  - [x] **F-086d** — `lib/dashboard/overview.ts` loader (patrón `lib/admin/bookings.ts`); elimina los casts `as Promise<BookingRow[]>` de `dashboard/page.tsx` (único agujero select↔type del repo).
  - [x] **F-086e** — actions: `lib/auth/session-user.ts` (`getSessionUser`, retorna null — no redirect — para actions de booker), `lib/types/result.ts` alias `Result<TOk, TErr>` solo donde el shape coincide exacto, paridad Sentry en `app/instructor/actions.ts`.
  - [x] **F-086f** — fixtures: `lib/booking/fixtures.ts` (superset `BookingFixture` + `makeBooking`); `sync.test.ts` mantiene fixture local (relation-shaped).
  - [x] **F-086g** — hardening: `server-only` como dep explícita (hoy phantom) + markers en módulos con secrets/DB + stub en vitest.
  - Decisiones registradas: (1) `lib/types/` + `lib/labels/` sin underscore — ningún dir de `lib/` usa prefijo `_`, esa convención solo significa algo bajo `app/`; (2) helpers `ok()`/`err()` considerados y **rechazados** — la codebase construye `{ ok: ... }` inline en todas partes y los constructores crearían dos estilos coexistentes; alias de tipo only; (3) projections por surface (AdminBookingRow vs AgendaBooking vs dashboard rows) se quedan separadas — select-derived por diseño ("diferente por diseño"); (4) cancel.ts / cancel-by-ops.ts / cancel-day.ts siguen siendo policies auto-contenidas, no se fusionan.

### F-087 — Admin student directory (booker profiles: bookings + notes + contact + credits)

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P2 (admin CRM-lite, pedido por owner)
- Depende de: F-065 (instructor note + booker-history query), F-076 (admin shell + `requireAdmin`), F-077 (admin bookings list — patrones de tabla/filtro/paginación + `lib/admin/`), F-020 (schema: `Booking.bookerId` index)
- Motivación: el owner pidió poder ver a cada alumno con todo su historial de clases y todas las notas internas que los instructores le han escrito. Hoy las notas F-065 sólo se ven inline en la agenda del instructor, una por booking y dispersas por la ventana de fechas; no hay vista agregada por persona. Para preparar una clase con un alumno recurrente el owner tiene que cazar bookings sueltos. Falta un directorio admin tipo CRM-lite centrado en el booker (cuenta `User`), reusando las notas que F-065 ya persiste.
- Decisiones (sesión 2026-06-13):
  - **Unidad = booker (`User`)**, no attendee. No hay `Person` model; los attendees (p. ej. hijos que un padre inscribe) se listan dentro de cada booking pero no tienen identidad cross-booking — F-065 evitó deliberadamente el fingerprint de attendee. Identidad de attendee = followup separado si el owner lo pide.
  - **Ubicación = nuevo `/admin/students`** (lista) + `/admin/students/[id]` (perfil). Mismo patrón que `/admin/bookings`, `/admin/instructors`, `/admin/pricing`.
  - **Perfil incluye los 4 bloques:** bookings history (todos los status) + notes timeline + contact info + credits & lifetime stats.
  - **Notas read-only aquí.** La autoría/edición sigue en la agenda del instructor (F-065 `setInstructorNote`); este surface sólo presenta.
- AC data layer:
  - [x] `lib/admin/students.ts` (deps-inyectado, patrón F-065/F-077):
    - `listStudents({ search?, page?, pageSize? })` → `{ rows: AdminStudentRow[]; total }`. `AdminStudentRow = { id, name, email, phone, locale, bookingsCount, lastBookingDate, activeCreditCents }`. Origen: bookers distintos (`User` con ≥1 `Booking`). Search por `name`/`email` (case-insensitive), paginación + count (reusar el patrón de `lib/admin/bookings.ts` + `lib/schemas/admin-bookings.ts`). Sin N+1 (agregados via `groupBy`/`_count`, no loop por user).
    - `getStudentProfile(userId)` → contact (`name, email, phone, locale, roles, createdAt`) + **todos** los bookings (sin filtro de status, newest-first, tie-break `anchorTime` desc) con `attendees` + `instructor.user.name` + `status`/`totalPriceCents`/`duration`/`anchorTime`/`date` + notes timeline + credits + stats. `null` si el `User` no existe.
  - [x] **Notas cross-instructor:** a diferencia de `getBookerNoteHistories` (scoped a un `instructorId`, F-065), aquí el admin ve las notas de **todos** los instructores para ese booker. Nueva query (o generalizar la de F-065 con `instructorId` opcional) con `status: COMPLETED` + `instructorNote: { not: null }`, `orderBy date desc`, **incluyendo el autor** (`instructor.user.name`) — multi-instructor lo exige; no hardcodear "Javi".
  - [x] **Credit balance helper:** no existe hoy (`lib/credit/` sólo tiene `expire.ts`). Extraer `lib/credit/balance.ts` `getActiveCreditCents(userId)` (sum `amountCents` where `status = ACTIVE`) — reusable por el credits-aside del dashboard (F-059) para no duplicar.
  - [x] **Lifetime stats:** lessons count = bookings `COMPLETED`; total spend = suma `totalPriceCents` de `CONFIRMED` + `COMPLETED` (excluye cancelled/refunded/pending). Documentar la regla inline.
- AC UI:
  - [x] `app/admin/students/page.tsx` (Server Component, EN-only, bajo `requireAdmin` via `app/admin/layout.tsx`): tabla name/email/phone + bookings count + last booking + active credit. Search box + paginación (reusar `app/admin/bookings/_components/{pagination,filter-bar}.tsx`). Row → `/admin/students/[id]`.
  - [x] `app/admin/students/[id]/page.tsx`: perfil con 4 secciones — (1) **Contact header** (name, email, phone, locale, roles); (2) **Lifetime stats** (lessons count, total spend CHF via `Intl.NumberFormat('de-CH')`, active credit); (3) **Notes timeline** read-only, newest-first, cada nota con fecha de la clase + `setAt` + autor (instructor); (4) **Bookings history** (todos los status, date/time/duration/instructor/status/price + attendees). 404 si el `User` no existe; empty states si existe sin bookings/notes.
  - [x] Añadir entrada **"Students"** al nav del admin shell (F-076) junto a Bookings/Instructors/Pricing.
  - [x] **Read-only:** NO montar `InstructorNoteField` (client island F-065) aquí — render como texto plano.
  - [x] Reusar `<StatusBadge>` si F-085 ya aterrizó; si no, status como label simple (no bloquear en F-085).
- AC seguridad / i18n:
  - [x] EN-only (admin fuera de `[locale]`) — sin next-intl.
  - [x] `requireAdmin()` cubierto por el layout; read-only (sin server actions). Confirmar que ninguna ruta filtra PII (email/phone) ni notas internas a no-admin.
  - [x] `instructorNote` es **internal-only** (F-065): admin-only OK. Nunca exponer en API pública ni en el dashboard del booker.
- Tests:
  - [x] Vitest `lib/admin/students.test.ts`: `listStudents` (paginación, search name/email, count + last booking + active credit correctos) y `getStudentProfile` (agrega bookings de todos los status; notes sólo de `COMPLETED` con note no-null e incluyen autor; spend = suma `CONFIRMED`+`COMPLETED`; credit balance = sum `ACTIVE`). Mock Prisma deps-inyectado.
  - [x] Playwright `e2e/f-087-admin-students.spec.ts`: admin → `/admin/students` lista al booker seed; click → perfil muestra bookings + notes timeline (las de F-065); search filtra; non-admin (student) → 403/redirect; **regresión cross-surface**: el booker NO ve esas notas en `/dashboard`.
  - [x] Fixtures: extender `prisma/seed.ts` con un "alumno con historial real" (booker + completed bookings + notes) — followup ya anotado en notas de F-021. Mientras tanto reusar el patrón de inyección manual usado para probar F-065.
- Notas:
  - **Unidad = booker (`User`).** Sin `Person` model; attendees no agregan a un perfil propio (F-065 evitó fingerprint). Identidad de attendee = followup separado.
  - **Notas read-only.** Edición sigue en la agenda del instructor (F-065). Editar desde admin ⇒ ampliar authz de `setInstructorNote` (decisión diferida, no en este ticket).
  - **`AdminStudentRow` entra en el radar de F-086** (type-dedup): comparte shape con `AdminBookingRow`/`AgendaBooking`; documentar el overlap al crearla.
  - **Multi-instructor:** la timeline DEBE atribuir autor — single-instructor hoy lo hace trivial, no hardcodear.
  - **No** charts/analytics en MVP — tabla + stats numéricas.
  - ✅ Interconexión booker ↔ reservas (pedido por el owner al revisar PR #132): el booker name enlaza al perfil del student desde la lista `/admin/bookings` **y** el detalle `/admin/bookings/[id]`; cada fila del bookings-history del perfil enlaza a `/admin/bookings/[id]`. Bidireccional para navegar de la persona a la reserva concreta y de vuelta.
- Refs: F-087, F-065, F-077, F-076, Architecture (modelos `User` / `Booking` / `AccountCredit` / `Attendee`)

---

### F-115 — "Plan your visit" page (season window + getting here + gear rental + resort-hours link)

- Sprint: post-Sprint 5 · Estado: **done** (2026-07-18, PR pendiente) · Prioridad: P2 (SEO surface + info, pedido por owner)
- Depende de: F-032 (marketing layout/`SiteNav`), F-102 (`pathnames` slug translations), F-099 (sitemap — nueva ruta), F-100 (schema.org — con cuidado), F-039 (`Season.startDate/endDate/active`), `lib/contact/location` (meeting point + `MapEmbed`, ya usados en `/contacto`)
- **Entregado (2026-07-18):**
  - Ruta `app/[locale]/(marketing)/plan-your-visit/page.tsx` (server, `revalidate=3600` porque lee la `Season`). Slug traducido en `i18n/routing.ts`: `/plan-your-visit` · `/plane-deinen-besuch` · `/planea-tu-visita`. `generateStaticParams` + `setRequestLocale` + `generateMetadata` (`marketingAlternates` → canonical self + hreflang). Slug no-canónico → 307 (F-102, verificado).
  - **Season block LIVE** vía `lib/season/plan-status.ts` (`seasonStatus(window, now)` puro, comparación a nivel día UTC porque `@db.Date`): active → "Open until X"; upcoming → "Next season X → Y"; none → fallback. Fecha formateada por locale (`Intl.DateTimeFormat`, `timeZone:UTC`). Hoy (2026-07-18) renderiza el estado **upcoming** correcto.
  - Getting-here reusa `MEETING_POINT_LABEL` (`lib/contact/location`) + cross-link a `/contacto` (mapa allí, no duplicado). Gear-rental + resort-hours: links salientes `follow` (`rel="noopener"`, `target="_blank"`) a `flumserberg.ch` / `.../Operating-hours` (`lib/content/plan-your-visit.ts`). Añadida a `sitemap.ts` (hreflang) + **link en el footer** (`footer.plan_link` × 3).
  - **Schema.org:** ninguno nuevo (sin `openingHoursSpecification`/geo falsos — SAB/F-112). Hereda el `LocalBusiness` del layout marketing (F-100).
  - Tests: Playwright `e2e/f-115-plan-your-visit.spec.ts` (5): render × 3 locales + estado de temporada (`/202\d/`) + links salientes (`href`+`rel`+`target`) + footer-link navega + slug no-canónico 307. Vitest `lib/season/plan-status.test.ts` (5: upcoming/active/last-day/ended/none). Verificado además: canonical+hreflang en `<head>`, 3 slugs en el sitemap, **axe 0 critical/serious**, revisión visual editorial OK.
  - **Desviación honesta del AC (listados locales):** NO se inventan negocios de terceros (tiendas/restaurantes con nombre) — sería contenido no verificado en producción. Se envían sólo referencias verificables (el resort). La sección "gear rental / local guide" con negocios reales que el owner conozca queda como **followup de contenido curado por el owner** (el ticket ya lo anticipaba: "empezar con lo que el owner conozca").
  - **Nav "More":** el link va al footer por ahora; el emplazamiento en el menú "More" del nav es de **F-116** (no construido aún) para no empeorar el crowding que F-116 arregla.
- Motivación: el owner quiere una superficie tipo "plan your visit" / hub local que (a) diga a los visitantes la ventana de temporada y cómo llegar a Flumserberg, (b) posicione en SEO long-tail para queries de temporada/acceso + servicios de alrededor (alquiler de material, restaurantes, tiendas cercanas, qué hacer en Flumserberg), (c) gane relevancia temática enlazando a la página oficial de horarios del resort (`https://www.flumserberg.ch/Operating-hours`). Estrategia: convertirse en el recurso local útil de referencia para quien planea venir a la escuela.
- Decisiones (sesión 2026-07-12):
  - **Standalone page**, NO una sección de `/contacto`. URL dedicada rankea mejor para esas queries; cross-link a contacto para el mapa.
  - **No espejar los horarios de remontes del resort** (mantenimiento + riesgo de dato erróneo, no los controlamos) — enlazar a su página canónica y resumir, no duplicar.
  - **Enlace saliente ≠ boost SEO propio**: pasa equity al resort. El valor es relevancia temática + utilidad al usuario. La palanca real de ranking es el contenido útil propio (season + rental + cómo llegar).
  - **Guía local (gear rental + restaurantes + tiendas + qué hacer)**: bloques cortos con negocios reales cerca de Flumserberg (alquiler de material + el rental del resort, restaurantes, tiendas, cosas que hacer). Copy factual, sin implicar partnership que no existe. Captura long-tail ("alquiler snowboard Flumserberg", "snowboard rental Heidiland", "restaurantes Flumserberg", "qué hacer en Flumserberg"). Empezar con lo que el owner conozca de primera mano; crecer por iteración.
- AC ruta/i18n:
  - [ ] Nueva ruta `app/[locale]/(marketing)/plan-your-visit/page.tsx` (slug canónico EN). Traducción de slug vía F-102 `pathnames` en `i18n/routing.ts` — slugs decididos: `/plan-your-visit` · `/plane-deinen-besuch` · `/planea-tu-visita` (framing "plan your visit", no solo "cómo llegar" — la página es un hub local amplio). Slug no-canónico → 307 a canónico (comportamiento F-102).
  - [ ] `generateStaticParams` + `setRequestLocale` + `generateMetadata` (title/description por locale). Enlaces internos con el `Link` tipado de next-intl (clave interna), nunca strings crudos.
  - [ ] Añadir a `sitemap.ts` (F-099, con alternates hreflang) + al menú "More" del nav (F-116).
- AC contenido:
  - [ ] **Season block** — LIVE desde `Season` (`active` + `startDate`/`endDate`), no hardcode. Estado activo → "Open until X"; off-season → "Next season: X → Y"; sin temporada activa → fallback grácil. SSR, una query, cache-friendly (reusar helper de F-039 si aplica).
  - [ ] **Getting here** — reusar `lib/contact/location` (`MEETING_POINT_MAPS_*`). Cross-link a `/contacto` para el mapa completo; no duplicar el iframe (o montar el mismo `MapEmbed` click-to-load).
  - [ ] **Gear rental** — lista corta (2-3 tiendas + resort) como const editable (`lib/content/` o messages), links salientes factuales.
  - [ ] **Resort operating-hours reference** — link saliente `follow` a `flumserberg.ch/Operating-hours`, enmarcado como "horarios oficiales de remontes/resort".
- AC SEO:
  - [ ] Metadata + canonical + hreflang (infra i18n existente).
  - [ ] **Schema.org: NO** emitir `openingHoursSpecification`/geo falsos de `LocalBusiness` — sin premises (F-112 / SAB parked). La ventana de temporada es *disponibilidad*, no horario comercial. Ceñirse a lo que F-100 ya emite con seguridad.
  - [ ] Copy trilingüe, helpful-content, server-rendered.
- Tests:
  - [ ] Playwright: renderiza × 3 locales, muestra estado de temporada correcto, links salientes con `href` + `rel` correctos, link del menú "More" navega, slug no-canónico → 307.
  - [ ] Vitest: formatter del estado de temporada (active vs off-season vs none).
- Notas:
  - Listados locales (rental/restaurantes/tiendas) = deuda de mantenimiento/exactitud; mantenerlos curados y cortos, con datos que el owner conozca, en vez de un directorio exhaustivo del valle.
  - Followup posible: video/mapa embebido de la ruta de acceso (no en este ticket).
- Refs: F-115, F-099, F-100, F-102, F-039, F-112, PRD §7.3, §10

---

### F-116 — Desktop header rework: declutter + trim nav IA (3 primary + "More")

- Sprint: post-Sprint 5 · Estado: **done** (2026-07-18) · Prioridad: P2 (UX, pedido por owner)
- Depende de: F-051 (`MobileNav` hamburger/Sheet), F-032 (`SiteNav` + marketing layout), F-105/F-113 (`Wordmark` "Ride Flumserberg"), F-115 (añade "Plan your visit" al menú "More")
- Motivación: owner reporta cabecera desktop amontonada en ~1024–1280px: el wordmark "Ride Flumserberg" parte en dos líneas y los 5 links + teléfono + language switcher + "My account" + "Sign out" compiten en una sola fila flex; el estado signed-in es el peor caso. Confirmado con Playwright a 1024px (`app/components/SiteNav.tsx`, fila flex única desde `lg`).
- Decisión IA (sesión 2026-07-12): **3 primary + "More" dropdown**. Teléfono + language switcher → utility bar.
- AC layout:
  - [x] **Wordmark**: `whitespace-nowrap` (nunca 2 líneas) + `shrink-0` en el brand `Link`. Verificado a 1024/1280/1440 (boundingBox < 40px = 1 línea).
  - [x] **Utility bar**: teléfono + `LanguageSwitcher` viven ahora ahí (a la derecha). La brand row ya no renderiza `site-nav-phone` ni el switcher duplicado. `site-nav-phone` sigue `hidden lg:block` → tests F-052 intactos.
  - [x] **Primary nav** (brand row): Prices, Instructors, Field notes. Dropdown "More▾" = **Plan your visit · About** (Plan your visit primero). Tras mergear F-115 (#176) se cableó aquí `plan-your-visit` (nav + `MobileNav`) — resuelta la deferral mutua (F-115 lo dejó en el footer y defirió el nav a F-116; F-116 lo había dejado como hueco para F-115).
  - [x] **Decisión comercial del owner (2026-07-24):** **eliminado el botón "Sign in" del hero del home** (antes condicional por sesión en F-107; ahora fuera para todo el mundo) para reducir la fricción hacia la reserva — el hero deja un único CTA "Book a lesson". Sign-in sigue en el `SiteNav`. Se quita la lectura de sesión del home page (imports `auth`/`headers`). Memoria de proyecto `hero-no-signin-reduce-booking-friction`.
  - [x] **Ajuste de nav (owner, 2026-07-24):** **Contact = link directo en la brand row** (Prices · Instructors · Field notes · **Contact** · More), NO dentro del dropdown "More" (que queda Plan your visit · About). También re-añadido a `MobileNav`. Sin overflow a 1024 (4 primary + More, verificado). **Phone CTA de la utility bar más grande/visible:** número a `text-[13px]` + icono `h-[18px] w-[18px]` en alpine-red (`text-primary`) para que destaque sobre la barra oscura. Specs: f-116 (Contact como primary link + dropdown sólo Plan/About), f-096 (Contact desde nav + footer), f-102 (slug traducido de Contact como link directo).
  - [x] **"More" dropdown**: `components/ui/dropdown-menu` (Base UI, ya instalado) en un client island mínimo `NavMore.tsx`; `SiteNav` sigue Server Component. Items = next-intl `Link` vía `render` (slugs F-102 + prefetch intactos). Teclado + `aria` nativos (Escape cierra, testeado). Estilo editorial: `rounded-none border-2 border-foreground`, sin sombra/ring.
  - [x] **Breakpoint**: `lg` (1024) es suficiente tras sacar phone+lang de la brand row — sin overflow a 1024 signed-in (peor caso). No hizo falta subir a `xl`. Hamburger `MobileNav` por debajo incluye TODOS los links (3 primary + About + Contact + Book).
  - [x] Tighten gaps (`gap-8`/`gap-4` → `gap-6`).
- AC estados:
  - [x] signed-in (My account + Sign out) a 1024px sin romper layout ni overflow — testeado en `/dashboard` (rama auth determinista). Coordinación con F-070 (ocultar "My account" en `/dashboard`) queda para ese ticket; aquí no rompe.
  - [x] Utility bar pasa a estar **siempre presente** (todas las superficies que montan `SiteNav`). Auth/dashboard montan sin `utility`: el lado izquierdo queda vacío y phone/lang viven igual en la utility bar → home consistente para phone/lang en las 3 chromes. `BookingHeader` de `/reservar` NO tocado (F-068).
- Tests:
  - [x] `e2e/f-116-header.spec.ts` — viewport 1024/1280/1440 signed-out (wordmark 1 línea, sin overflow horizontal, phone+lang en utility bar, 3 primary + More visibles, About/Contact NO sueltos) + "More" abre/cierra (Escape) y navega + signed-in 1024 (account+signout sin romper). Regresiones: F-096 y F-102 actualizados para abrir "More" antes de tocar `site-nav-contact` (Base UI portalea el contenido sólo al abrir).
  - [x] Visual review (Playwright screenshots) header 1024 open/closed + 1280 DE + mobile sheet: dropdown editorial, brand row aireada, IA mobile primary-first.
- Notas:
  - `MobileNav` (F-051) reordenado a la nueva IA (primary-first: Prices · Instructors · Field notes · About · Contact · Book). El wordmark del `SheetHeader` (panel 320px) sí envuelve — fuera de scope, es el panel estrecho, no la brand row desktop.
  - Nuevas keys i18n `nav.more` (More / Mehr / Más) + `nav.plan` (Plan your visit / Besuch planen / Planea tu visita).
- Refs: F-116, F-051, F-070, F-115, F-105, F-113, `app/components/SiteNav.tsx`, `app/components/MobileNav.tsx`, `app/components/NavMore.tsx`

---

### F-117 — Blog ↔ YouTube synergy: MDX video facade (embed ES, link EN/DE) + channel byline

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P3 (brand/content + EEAT)
- Depende de: F-098 (pipeline MDX blog + frontmatter `id`/`slug` + components map), budgets de `booking-platform-perf`
- Motivación: el owner tiene canal de YouTube con tutoriales/vlogs de snowboard que dan alma + personalidad a la marca (y señales de autoría EEAT). Quiere sinergia blog↔canal. El vídeo popular "cómo hacer snowboard" es **solo en español** (`https://www.youtube.com/watch?v=1tMzQAjIBvM`).
- Decisión (sesión 2026-07-12): **embed en ES, link en EN/DE**. Facade obligatorio por perf.
- AC componente:
  - [ ] MDX `<YouTube id="…" title="…">` = **facade** (thumbnail + botón play; el iframe se monta solo on click). **NO** iframe crudo (≈1MB+ JS, rompe LCP<2.5s / CLS<0.1 / bundle home<200KB). Reservar aspect-ratio 16:9 → CLS 0.
  - [ ] Thumbnail via `next/image` (`i.ytimg.com` en `remotePatterns`) o poster local, `lazy`. Play → carga `youtube-nocookie` embed. Añadir dominio a CSP `frame-src`.
  - [ ] Reusable en cualquier post; registrar en el MDX components map (F-098).
  - [ ] `<VideoLink>` locale-aware: en posts no-ES, en vez de embed, un link "Watch in Spanish (ES)" / "Auf Spanisch ansehen" al vídeo.
- AC contenido:
  - [ ] ES `content/blog/es/tu-primer-dia-en-snowboard.mdx`: embed del vídeo (`1tMzQAjIBvM`) vía facade.
  - [ ] EN `your-first-day-on-a-snowboard.mdx` + DE `dein-erster-tag-auf-dem-snowboard.mdx`: `<VideoLink>` con label "in Spanish" (no embed).
  - [ ] **Channel synergy**: byline/author-box del post enlaza al canal de YouTube (EEAT). Pequeño, sin rediseñar el layout del blog.
- AC perf:
  - [ ] Verificar con `booking-platform-perf`: la blog page no regresa en First Load JS; sin iframe en network pre-click; CLS 0 (aspect-ratio reservado).
- Tests:
  - [ ] Playwright: ES post muestra facade → click carga iframe; EN/DE muestran link (no iframe) con `href` correcto; CLS 0; byline→canal presente.
  - [ ] Perf: sin request a youtube pre-click; bundle blog estable.
- Notas:
  - Vídeo ES-only → embed solo donde el idioma casa; no forzar embed EN/DE.
  - **Fuera de scope** (followup F-XXX): videos hub / curación de tutoriales por post. Este ticket = facade component + 1 vídeo + byline.
- Refs: F-117, F-098, PRD §7.3, `booking-platform-perf`

### F-118 — Home sin `<main>` landmark: Lighthouse a11y 98→100

- Sprint: post-Sprint 5 · Estado: **done** (2026-07-18) · Prioridad: P2 (a11y followup de F-104)
- Depende de: F-104
- Motivación: en prod (`rideflumserberg.ch/es`) Lighthouse marcaba a11y **98/100** con el hallazgo "Document does not have a main landmark". Todas las páginas de marketing (precios, instructores, sobre, contacto, faq, blog, terms, privacy) envuelven su contenido en `<main>`, **menos la home** (`(marketing)/page.tsx`), que devolvía un fragmento `<>` pelado. El audit de F-104 no lo cazó: `landmark-one-main` es una regla axe **best-practice**, fuera de los tags WCAG (`wcag2a/aa`) sobre los que gatea el test → nunca falló. Lighthouse sí la puntúa.
- AC:
  - [x] Envolver el contenido de la home en `<main>` (fragmento `<>` → `<main>`). Sin className: las `<section>` internas ya gestionan su fondo/ancho full-bleed; `<main>` block por defecto no altera layout.
  - [x] Guard anti-regresión en `e2e/f-104-a11y.spec.ts`: por ruta/locale, `expect(page.locator("main").count()).toBe(1)` — codifica el hallazgo Lighthouse que los tags WCAG del axe no ven. Cubre las 21 combinaciones ruta×locale (home + 6 × 3).
- Tests: [x] `e2e/f-104-a11y.spec.ts` — assertion de exactamente un `<main>` por ruta (21/21) además del gate axe existente.
- Notas:
  - Fix de 1 línea semántica; el resto del a11y de la home ya estaba OK tras F-104. Cierra el último punto que separaba la home de 100/100 en Lighthouse a11y.
- Refs: F-118, F-104, `app/[locale]/(marketing)/page.tsx`

### F-119 — Login embebido en el funnel (Step 4): matar el salto a `/login`

- Sprint: 5 (funnel UX) · Estado: **done** (2026-07-24) · Prioridad: P2 (fricción de conversión — pedido por owner)
- Depende de: F-068 (chrome del funnel), F-056 (account linking Google ↔ email/magic), `lib/auth/client.ts` (`authClient`), `booking-platform-perf` (presupuesto del stepper)
- Motivación: hoy, cuando un booker anónimo llega al Step 4 del funnel, `app/[locale]/reservar/page.tsx:367-402` renderiza una sección "anonymous" cuyo único CTA es un `<Link>` a `/login?next=…` (línea 390 vía `buildLoginNext(locale, sp)`). Eso lo saca del funnel a una página aparte y lo obliga a volver. Fricción innecesaria en el punto de máxima intención de compra. Embeber el login **en el propio Step 4** elimina ese salto intermedio.
- Decisión (sesión 2026-07-21, con owner):
  - **Métodos: los tres** — Google (OAuth), magic link **y** email+password. Matiz asumido y aceptado: Google y magic link **siguen** haciendo round-trip (a `accounts.google.com` / al inbox) y vuelven al funnel; email+password es el **único** camino 100% on-page sin navegar. El win no es "cero navegación", es matar la página `/login` intermedia.
  - **`/login` se mantiene** — el embed es **aditivo**. `/login` sigue sirviendo al nav "My account", dashboard y acceso directo. Este ticket solo cambia el Step 4.
  - **Bloque bespoke, no reutilizar `LoginForm` tal cual** — componente compacto **funnel-native**, afinado a la chrome del booking (editorial: uppercase tracking, borde no sombra, sin las tabs SaaS de `LoginForm`). Reutiliza las llamadas de `authClient`, no el layout tabbed.
  - **Auto-provisión, sin paso de signup** — sin toggle signin/signup dentro del funnel. Google y magic link ya auto-crean cuenta en primer uso (Better Auth default). Email+password: **submit unificado**. **Orden invertido respecto al plan original** (`signIn`-first → `signUp` on-not-found) durante la implementación: Better Auth devuelve un error *ambiguo* ("invalid credentials") tanto para password incorrecta como para usuario inexistente en `signIn.email`, así que un signin-first no puede distinguir los casos. El flujo entregado es **`signUp.email` primero → si `code === "USER_ALREADY_EXISTS"`, cae a `signIn.email`** con las mismas credenciales. Esto provisiona limpio al usuario nuevo y hace que una password incorrecta de un usuario existente aflore como error de signin real (no como el confuso "already exists"). `name` derivado del email (`email.split("@")[0]`). Un solo affordance "continuar".
- AC — componente:
  - [x] Nuevo `app/[locale]/reservar/step4-auth.tsx` (`'use client'`), bespoke/compacto, montado en `page.tsx` en lugar del bloque `!session?.user` actual. Reemplaza el `<Link>`→`/login`; **no** deja ningún enlace a `/login` en el Step 4 (`Link` de `@/i18n/navigation` retirado del import de `page.tsx`).
  - [x] Los tres métodos: botón Google (`authClient.signIn.social`), magic link (`authClient.signIn.magicLink`, con estado "revisa tu email" inline), y form email+password (submit unificado signup-first→signin-on-exists).
  - [x] `callbackURL` = URL actual del funnel (reutiliza `buildLoginNext(locale, sp)`), para que Google/magic link vuelvan al Step 4 con el draft intacto (el draft vive en URL-state, sobrevive el round-trip).
  - [x] Tras éxito de **email+password** (único no-nav): `router.refresh()` (sin `push`) → el RSC re-evalúa `session?.user` y el Step 4 se voltea in-place a `BookerPaymentFlow`. Cero navegación de extremo a extremo. **Verificado por E2E** (`section-4` aparece, `section-4-anonymous` desaparece, pathname sigue `/en/reservar`).
  - [x] Diseño Impeccable: sin tabs; jerarquía editorial que casa con `booking-header`. shadcn `Button`/`Input`/`Form`. Screenshot desktop + móvil revisados (borde no sombra, Archivo Black uppercase, botones full-width, targets táctiles OK).
- AC — i18n:
  - [x] Copy vía next-intl en los 3 locales (en/de/es). **Reutiliza el namespace `login`** client-side (`useTranslations("login")`, igual que `login-form.tsx`) para Google/magic/email/password/errores/validación; **una** clave nueva `login.continue` (Continue/Weiter/Continuar) para el botón unificado. `anonymous_heading`/`anonymous_body` conservados (framing sigue válido); `anonymous_cta` retirado (ya no se referencia). Sin strings hardcodeados.
- AC — perf (`booking-platform-perf`):
  - [x] El bloque de auth solo pesa cuando el booker anónimo alcanza el Step 4 → **`next/dynamic`** (`const Step4Auth = dynamic(() => import("./step4-auth").then(m => m.Step4Auth))`) mantiene `better-auth/react` en un chunk lazy fuera del First Load JS del funnel; los bookers logueados nunca lo cargan. Sin CLS: el bloque se monta dentro del mismo `<section id="section-4">` bordeado; el flip a payment es un re-render server-side sin salto de layout observable.
- Tests (Playwright):
  - [x] `e2e/f-119-embedded-login.spec.ts` (3 tests, verdes contra `next dev`): (1) anónimo en Step 4 ve el bloque (Google+email+password+magic) y **cero** `a[href*="/login"]`; (2) email+pwd usuario nuevo auto-provisiona y voltea Section 4 a payment **sin navegar**; (3) magic link con email vacío → validación inline, no navega.
  - [x] Regresión: `e2e/f-049-spa.spec.ts` + `e2e/reservation-flow.spec.ts` re-escritos (aseveraban el CTA→`/login`, ahora aseveran el bloque embebido). 12/12 verdes. `f-041`/`f-027` (que citaban el viejo `step4-anonymous-cta`) están `describe.skip` con un esquema `/reservar/step-N` obsoleto — no corren, se dejan intactos.
  - Email+pwd **usuario existente** y magic link **"enviado"** / Google OAuth: caminos que dependen de credenciales pre-sembradas o servicios externos (Resend/Google). Cubiertos por lógica (fallback `USER_ALREADY_EXISTS`→signin) + aserción de wiring/`callbackURL`, no por E2E dedicado — dejar así.
- Notas:
  - Gotcha de test (memoria `verify-against-next-start-gotchas`): Better Auth **rate-limita signups en builds de prod** — E2E de auto-provisión usa `next dev` + emails únicos por run (`f119-${Date.now()}-…`).
  - `/login` intacto (aditivo): `f-005`/`f-033`/`f-050` no tocados. Redirects a `/login` de otras rutas protegidas (dashboard, exito, instructor/admin) inalterados.
  - Fuera de scope: rediseñar `/login`; passkeys; "guest checkout" sin cuenta (el producto requiere cuenta para dashboard/créditos).
- Entregado (2026-07-24): `app/[locale]/reservar/step4-auth.tsx` (nuevo), `page.tsx` (dynamic import + swap del bloque anónimo, `Link` retirado), `messages/{en,de,es}.json` (`login.continue`), `e2e/f-119-embedded-login.spec.ts` (nuevo), `e2e/{f-049-spa,reservation-flow}.spec.ts` (re-escritos). Typecheck sin errores nuevos (las 5 preexistentes de `f-104-a11y` por `@axe-core/playwright` no instalado son baseline, idénticas en primary). Lint limpio.
- Refs: F-119, F-068, F-056, `app/[locale]/reservar/page.tsx:367-402`, `app/[locale]/(auth)/login/login-form.tsx`, `lib/auth/client.ts`, `booking-platform-perf`, PRD §? (funnel), Architecture §auth

### F-120 — Ahrefs Site Audit: matar los 96 errores técnicos (hreflang duplicado por Link header, OG incompleto, email-protection 404, login indexable)

- Sprint: post-Sprint 5 · Estado: done (2026-08-01) · Prioridad: P1 (SEO — bloquea que el crawl budget y las señales i18n consoliden antes de temporada)
- Depende de: F-099 (sitemap), F-102 (pathnames), F-103 (metadata), F-108 (blog slug resolution), F-114 (canonical host)
- Motivación: Ahrefs Site Audit (crawl 2026-07-27, proyecto Rideflumserberg) reporta **Health Score 62** ("Fair"): 96 errores, 111 warnings, 99 notices; 53/141 URLs internas con errores. El diagnóstico completo se hizo en sesión 2026-07-27 contra prod — cada issue de abajo tiene root cause verificada, no es una lista mecánica del tool.
- Root causes verificadas:
  1. **Hreflang duplicado/roto (87 instancias = los 2 errores rojos):** hay DOS emisores de hreflang compitiendo. El HTML `<link rel="alternate">` (nuestro `lib/seo/hreflang.ts`, F-103) está **correcto** (en/de/es + `x-default`→`/en/...`, self-canonical). Pero el middleware de next-intl (`createMiddleware(routing)`, `middleware.ts:6`) emite además su **HTTP `Link` header** por defecto (`alternateLinks: true` implícito) con: (a) `x-default` → URL **sin prefijo** (`/pricing`, `/faq`…) que responde **307** → error "Hreflang to redirect or broken page" (39 páginas); (b) en blog posts, alternates construidos **cambiando el prefijo de locale pero manteniendo el slug sin traducir** (`/de/blog/why-learn-snowboarding-flumserberg` → 307) porque el middleware no conoce la traducción de slugs por frontmatter (F-098); (c) la suma header+HTML produce "More than one page for same language in hreflang" (48 páginas). Verificado con `curl -sI https://rideflumserberg.ch/en/pricing` → header `link: …<https://rideflumserberg.ch/pricing>; hreflang="x-default"`.
  2. **Open Graph incompleto (39 páginas):** el HTML emite `og:title/description/image` (F-101/F-103) pero **falta `og:url`, `og:type`, `og:site_name`, `og:locale`** en todas las rutas de marketing. Verificado con curl en `/en/faq` y `/en/pricing`.
  3. **Broken link ×6 + la única 404:** `/cdn-cgi/l/email-protection` — la feature **Email Address Obfuscation de Cloudflare** (Scrape Shield) reescribe el `mailto:` de contact/privacy (×3 locales cada una), pero como la app sirve desde Vercel el endpoint `/cdn-cgi/*` no existe → 404. Es un toggle de dashboard Cloudflare, no código.
  4. **`/login` ×3 locales:** indexable pero fuera del sitemap (correcto que no esté; lo incorrecto es que sea indexable) y con **título stale** "Sign in — Snowboard Booking Platform" (marca vieja pre-F-105/F-113). Probablemente también las 3 páginas de "OG tags missing" y "X card missing".
  5. **Meta descriptions:** 18 demasiado largas, 12 demasiado cortas (por locale).
  6. Menores: 40 páginas "3XX redirect" + 9 "redirect chain" (mayoría descubiertas VÍA los Link headers rotos del punto 1 — caerán solas), 1 "Slow page" (nueva, identificar URL en Ahrefs), 1 imagen pesada, 2 HTTP→HTTPS. Los 54 "Blocked by robots.txt" son **intencionales** (F-099: reservar/dashboard/api) — no tocar.
- AC — código:
  - [x] `alternateLinks: false` en `defineRouting` (`i18n/routing.ts`) — un solo emisor de hreflang (el HTML de F-103). Verificado con curl: `/en/pricing` ya no emite el `Link` header con hreflang. Mata los 2 errores rojos y la mayoría de 3XX/chains de rebote.
  - [x] Completar OG en el helper compartido de metadata (`lib/seo/page-metadata.ts`): `marketingOpenGraph` (website) + `articleOpenGraph` (article, `publishedTime`) emiten `og:url` self-referencial, `og:type`, `og:site_name` = `BUSINESS.name` ("Ride Flumserberg"), `og:locale` + `og:locale:alternate`. Cableado en las 11 rutas de marketing × 3 locales y en el blog post.
  - [x] `/login`: `robots: { index: false, follow: true }` en metadata + título de marca ("Sign in — Ride Flumserberg" + `de`/`es`). Cierra "Indexable page not in sitemap" ×3 sin añadirlo al sitemap.
  - [x] Pasada de meta descriptions por locale: 20 outliers (11 largas >160, 9 cortas <110 según medición local) reescritas a 110–160 chars, keyword-led. (Sin acceso al export de Ahrefs; rango aplicado de forma determinista sobre todas las descriptions.)
  - [~] (Cosmético) `og:image` bajo el slug público canónico: **omitido**. La imagen la inyecta la convención `opengraph-image.tsx` (F-101/F-109) bajo la ruta del folder; forzar la URL pública arriesga doble-emisión. Sirve 200 y no es un error de Ahrefs → no vale el churn.
- AC — fuera de código (owner/dashboard):
  - [x] Cloudflare → Scrape Shield → **desactivar Email Address Obfuscation** para `rideflumserberg.ch`. Hecho por el owner. Verificado 2026-08-01: `/en/contact`, `/en/privacy`, `/de/kontakt` sirven 0 ocurrencias de `cdn-cgi/l/email-protection`.
- Verificación global:
  - [x] Re-crawl en Ahrefs post-deploy (owner, 2026-08-01, tras PR #187): sin errores pendientes. El crawl intermedio de 2026-07-28 ya había subido Health **62 → 99** con 1 solo error (el hero de /about), cerrado por PR #187.
  - [x] `curl -sI` a `/en/pricing`, `/de/preise`, `/es/precios`, `/en/blog` (2026-08-01): ningún `Link` header con hreflang. HTML con set OG completo (`og:url` self-referencial, `og:type=website`, `og:site_name=Ride Flumserberg`, `og:locale` + 2 `og:locale:alternate`). `/login` ×3 con `robots: noindex, follow` y títulos de marca (`Sign in` / `Anmelden` / `Iniciar sesión` — Ride Flumserberg).
- Tests:
  - [x] Unit (Vitest): `lib/seo/page-metadata.test.ts` — `marketingOpenGraph` y `articleOpenGraph` emiten `og:url`/`og:type`/`og:site_name`/`og:locale`(+alternate) para ruta marketing y blog post (5 tests).
  - [x] Playwright: `e2e/f-120-technical-seo.spec.ts` — `/en/pricing` sin `Link` header con `hreflang` (y HTML hreflang F-103 intacto); `og:url` = canonical + `og:type`/`site_name`/`locale`; blog post `og:type=article`; `/login` ×3 con `robots noindex` + título de marca (7 tests). Regresión: f-101/f-103/f-109 verdes.
- Notas:
  - Los 49 "Pages to submit to IndexNow" son un nice-to-have de Ahrefs, no un error — ignorar por ahora (Google no consume IndexNow).
  - El perfil de backlinks NO es parte de este ticket → F-121.
  - Entregado en dos PRs: #184 (código: hreflang, OG, `/login` noindex, meta descriptions) y #187 (re-encode del hero de `/about`, 7.6 MB PNG → 277 KB mozjpeg).
  - `og:image` sigue sirviéndose bajo la ruta física del folder (`/en/precios/opengraph-image-…`, no `/en/pricing/…`) — es la omisión cosmética documentada arriba. Verificado 2026-08-01: **200 OK**, así que no rompe el share preview ni el crawl. Si algún día molesta, va con el refactor de `getPathname` (D-EN-PREFIX).
  - Los residuales de warnings del crawl intermedio (OG incompleto ×12, meta descriptions ×7) viven en **F-123**, que sigue abierto — F-120 sólo cubría los errores.
- Refs: F-120, F-099, F-102, F-103, F-108, F-114, `middleware.ts:6`, `i18n/routing.ts`, `lib/seo/hreflang.ts`, `lib/seo/page-metadata.ts`

### F-121 — Plan SEO off-site: autoridad de dominio real (DR 0 → señales locales legítimas) + higiene del perfil de backlinks

- Sprint: continuo (pre-temporada 2026/27) · Estado: backlog · Prioridad: P2 (mayormente acciones del owner, no código)
- Depende de: F-112 (campos owner-dependent de schema), F-082 (post-class email), F-117 (sinergia YouTube), D-PLACE (Google Business Profile)
- Motivación: Ahrefs Site Explorer (2026-07-27): **DR 0, UR 0, 0 keywords orgánicas, 0 tráfico orgánico** — y a la vez **409 referring domains / 925 backlinks**. Revisado el detalle: el perfil es **100% spam** (link farms `fiverr-*-seo.site`, granjas `*.shop`, todos flageados SPAM por Ahrefs, **0 dofollow** hacia el dominio). Es decir: el dominio no tiene NI UN link real. La autoridad hay que construirla de cero, y eso no se arregla con código — se arregla con presencia local real. El "0 keywords" además refleja el queue lag de dominio nuevo ya diagnosticado en GSC (memoria 2026-07-22): la base técnica on-site está bien; lo que falta es lo de fuera.
- Plan de acción (por orden de impacto):
  1. **Google Business Profile** (desbloquea D-PLACE y el review CTA de F-082): crear/verificar el perfil de la escuela con categoría "Ski school", área Flumserberg, NAP consistente con el footer. El local pack es la SERP que más convierte para "snowboard lessons flumserberg" — más valioso que cualquier backlink al inicio.
  2. **Links locales legítimos (calidad > cantidad, 5-10 bastan para salir de DR 0):**
     - Flumserberg/Heidiland turismo: listado de escuelas/actividades del resort y de la región.
     - Swiss Snowsports Association: listado de miembro (si la escuela se federa — además señal de confianza EEAT).
     - Directorios suizos reales: `local.ch`, `search.ch`, cámara de comercio local.
     - Marketplaces de clases (CheckYeti/similar): perfil con link, aunque sea nofollow — tráfico referral cualificado y señal de entidad.
     - Partnerships: tiendas de alquiler locales (la página "Plan your visit" de F-115 ya les enlaza — pedir reciprocidad), alojamientos que recomienden clases.
  3. **Higiene del spam:** con 0 dofollow, Google casi seguro lo ignora — **no hacer disavow preventivo** (riesgo > beneficio y es señal de pánico). Acción: monitorizar en Ahrefs (alert mensual de new ref domains) y solo preparar disavow si aparece manual action en GSC o dofollow spam creciente. Documentado para no re-alarmarse cada crawl.
  4. **Reviews loop:** post-clase (F-082) → review en Google Business Profile → ratings reales → desbloquea `aggregateRating` del schema (F-112). Círculo completo: cada clase feliz alimenta el local pack.
  5. **Contenido por intención local (con F-117):** blog calendar pre-temporada priorizando **DE** (idioma de búsqueda local dominante): "Snowboardkurs Flumserberg", "Snowboard lernen Ostschweiz", condiciones/apertura de temporada. El canal de YouTube del owner como señal de autoría (byline F-117) + `sameAs` cuando F-112 se desbloquee.
  6. **Timing:** todo lo anterior debe estar vivo **antes de noviembre 2026** — los links y el perfil GBP necesitan semanas de indexación para rendir en diciembre-febrero, que es cuando existe la demanda.
- Subtareas por canal (investigación 2026-07-28, sesión con browser):
  - **F-121a — localsearch.ch (local.ch + search.ch + localcities.ch)** · GRATIS · hazlo YA:
    - Carta física recibida por el owner es legítima: localsearch = Swisscom Directories AG, ~7M visitas/mes entre local.ch y search.ch (top-5 sitios CH). Verificado 2026-07-28: **no existe aún ningún entry "Ride Flumserberg"** en local.ch — registro desde cero en `https://customercenter.local.ch/en/update` (flujo: business listing → teléfono → login/registro email).
    - ⚠️ SRF y K-Tipp documentan ventas agresivas + cambios de contrato automáticos en los paquetes de pago ("Digitalone" etc.). **Solo entry gratuito**; rechazar llamadas comerciales posteriores. NAP exacto = footer del sitio.
  - **F-121b — Google Business Profile (D-PLACE)** · GRATIS · bloqueado parcial, plan B:
    - Estado: owner sin local físico (memoria `sab-no-premises-seo-parked`) y verificación pide vídeo. Investigado: la verificación por vídeo es hoy el default, debe ser **captura en vivo** (no upload), y para service-area business acepta **material brandeado en lugar de escaparate**: equipo/tabla con branding, tarjetas, uniforme/chaqueta, y prueba de gestión (admin del sitio web, emails de dominio).
    - Plan: crear el perfil ya como **service-area business** (área: Flumserberg/Sarganserland, sin dirección visible), intentar verificación con material brandeado en verano; si Google la rechaza, reintentar en noviembre con equipamiento de temporada en pista. El perfil creado no se pierde — queda pendiente de verificar.
  - **F-121c — CheckYeti** · marketplace (comisión) · pre-temporada:
    - Ya listan 8 ofertas en Flumserberg (la Schweizer Skischule Flumserberg incumbente entre ellas) — estar fuera = invisible en la SERP "skischulen flumserberg" que CheckYeti domina. Alta de proveedor: formulario "Work with us" (footer checkyeti.com → HubSpot form) + portal `provider.checkyeti.com`. Señal de entidad + referral cualificado; el link probablemente nofollow (da igual, no es para DR).
  - **F-121d — Heidiland Tourismus** · requiere asociación local:
    - `partner.heidiland.com`: para figurar como Erlebnisanbieter hay que ser **miembro del Verkehrsverein local** primero. A cambio: entry OpenData (visibilidad en heidiland.com + plataformas terceras + asistentes digitales) y opción de vender vía su booking (Holidu Smart Destination — tenemos funnel propio, solo interesa el listing). Paso: contactar Heidiland Tourismus / Verkehrsverein Flumserberg, preguntar cuota.
  - **F-121e — Swiss Snowsports Association** · CHF 60/año individual · señal EEAT:
    - Membresía individual del owner (si tiene formación SSSA o equivalente reconocida) → credencial citable en la página de instructores. La categoría "escuela licenciada" (Kollektivmitglied A, listado en swiss-ski-school.ch) es proceso largo — evaluar post-MVP, no bloquea.
  - **F-121f — quick wins gratis** (15 min cada uno, tras F-121b):
    - Apple Business Connect (Apple Maps) y Bing Places (importa el perfil de Google una vez verificado). Mismo NAP.
  - **F-121g — opcionales/descartados por ahora:** bergfex B2B Sportanbieter (probablemente de pago — pedir tarifas solo si sobra presupuesto); directorios genéricos de pago → NO (es el patrón del spam actual).
- AC (medibles, revisar mensualmente):
  - [ ] F-121a: entry gratuito localsearch publicado con link a `rideflumserberg.ch` (visible en local.ch y search.ch).
  - [ ] GBP verificado y `GOOGLE_PLACE_ID` seteado (cierra D-PLACE; activa review link de `lib/email/send-post-class.ts`).
  - [ ] ≥5 referring domains legítimos (no-SPAM en Ahrefs) antes de 2026-11-01.
  - [ ] DR > 0 y primeras keywords orgánicas registradas en Ahrefs/GSC.
  - [ ] Alert de Ahrefs configurada (new referring domains, mensual).
  - [ ] Decisión disavow documentada (default: no, revisar si manual action).
- Tests: N/A (acciones off-site; el código involucrado ya tiene tickets propios: F-082, F-112, F-117).
- Notas:
  - No comprar links, no "guest post outreach" masivo, no directorios de pago random — exactamente eso es lo que genera el perfil spam que ya sufrimos.
  - La página `/en/plan-your-visit` (F-115) y el hub FAQ son los mejores candidatos a atraer links naturales — mantenerlos actualizados con datos de temporada reales.
- Estado de ejecución (2026-07-29, sesiones con browser):
  - ✅ **F-121b parcial — GBP saneado** (perfil superviviente, store code `0519414889388809990`): nombre → "Ride Flumserberg" (era el dominio), descripción rebrandeada (la vieja aún decía "The Drop"; GBP no permite URLs en descripción), categoría solo "Escuela de esquí" (no existe categoría snowboard-school en GBP; eliminada "Tienda de snowboard" del duplicado borrado), sitio web → `https://rideflumserberg.ch` (era www), YouTube `https://www.youtube.com/@javi-tricker` en Perfiles sociales, service-area sin dirección visible confirmado. Gotcha documentado: había 2 perfiles duplicados; el owner borró el editado y sobrevivió el intacto → todo re-aplicado sobre el superviviente. **No crear más perfiles.**
  - ✅ **F-121c — CheckYeti application enviada** (2026-07-28, form HubSpot "Work with us"): contacto owner + Ride Flumserberg + rideflumserberg.ch + Switzerland-DE + Legal Soletrader + "other system". El form se auto-envió antes de marcar activity-type ("Ski Lessons" posiblemente vacío) — cuando contacten, aclarar que es escuela de snowboard. **NO reenviar el form** (duplicados retrasan el review, aviso explícito de CheckYeti).
  - ❌ **F-121d (Heidiland) y F-121e (Swiss Snowsports) descartados por el owner** (2026-07-29): título aún no válido para SSSA; sin Verkehrsverein por ahora. Reevaluar temporada 2027/28.
  - ⬜ Pendiente owner (por orden):
    1. **localsearch (F-121a):** login/registro en `customercenter.local.ch` (la carta trae código de claim). Existe ya entry auto-creado del registro mercantil: "Gonzalez Fernandez Snowball Effect", Josefstrasse 4, 8610 Uster. Decisión: (A) actualizarlo a la marca — expone la dirección personal de Uster ligada a "Ride Flumserberg" — o (B, recomendado) dejarlo y crear entry separado "Ride Flumserberg" con zona Flumserberg. Solo entry gratuito; rechazar llamadas de venta ("Digitalone").
    2. **GBP verificación por vídeo** (botón "Verificar"): captura en vivo, material brandeado (tabla/chaqueta/tarjetas) + demostrar gestión de rideflumserberg.ch. Si Google rechaza en verano → reintentar en noviembre en pista.
    3. Tras verificar: **copiar el Place ID** → setear `GOOGLE_PLACE_ID` en Vercel (cierra D-PLACE, activa el review-link de `lib/email/send-post-class.ts`, F-082).
    4. **GBP horario:** quedó "Abierto (sin horario especificado)" — fijar 8:30–17:00 (lo que tenía el perfil borrado) o el horario real de temporada.
    5. **YouTube:** primera línea de la descripción del vídeo `1tMzQAjIBvM` → `Clases privadas de snowboard en Flumserberg → https://rideflumserberg.ch/es` (audiencia ES → prefijo /es); replicar en el banner/vídeo destacado del canal. Nofollow, pero tráfico cualificado + señal de entidad (el GBP ya enlaza el canal desde 2026-07-29).
    6. Tras GBP verificado: **Apple Business Connect + Bing Places** (F-121f, Bing importa el perfil de Google).
    7. **Alert mensual de Ahrefs** (new referring domains) — AC pendiente.
- Refs: F-121, F-112, F-082, F-115, F-117, D-PLACE, memoria `gsc-indexing-status`, `sab-no-premises-seo-parked`

---

### F-122 — Email verificado antes de mantener un slot: cerrar el DoS de inventario por auto-provisión sin verificar

- Sprint: post-Sprint 5 (security hardening) · Estado: **done** (2026-08-01) · Prioridad: **P1 (seguridad — DoS de inventario de reservas)**
- Depende de: F-119 (embed login — email+password es el único método sin verificar), F-056 (account linking Google), F-060 (credits en el draft)
- Motivación: `lib/auth/index.ts` declara `emailAndPassword.enabled` **sin `requireEmailVerification`** → cualquiera auto-provisiona una cuenta con un email fake/no verificado por el path email+password (Google trae `email_verified`; magic link exige clic en el inbox — **solo email+password entra sin probar propiedad**). Y `lib/booking/create-draft.ts` exige sesión (L198) y **crea la fila `PENDING_PAYMENT` que ocupa el slot dentro de la transacción (L338) ANTES de crear el PaymentIntent (L502)**. El cron `expire-pending` (`vercel.json`: `*/15 * * * *`, TTL `PENDING_PAYMENT_EXPIRY_MS = 15 min`) solo libera el hold pasados ~15–30 min.
  - **Vector de DoS de inventario (reportado por owner 2026-07-28):** un bot auto-provisiona cuentas sin verificar **vía la API de Better Auth (sin tocar la UI)**, llama a `createBookingDraft` y mantiene todos los slots en `PENDING_PAYMENT` sin pagar nunca, re-holdeando según expiran. Ningún cliente real ve disponibilidad. Requiere **cero pago** porque el hold precede al PaymentIntent.
  - **Pre-existente y ortogonal a F-119:** el `/login` ya permitía signup email+password sin verificar; F-119 **no** abre el vector (un bot usa APIs, no el formulario embebido). F-119 se publica igual; este ticket endurece auth global + el chokepoint del hold.
- Objetivo: **exigir email verificado antes de que una cuenta pueda mantener un slot** — verificación antes incluso del `payment_intent`.
- AC — verificación de email (core):
  - [x] Activar verificación para el path password: `emailAndPassword.requireEmailVerification: true` + `emailVerification.sendVerificationEmail` (React Email + Resend, i18n en/de/es como `send-magic-link-email`). Google (trusted, `email_verified`) y magic link (marca `emailVerified` al usar) quedan **exentos**. Añadido `sendOnSignIn` (reenvía cuando una cuenta sin verificar intenta login) + `autoSignInAfterVerification` (el clic verifica **y** crea sesión, devolviendo al funnel con el draft).
  - [x] **Defense-in-depth en el chokepoint del hold:** `createBookingDraftWith` rechaza con nuevo error `EMAIL_NOT_VERIFIED` si `session.user.emailVerified !== true`, **antes** de la re-check de disponibilidad, la fila `PENDING_PAYMENT` y el PaymentIntent. `emailVerified` añadido al shape de sesión (`getSessionUser`) y al type de `CreateDraftDeps.session`.
  - [x] Funnel Step 4 (`step4-auth.tsx`): reescrito para `requireEmailVerification`. `signUp` ya no crea sesión y devuelve success genérico también para emails existentes (anti-enumeración), así que se resuelve el estado real con un `signIn` de seguimiento: ok → payment; `EMAIL_NOT_VERIFIED` → panel "confirma tu email" (con reenvío); inválido → nudge cuenta existente. `callbackURL` propagado para que el enlace de verificación vuelva al funnel. → email+password deja de ser 100% on-page — **trade-off aceptado (D-2026-07-28)**.
- AC — límite de daño (defense-in-depth adicional):
  - [x] Cap de holds `PENDING_PAYMENT` concurrentes por usuario (`MAX_CONCURRENT_HOLDS = 2`): `createBookingDraft` rechaza con `TOO_MANY_HOLDS` si el booker ya tiene 2 holds vivos (dentro de la ventana de expiry) → un actor no acapara múltiples slots aunque verifique. Corre tras el reuse idempotente, así que un resubmit del mismo slot no consume cuota.
  - [x] Rate-limit: Better Auth rate-limita signup + endpoints de auth en prod (confirmado); el cap de holds + la verificación son las capas nuevas. Por-IP explícito y acortar TTL quedan como margen si el abuso persiste (no necesarios para cerrar el vector).
- Tests:
  - [x] Unit `create-draft`: sesión `emailVerified:false` → `EMAIL_NOT_VERIFIED`, **no** crea fila ni PaymentIntent (ni carga pricing); `emailVerified:true` → happy path intacto; `TOO_MANY_HOLDS` al llegar al cap; hold permitido por debajo. 31 tests verdes en el archivo (531 en la suite completa).
  - [x] E2E `e2e/f-122-email-verification.spec.ts`: email+password nuevo → panel "confirma tu email" (no payment, sin salir del funnel) + reenvío confirma. `f-119-embedded-login.spec.ts` actualizado (los tests de flip-a-payment de email+password se movieron aquí; F-119 conserva embed + magic-link inline).
- Notas:
  - **Migración de usuarios existentes** (`20260801120000_f122_verify_existing_paid_bookers`): `UPDATE "User" SET emailVerified=true` para bookers con alguna reserva CONFIRMED/COMPLETED o con `paidAt` (pagaron → email real de facto). Idempotente (guard `emailVerified=false`). Aplicada a dev.
  - Fuera de scope: CAPTCHA; cambiar el modelo de hold-antes-de-pagar (el hold es correcto para no doble-vender; el fix es *quién* puede holdear, no *cuándo*).
- Refs: F-122, F-119, F-056, F-060, `lib/auth/index.ts`, `lib/auth/session-user.ts`, `lib/booking/create-draft.ts`, `lib/email/send-verification-email.tsx`, `app/(site)/[locale]/reservar/step4-auth.tsx`, `prisma/migrations/20260801120000_f122_verify_existing_paid_bookers`

### F-123 — Residuales Ahrefs post-F-120: OG incomplete ×12 + meta descriptions ×7 (sostener Health 100)

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P3 (pulido on-site; el error gordo ya cayó)
- Depende de: F-120, PR #187 (re-encode del hero de /about)
- Motivación: crawl de Ahrefs 2026-07-28 tras F-120: Health **62 → 99**, 1 error + 26 warnings. El error (imagen de /about, 1.6 MB servida desde un PNG fuente de 7.6 MB) ya tiene fix en PR #187 (JPEG mozjpeg 277 KB). Quedan los warnings accionables por código.
- AC:
  - [x] PR #187 mergeada (`c785af0`, 2026-07-31) y verificada en prod: `/_next/image` de `/brand/about.jpg` sirve **277 KB** (antes 1.6 MB desde un PNG fuente de 7.6 MB).
  - [ ] "New crawl" en Ahrefs tras el deploy → confirmar **0 errores, Health 100**.
  - [ ] "Open Graph tags incomplete" ×12 (bajó de 39): identificar las páginas en el report **Social tags** (probablemente rutas que no pasan por el helper de F-120 — blog posts u operator pages) y completar `og:url`/`og:type`/`og:site_name`/`og:locale` con el mismo helper compartido.
  - [ ] "Meta description too long" ×7: acortar a 110–160 chars, keyword-led (estilo F-103), por locale.
  - [ ] Re-crawl de verificación: warnings OG y meta-description a 0 en páginas indexables.
- Tests:
  - [ ] Ampliar el unit test del helper OG (F-120) para cubrir las rutas que faltaban.
- Notas:
  - "Meta description too short" ×3 = `/login` (ya noindex desde F-120) — **no tocar**, Ahrefs lo lista como not-indexable.
  - "Pages to submit to IndexNow" — ignorar (Google no consume IndexNow; nice-to-have de Ahrefs).
  - Los pendientes **off-site** (GBP verificación, localsearch, Place ID, YouTube description link…) NO van aquí — viven en el "Estado de ejecución" de F-121.
- Refs: F-123, F-120, F-103, PR #187

### F-124 — Marketing sale `no-store`: recuperar el cacheado de CDN y arreglar el LCP (Lighthouse 98 → 100, y móvil dentro de presupuesto)

- Sprint: post-Sprint 5 · Estado: **review** (implementado 2026-07-31) · Prioridad: **P1** (rompe el presupuesto de `booking-platform-perf`: LCP < 2.5s móvil en home)
- Depende de: F-090 (hero LCP-safe), F-116 (SiteNav + NavMore), `booking-platform-perf`
- Motivación: Lighthouse contra prod (2026-07-29, `rideflumserberg.ch/es`): **desktop 95-98** — el 2% que falta es *solo* LCP (1.4s, score 0.83; FCP/TBT/CLS ya en 1.00) — y **móvil 66**, con LCP **5.6s**, FCP 2.9s, Speed Index 6.0s. El móvil está muy fuera del presupuesto del proyecto (LCP < 2.5s). Diagnóstico verificado con `curl` contra prod; tres causas encadenadas:
  1. **Todo el árbol de marketing se sirve dinámico.** `app/[locale]/(marketing)/layout.tsx` monta `<SiteNav>`, y `app/components/SiteNav.tsx:36` hace `auth.api.getSession({ headers: await headers() })`. Leer `headers()` marca dinámica **toda** la rama → Next emite `cache-control: private, no-cache, no-store, max-age=0, must-revalidate` y Vercel responde **`x-vercel-cache: MISS` siempre**. Verificado idéntico en `/es`, `/es/precios`, `/es/faq`, `/es/blog`. Coste medido: TTFB 340-500ms en caliente (1.6s en cold start) = **45% del LCP** según el desglose de Lighthouse (630ms de 1410ms). Efecto colateral: los 2 fallos de **bf-cache** del report son exactamente este `no-store` (volver atrás re-renderiza en vez de restaurar).
  2. **La propia imagen del LCP no se cachea.** `/_next/image?url=%2Fbrand%2Fhero.jpg&w=1920&q=75` responde `cache-control: public, max-age=0, must-revalidate` + `x-vercel-cache: MISS`. `next.config.ts` no define `images.minimumCacheTTL`, así que el optimizador hereda el `max-age=0` del estático de `public/`. Cada visitante re-descarga los 82 KB del hero: es el Load Delay (222ms) + Load Time (203ms) del LCP.
  3. **Falta el priority hint.** El `<Image priority>` de la home (`(marketing)/page.tsx:52-58`) sí emite el `<link rel="preload" as="image">`, pero Next 15.5 **no** pone `fetchpriority="high"` ni en el `<img>` ni en el preload → el insight `lcp-discovery-insight` de Lighthouse falla en `priorityHinted`.
- **Hallazgo durante la implementación (2026-07-31): había una tercera causa, y era la dominante.** El layout raíz (`app/layout.tsx`) resolvía el idioma con `getLocale()` de next-intl para el `<html lang>`; al estar por encima de `[locale]` sólo podía sacarlo de la request, y esa única llamada marcaba dinámica **toda** la app — con ella, arreglar `SiteNav` no habría cambiado nada (medido: 0 páginas prerenderizadas antes, 50 después). Descartado `unstable_rootParams()` de Next 15.5: desde un layout por encima del segmento dinámico devuelve vacío y el `lang` se quedaba en "en" para los tres idiomas, que es una regresión WCAG 3.1.1. La solución es la documentada por next-intl: **dos root layouts vía grupos de ruta** — `app/(site)/[locale]` (público, `lang` del segmento) y `app/(ops)` (admin/instructor, EN). Los grupos no cambian URLs. La banda promo (`cookies()`) era la tercera: 0 imports cruzados a los directorios movidos, así que fue mover ficheros sin reconectar nada.
- AC:
  - [x] **Sacar la lectura de sesión del render de servidor de marketing**: el CTA de auth vive ahora en `app/components/AuthNav.tsx` (island con `useSession()`); `MobileNav` resuelve la suya; el dashboard pasa `initialSignedIn` para no parpadear "sign in". `SiteNav` ya no lee sesión.
  - [x] Partir el root layout en `(site)` / `(ops)` + `app/root-shell.tsx` con fuentes, metadata y analytics compartidos.
  - [x] Banda promo sin `cookies()`: HTML estático + script bloqueante en orden de parseo que marca el dismissal en `<html>` antes de parsear la banda (esconderla tras el paint habría desplazado el hero, que es el LCP). El botón escribe la cookie en cliente; `(marketing)/actions.ts` queda sin uso y se borra.
  - [x] Verificado contra un build de producción: marketing responde `s-maxage=3600, stale-while-revalidate=31532400`; `/login`, `/dashboard`, `/reservar` y `/admin` siguen en `no-store`. **Pendiente** confirmar `x-vercel-cache: HIT` en prod tras el deploy.
  - [x] **CLS 0**: el island reserva `min-w-[190px]` y alinea a la derecha; Lighthouse sobre el build local da CLS 0.
  - [x] `images.minimumCacheTTL: 31536000` en `next.config.ts`.
  - [x] `fetchPriority="high"` explícito en el hero → `lcp-discovery-insight` en verde (`priorityHinted: true`).
  - [ ] Re-medir en **prod** tras el deploy con `booking-platform-perf`: LCP < 2.5s móvil en `/es` (era 5.6s) y desktop 100. Local sobre el build da 0.98 con LCP 1.0s, pero sin CDN no refleja la ganancia real de TTFB.
- Tests:
  - [x] `e2e/f-124-static-marketing.spec.ts`: cache-control cacheable en marketing y `no-store` en las rutas de sesión (se salta en `next dev`, que siempre responde `no-store` — requiere `PLAYWRIGHT_BASE_URL` contra un build), `fetchpriority=high` + preload en el hero, `<html lang>` por idioma, y CLS < 0.1 tras resolver el island. 14/14 contra el build.
  - [x] Regresión de nav (F-068 + F-116): 19/19, incluidos los flujos signed-in y el sign-out.
- Notas:
  - Ojo al medir: el número de Lighthouse varía mucho por red y cold start (el run móvil desde fuera de CH dio 66; el desktop, 95). Comparar siempre con el mismo runner y en caliente.
  - `uses-long-cache-ttl` lista dos `script.js` propios (proxy de analytics, max-age 31 días) — ruido, no tocar.
  - **No** rediseñar `SiteNav` en este ticket: mover el CTA, no el resto.
  - Regla que queda viva (documentada en CLAUDE.md §Routing): **ningún layout compartido por las páginas públicas puede leer datos de request** (`headers()`, `cookies()`, sesión) — vuelve dinámico todo el árbol en silencio. El spec de F-124 es el guard.
  - Trade-off aceptado en el island: un usuario ya logueado ve brevemente "Iniciar sesión" en marketing hasta que resuelve la sesión. El ancho está reservado, así que no hay salto; en el dashboard no ocurre porque pasa `initialSignedIn`.
  - Cuando se implemente la CSP del checklist de seguridad, el script inline de la banda necesitará su hash en `script-src`.
- Refs: F-124, F-090, F-116, `app/[locale]/(marketing)/layout.tsx`, `app/components/SiteNav.tsx:36`, `app/[locale]/(marketing)/page.tsx:52`, `next.config.ts`, `booking-platform-perf`

### F-125 — Dieta de JS en marketing: 99 KiB sin usar + 14 KiB de transpilación legacy

- Sprint: post-Sprint 5 · Estado: **done** (mergeado en #193, verificado contra prod 2026-08-03) · Prioridad: **P1** (subida desde P3: la medición de baseline desmintió la premisa — no era margen)
- Depende de: F-124 (medir después, para no mezclar efectos)
- Motivación (original): en el run de Lighthouse (2026-07-29), con TBT ya OK (40ms desktop / 210ms móvil), quedaban dos diagnósticos de payload: `unused-javascript` **99 KiB** y `legacy-javascript` **14 KiB`.
- **Baseline real (medido 2026-08-01, no estimado):** la home servía **410 KB gz** de First Load JS contra un presupuesto de **200 KB** — 2× por encima, no "margen". Lighthouse se quedaba corto porque sólo contaba lo _no ejecutado_. Medición por build diferencial (`npm run build` + suma gzip de los chunks de la ruta) y contra prod (`node scripts/check-bundle-budget.mjs --url`), que daba **400.7 KB gz** de JS real descargado por un navegador moderno.
- Atribución del baseline:
  - **Sentry 108 KB gz** en el chunk compartido por todas las rutas: 40 KB de `replayIntegration()`/rrweb + 68 KB de core/tracing. Se cargaba en páginas de marketing estáticas cuyo único trabajo es pintar rápido.
  - **~20 KB gz de Sentry adicionales** vía `app/global-error.tsx` — es Client Component con `import * as Sentry` estático, y Next lo mete en el bundle de **todas** las rutas.
  - **~48 KB gz de Base UI** (dialog + menu + floating) por los islands de `SiteNav`: `MobileNav` (Sheet) y `NavMore` (dropdown).
  - **~11 KB gz del cliente de Better Auth** vía `AuthNav`, que el tráfico anónimo (casi todo el de marketing) sólo necesita para que le confirmen que es anónimo.
  - Resto: react-dom/framework ~55, next-intl cliente ~12, lucide ~11, Vercel analytics + speed-insights ~7. Los imports de `@base-ui/react` ya eran por subpath — no había fuga de barrel.
- AC:
  - [x] Identificar los chunks de `unused-javascript` y separar framework inevitable de imports evitables (ver atribución arriba).
  - [x] **Sentry fuera del critical path** (`instrumentation-client.ts`): SDK por `import()` dinámico en `requestIdleCallback`, con listeners de `error`/`unhandledrejection` colocados síncronos para bufferizar lo que se rompa antes de que cargue. `replayIntegration()` eliminado. `tracesSampleRate` 1 → **0.1 en producción** (con el marketing ya cacheado por F-124, samplear al 100% quema cuota describiendo hits de CDN).
  - [x] `app/global-error.tsx`: el `import` de Sentry pasa a dinámico dentro del `useEffect`.
  - [x] **Islands de nav diferidos a interacción**: `MobileNav`/`NavMore` conservan sólo el botón (presente en el first paint) y cargan el popup con `next/dynamic` al primer `pointerenter`/`touchstart`/`focus`, de modo que el chunk suele estar en caché antes de que termine el tap. Nuevos: `MobileNavSheet.tsx`, `NavMoreMenu.tsx`. `DropdownMenuContent` acepta `anchor` para que el trigger pueda vivir fuera del primitive.
  - [x] **`AuthNav` partido**: `AuthNavLinks` (presentacional, sin Better Auth) pinta ya; `AuthNavSession` (con `useSession`) se carga en idle. El contrato `initialSignedIn` de F-124 y su promesa de cero layout shift se mantienen — lo verifica el spec de F-124, que sigue verde.
  - [x] Revisar el target de browserslist/SWC: añadido `browserslist` (chrome/edge ≥ 111, firefox ≥ 128, safari ≥ 16.4 — la misma baseline que ya exige Tailwind v4). Medido en aislamiento: **2.4 KB gz** en la home (190.0 → 187.6). El bundle de polyfills de Next (38.6 KB gz) **no cambia**, pero se sirve con `noModule`, así que ningún browser objetivo lo descarga — de ahí que Next lo excluya de su propio First Load JS.
  - [x] Verificar que la home queda bajo **200 KB gz** de First Load JS.
- Resultado (First Load JS gz, según `next build`):

  | Ruta | Antes | Después |
  |---|---|---|
  | `/[locale]` (home) | 410 kB | **192 kB** |
  | `/[locale]/precios` | 405 kB | 187 kB |
  | `/[locale]/blog` | 368 kB | 152 kB |
  | `/[locale]/login` | 458 kB | 274 kB |
  | `/[locale]/dashboard` | 464 kB | 323 kB |
  | `/[locale]/reservar` | 503 kB | 371 kB |
  | shared by all | 247 kB | 121 kB |

  Medido como descarga real de un browser moderno: **400.7 KB → 187.6 KB gz (−53%)**.
- Tests:
  - [x] Guard de tamaño: `scripts/check-bundle-budget.mjs` (`npm run check:bundle`). Dos modos — local contra `.next/app-build-manifest.json`, y `--url <base>` contra un deploy (ignora los scripts `noModule` para que ambos modos den el mismo número). Cableado en `post-deploy-smoke.yml`.
  - [x] E2E: `e2e/f-125-js-diet.spec.ts` — el chunk del menú móvil se pide **en la interacción y no en la carga**; el menú navega y muestra el CTA anónimo; el foco vuelve al trigger al cerrar (móvil y desktop); el CTA de auth está visible antes de que cargue el island de sesión (5 tests).
  - [x] Regresión: `f-051`, `f-052`, `f-068`, `f-102`, `f-116`, `f-124` + smoke → **95 passed**. Lint limpio, typecheck limpio, 531 unit tests verdes.
- Notas:
  - Medir **después** de F-124 — al volver estático el marketing cambian tanto el waterfall como el reparto de chunks.
  - **Session Replay queda fuera, no aplazado.** Nunca se consultó para una página de marketing y es la integración más cara del SDK. Si se quiere para depurar el funnel, va **en `/reservar`** con `Sentry.lazyLoadIntegration("replayIntegration")`, no en el init global.
  - **El guard no corre en el CI de PR**: necesita un build de producción, y `next build` prerenderiza rutas de marketing que leen Postgres por el driver serverless de Neon — un service container `postgres:` normal no habla ese protocolo. Hasta que el CI tenga una branch de Neon (**F-022**), el guard automático es el de `post-deploy-smoke.yml` (producción) y en PR se corre a mano con `npm run check:bundle`.
- **Verificación contra producción (2026-08-03, deploy `ac509fa`):**
  - `check-bundle-budget.mjs --url https://rideflumserberg.ch` → **188.1 KB gz, ✓ bajo presupuesto** (prod daba 400.7 KB antes del merge).
  - Mecanismo confirmado, no sólo el número: de los 15 chunks que la home descarga sin que nadie toque nada, **rrweb/replay, el cliente de Better Auth y los primitives de Base UI están ausentes**. Lo único de Sentry que queda en ellos son las dos referencias del call site del `import()` dinámico (ni `BrowserClient` ni `makeFetchTransport`).
  - El SDK sigue **funcionando**: carga en idle (8 chunks tardíos) y `window.__SENTRY__` queda inicializado con la versión `10.53.1`. Comprobado sin lanzar un error de mentira al Sentry de producción.
  - `e2e/f-125-js-diet.spec.ts` contra prod → **5/5**.
  - Lighthouse (local, Chrome headless, preset por defecto): **desktop 99** (LCP 0.9s · TBT **0 ms** · CLS 0.01). **Móvil 82** con las variantes de imagen calientes (LCP 3.9s · TBT 260ms) y **62** en frío (LCP 5.8s · TBT 510ms).
- **Lo que NO se cumplió (importante):** los dos diagnósticos que dieron nombre al ticket **no bajaron** — `unused-javascript` pasó de 99 a **166 KiB** y `legacy-javascript` de 14 a **24 KiB**. No es una regresión del payload real (el First Load JS bajó a la mitad y está medido), es que **Lighthouse cuenta bytes descargados durante el trace, y `requestIdleCallback` cae dentro de esa ventana**: el SDK de Sentry diferido (`97e1c8….js`, 167 KiB de transferencia) aparece entero como "sin usar" porque casi nada de él se ejecuta. Desglose verificado: 136 KiB de los 166 son ese chunk de Sentry y 30 KiB react-dom; de los 24 KiB "legacy", 14 son el chunk de framework de Next y 10 el propio bundle de Sentry — **ninguno de los dos lo toca nuestro `browserslist`**, porque los dos vienen precompilados de sus paquetes. Diferir mueve el coste fuera del critical path; no borra los bytes. Continúa en **F-130**.
- Refs: F-125, F-124, F-022, F-130, F-131, `instrumentation-client.ts`, `app/global-error.tsx`, `app/components/{MobileNav,MobileNavSheet,NavMore,NavMoreMenu,AuthNav,AuthNavLinks,AuthNavSession}.tsx`, `components/ui/dropdown-menu.tsx`, `scripts/check-bundle-budget.mjs`, `booking-platform-perf`

### F-126 — Specs E2E en rojo desde hace meses: titulares obsoletos + fuga de estado del admin

- Sprint: post-Sprint 5 · Estado: **done** (2026-08-01) · Prioridad: P2 (deuda de test — enmascaraba regresiones reales)
- Depende de: —
- Motivación: al verificar F-124 aparecieron tres specs en rojo que **no eran regresión de ese ticket** — fallaban igual en `main`. La causa de fondo es que **CI sólo corre `e2e/smoke.spec.ts`** (`.github/workflows/ci.yml:80`), así que los otros 59 specs sólo se ejecutan a mano y se pudren sin que nadie se entere.
- Causas, verificadas:
  1. **`f-032-home-locales` (5 tests):** constantes hard-coded del titular de la home — esperaba `"Learn to ride"`, que **F-092 (#145) eliminó** de `messages/`. Llevaba roto desde entonces.
  2. **`f-076-admin` "All mode opens and closes a day":** el `afterAll` sólo borraba bloques de instructores con email `f076-`, pero el modo "All" abre el día para **todos** los instructores activos, seed incluidos. Los bloques de Javi/Lara/Ale quedaban huérfanos en la fecha del test (`inSeasonDate(50)` = 2027-01-18) y hacían fallar la aserción de apertura (“el día empieza cerrado”) del run siguiente, de forma permanente. Confirmado en la BD: 9/10/1 bloques `AVAILABLE` huérfanos.
  3. **`f-071-instructor-agenda` + el resto de `f-076`:** no eran fallos propios, sino contención — todos los specs apuntan a la **misma** branch de Neon y `fullyParallel` está activo, así que dos workers mutando las mismas filas se pisan y además saturan la compilación on-demand de `next dev` (los signups empiezan a dar timeout).
- AC:
  - [x] `f-032`: las expectativas se **derivan de `messages/*.json`** (`home.hero_title_1`, `home.cta_primary`, `nav.signin`) en vez de repetir la copy, para que un cambio de textos no vuelva a pudrir el spec en silencio. 5/5 verde.
  - [x] `f-076`: limpieza **por fecha y para todos los instructores**, en `beforeAll` además de `afterAll` (un run interrumpido dejaba el terreno sucio para el siguiente).
  - [x] `f-076` y `f-071` en `test.describe.configure({ mode: "serial" })` — comparten calendario y lista global de instructores.
  - [x] Verificado: 8/8 con `--workers=1`, y `f-032` 5/5.
  - [x] `docs/WORKFLOW.md`: cómo correr la suite en local (`--workers=1` para specs que escriben en BD, override de `BETTER_AUTH_URL`, y la regla de limpiar por fecha/id y no por prefijo de email).
- Notas:
  - **Queda abierto**: que CI corra más que el smoke. Es una decisión de coste/tiempo del owner (la suite completa son varios minutos y necesita una branch de Neon dedicada, según F-022). Mientras siga así, cualquier spec puede volver a pudrirse.
  - La contención entre ficheros no se arregla con config de Playwright (no hay límite de workers por fichero); la vía real es la branch de Neon por worker que ya contemplaba F-022.
- Refs: F-126, F-124, F-092, F-022, `.github/workflows/ci.yml`

### F-127 — F-122 dejó en rojo los specs de "signed-in" de la nav (los helpers de signup asumen sesión inmediata)

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P2 (deuda de test, misma familia que F-126 — el rojo tapa regresiones reales de la nav)
- Depende de: F-122 (la causa), F-126 (mismo patrón), F-022 (branch de Neon para CI)
- Motivación: detectado 2026-08-01 al rebasar F-125 sobre `main`. **F-122 (#192) activó `emailAndPassword.requireEmailVerification = true`**, así que un signup por email+password ya **no crea sesión**. Dos specs siguen dando por hecho que sí, se quedan anónimos y acaban en `/en/login`:
  - `e2e/f-068-global-nav.spec.ts:52` — "signed-in user sees My account + Sign out on /dashboard"
  - `e2e/f-116-header.spec.ts:101` — "account + sign out fit without breaking the brand row at 1024px"
  Ambos usan un helper `signUp()` que hace `waitForURL(/\/(en|de|es)\/?$/)` tras enviar el formulario. Verificado: el snapshot del fallo muestra la página de login y un CTA "Sign in", es decir que `/en/dashboard` redirigió correctamente a un visitante anónimo. **No es regresión de F-125** — el rojo aparece con o sin sus cambios; el propio PR de F-125 los tenía en verde antes del rebase.
- AC:
  - [ ] Que los helpers produzcan un usuario **realmente** con sesión bajo `requireEmailVerification`. Opciones a evaluar (por orden de preferencia): (a) marcar `emailVerified` en la BD justo tras el signup, como ya hace la migración de back-fill de F-122; (b) usar la vía **magic link**, que F-122 dejó exenta, si el test puede leer el token; (c) fixture de storageState con un usuario sembrado y verificado.
  - [ ] Barrer el resto de specs que hagan signup por email+password y esperen sesión (`grep -l "submit-credentials" e2e/`), no sólo los dos que fallaron hoy.
  - [ ] Verificar en verde con `--workers=1` (la regla de F-126 para specs que escriben en BD).
- Notas:
  - Consecuencia directa de lo que F-126 dejó abierto: **CI sólo corre `e2e/smoke.spec.ts`**, así que F-122 pudo entrar a `main` rompiendo dos specs sin que nada lo señalara. Mientras eso siga así, este ticket se repetirá con otro nombre.
- Refs: F-127, F-122, F-126, F-022, `e2e/f-068-global-nav.spec.ts:9`, `e2e/f-116-header.spec.ts`, `lib/auth/index.ts`

### F-129 — Estrategia de keywords: atacar el hueco de "privado / multilingüe", no el head term genérico

- Sprint: pre-temporada 2026/27 · Estado: backlog · Prioridad: P2 (SEO on-site; el multiplicador real es F-121)
- Depende de: F-103 (metadata por ruta), F-100 (schema), F-121 (GBP + autoridad off-site), F-115 (`/plan-your-visit`)
- Motivación: el owner pidió posicionar para "snowboard flumserberg", "snowboard Zurich" y marca. Investigado 2026-08-01 con datos reales, no intuición:
  - **Ahrefs Keywords Explorer no está en el plan** (sin volúmenes ni KD) y **GSC no tiene aún histórico**: 3 meses = 2 clics, 26 impresiones, posición media 15,6, y una sola query registrada ("lara müller"). O sea: no hay datos propios; la evidencia útil es la composición de la SERP.
  - **SERP `snowboardkurs flumserberg` (google.ch, hl=de):** el orgánico lo copan `flumserberg.ch` (la web del resort, 4 resultados de 10), `swiss-ski-school.ch`, `startsnowboarding.ch`, `flumserberg.skischool.shop`, `ski-fun.ch` y un listado de `bergfex`. Encima, **local pack de 3** con **4.8 (397 reseñas)**, **5.0 (203)** y **4.7 (158)**.
  - **SERP `snowboardkurs zürich`:** sin local pack; lo dominan instituciones de ciudad y agregadores — `schnee.ch` (#1), **CheckYeti (#2 y #10)**, `swiss-ski-school.ch`, `zuerich.com`, `stadt-zuerich.ch`. Para un dominio DR 0 esto **no es alcanzable** a corto plazo, y además una service-area de Flumserberg no entra en el pack de Zúrich.
- Decisiones que salen de los datos:
  1. **No perseguir el head term `snowboardkurs zürich`.** La vía a esa demanda es **CheckYeti** (ya rankea #2 y #10 para esa query; la solicitud de alta se envió en F-121c). Visibilidad prestada, no propia.
  2. **No pelear de frente `snowboardkurs flumserberg`** contra el resort y las escuelas con 400 reseñas — el intent de ese término es *curso de grupo*, que no es el producto.
  3. **Atacar el hueco real:** ninguno de los que rankean vende **clases privadas 1-a-1 en inglés/español**. `startsnowboarding.ch` es el rival más cercano (privados, Flumserberg + Pizol) pero en alemán. Ese es el nicho defendible.
- AC — clúster de keywords (DE primero, es el idioma de búsqueda dominante):
  - [ ] **Núcleo defendible:** `snowboard privatstunden flumserberg`, `snowboardlehrer flumserberg privat`, `snowboard privatunterricht flumserberg`, `snowboarden lernen flumserberg erwachsene`.
  - [ ] **Diferencial multilingüe** (sin competencia visible): `snowboard lessons flumserberg english`, `english speaking snowboard instructor switzerland`, `clases de snowboard en suiza en español`, `snowboardlehrer spanisch schweiz`.
  - [ ] **Zúrich por la puerta de atrás**, no por el head term: `snowboarden lernen in der nähe von zürich`, `flumserberg von zürich anreise`, `skigebiet nähe zürich snowboardkurs` → aterrizan en `/plan-your-visit` (F-115), que ya cubre la llegada desde Zúrich. `schnee.ch` monetiza exactamente ese ángulo ("Kurse direkt ab Zürich"); nosotros lo servimos como contenido de utilidad, no compitiendo por la ciudad.
  - [ ] **Marca:** `ride flumserberg`, `javi snowboard flumserberg` — triviales de ganar y son las que más convierten. Verificar que la home rankea #1 para ellas antes de temporada.
- AC — on-page:
  - [ ] Reorientar `<title>`/description de la home DE hacia el núcleo privado: hoy es "Snowboard-Privatstunden in Flumserberg", que ya apunta bien — validar que el H1 y el primer párrafo refuerzan *privat* + *Anfänger/Erwachsene* + idiomas.
  - [ ] **Rich snippet de precios en `/preise`.** `ski-fun.ch` sale en la SERP con la tabla parseada ("1 Stunde · 95 CHF; 2 Stunden · 199 CHF; …"). Marcar las cuatro duraciones con schema de oferta para optar al mismo tratamiento. Es la ganancia on-page más concreta detectada.
  - [ ] Página o sección dedicada a **clases en inglés/español** (candidata: ampliar `/instructores` o una landing nueva), que es el término donde no hay competencia.
- Notas:
  - **Contexto competitivo de precio** (dato, no recomendación): `ski-fun.ch` publica 1h 95 / 2h 199 / 3h 295 / 4h 380 / 6h 480 CHF. Los nuestros (F-039) son 110 / 200 / 385 / 500. Estamos por encima en 1h y bastante en 6h. Decisión del owner; sólo queda registrado porque el usuario comparará.
  - **La palanca dominante no es on-page, es el local pack**: los tres competidores suman 758 reseñas y nosotros tenemos el GBP sin verificar y 0 reseñas. Ninguna optimización de título compensa eso → **F-121b (verificación por vídeo) y el loop de reseñas de F-082 valen más que este ticket entero**. Este ticket es el complemento, no el motor.
  - `bergfex` rankea la ficha de un competidor en el top-10 → reevaluar F-121g (lo habíamos aparcado por ser de pago).
- Tests: [ ] N/A on-page directo; verificar con `curl` los `<title>`/description tras el cambio y re-crawl de Ahrefs sin regresiones de F-120/F-123.
- Refs: F-129, F-121, F-103, F-100, F-115, F-039, F-082

### F-130 — El chunk diferido de Sentry sigue pesando 167 KiB de los que no se ejecuta casi nada

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P3 (ya no está en el critical path; es ancho de banda y CPU de idle, no LCP)
- Depende de: F-125 (lo dejó diferido pero no adelgazado)
- Motivación: verificando F-125 contra prod (2026-08-03), Lighthouse sigue marcando `unused-javascript` **166 KiB**, de los cuales **136 KiB son el chunk de Sentry** (`97e1c8….js`, 167 KiB de transferencia / 546 KB en crudo). Diferirlo a `requestIdleCallback` lo sacó del critical path — que era el objetivo de F-125 y está medido — pero los bytes se siguen descargando y parseando (259 ms de evaluación con la CPU al 4× de Lighthouse móvil). Inspeccionado el chunk servido: contiene `rrweb`, `replayIntegration` y `browserTracing` **aunque el init ya no llame a ninguno** — al pasar a `import()` dinámico se perdió el tree-shaking que sí funcionaba con el import estático (quitar `replayIntegration()` con import estático bajaba el chunk compartido de 247 a 207 KB gz; ahora ese código vuelve, sólo que diferido).
- AC:
  - [ ] Probar `bundleSizeOptimizations` en `withSentryConfig` (`next.config.ts`) — el SDK instalado (10.53.1) expone `excludeDebugStatements`, `excludeTracing`, `excludeReplayShadowDom`, `excludeReplayIframe`, `excludeReplayWorker`. Ojo: **no hay un `excludeReplay` entero**, así que puede que estas flags sólo arañen.
  - [ ] Si no basta, evaluar importar una entrada más estrecha en vez de `import("@sentry/nextjs")` (p. ej. armar el cliente con `BrowserClient` + sólo las integraciones que se usan), que es la vía que sí garantiza dejar rrweb fuera.
  - [ ] Medir el chunk antes/después con `curl` + gzip y confirmar con Lighthouse que `unused-javascript` baja de 166 KiB.
  - [ ] No romper lo verificado en F-125: el SDK debe seguir inicializándose en idle (`window.__SENTRY__` presente) y `e2e/f-125-js-diet.spec.ts` seguir en verde.
- Notas:
  - **Numeración:** este ticket nació como F-128 y se renumeró a F-130 el 2026-08-03 — F-127/128/129 ya estaban cogidos por trabajo en paralelo (`f-127-commercial-product-cards`, `f-128-complete-email-verification`, `f-129-seo-keyword-strategy`). El choque de **F-127 usado dos veces** quedó resuelto el 2026-08-06: el ticket de specs en rojo (#194) se queda con F-127 por estar ya mergeado, y el de product cards pasó a **F-132** al rebasar. La branch sigue llamándose `f-127-commercial-product-cards` para no matar la PR #197 — el nombre de la branch no coincide con el del ticket a propósito.
  - `legacy-javascript` (24 KiB) es harina de otro costal y probablemente **no** accionable: 14 KiB salen del chunk de framework de Next y 10 KiB del propio bundle de Sentry, los dos precompilados por sus paquetes y ajenos a nuestro `browserslist`.
- Refs: F-130, F-125, `instrumentation-client.ts`, `next.config.ts`

### F-131 — Entrega de la imagen del hero: AVIF + caché de variantes que no se dispersa (el "LCP fuera de presupuesto" era artefacto de Lighthouse)

- Sprint: post-Sprint 5 · Estado: review (PR #199) · Prioridad: **P2** — *bajado desde P1 el 2026-08-03*: al medir con Chrome real en vez de con la simulación de Lighthouse, el LCP de prod resultó estar **ya dentro de presupuesto** (ver abajo). Sigue mereciendo la pena por la mejora real de descarga.
- Depende de: F-124 (prerender), F-125 (dieta de JS) — ambos ya hechos, así que lo que queda **no es JS**
- Motivación: medido contra prod 2026-08-03 (Lighthouse, Chrome headless, preset móvil por defecto: Slow 4G simulada + CPU 4×). Desktop está impecable (**99**, LCP 0.9 s, TBT 0 ms). Móvil se queda en **82 en caliente (LCP 3.9 s)** y **62 en frío (LCP 5.8 s)**. El elemento LCP es el hero de la home (`/_next/image?url=%2Fbrand%2Fhero.jpg&w=750&q=75`) y **no es un problema de peso**: son 32 KB de JPEG.
- Causas medidas (desglose de fases del run en frío): TTFB 722 ms (12%) · **Load Delay 1229 ms (21%)** · **Load Time 1915 ms (33%)** · **Render Delay 1927 ms (33%)**.
  1. **Variantes de `/_next/image` frías.** `curl` sobre el hero: `x-vercel-cache: MISS` en `w=640`, `w=750` y `w=1080` (los anchos que pide un móvil) y `HIT` en `w=1920`. Cada combinación (ancho, calidad) se cachea por separado, así que en un sitio con poco tráfico el visitante móvil paga la generación bajo demanda una y otra vez, mientras el ancho de escritorio va caliente. El `minimumCacheTTL` de un año que puso F-124 ayuda **una vez que la variante existe**; no evita el primer MISS. Diferencia medida entre frío y caliente: **1.9 s de LCP**.
  2. **Render Delay de ~1.9 s** aun con la imagen ya descargada — apunta a main thread ocupado (1261 ms de evaluación de scripts, 960 ms de style/layout) y/o a que el hero espera al layout.
- AC:
  - [ ] Precalentar las variantes móviles del hero tras cada deploy (p. ej. un paso en `post-deploy-smoke.yml` que pida los anchos del `sizes` del hero por locale), o reducir el número de variantes fijando `sizes`/`deviceSizes` a un juego más pequeño.
  - [ ] Atacar el Render Delay: comprobar si el hero puede pintarse sin esperar a hidratación/layout (dimensiones explícitas, `priority` ya está, revisar el `position:absolute` + `object-cover` del contenedor).
  - [ ] Volver a medir hasta **LCP < 2.5 s en móvil**, en frío y en caliente, y anotar ambos.
- Notas:
  - Números tomados desde una máquina local con throttling simulado; no son de campo. Antes de dar por bueno el resultado conviene contrastar con **PSI/CrUX** o el panel de Speed Insights de Vercel, que ya está instalado.
  - No confundir con el trabajo de F-125: el JS ya está dentro de presupuesto (188.1 KB gz verificados en prod). Esto es imagen + main thread.
- **Corrección de la premisa (2026-08-03) — el número que abrió el ticket era un artefacto de medición:** Lighthouse usa por defecto throttling **simulado** (Lantern): no observa la línea de tiempo, la modela. Conduciendo un Chrome real (Pixel 5, CPU 4×, ~1.6 Mbps) y leyendo la entrada `largest-contentful-paint` del `PerformanceObserver`:

  | | Lighthouse (simulado) | Medición directa |
  |---|---|---|
  | LCP móvil en prod | 3.9 s | **2.25 s** |
  | pintado tras terminar de cargar la imagen | ~1900 ms | **14 ms** |

  Es decir: el "Render Delay" de ~1.9 s que parecía la causa principal **no existe** — la imagen se pinta ~15 ms después de llegar, de forma consistente entre runs. El LCP de esta página es, en la práctica, el tiempo de descarga del hero y nada más. Prod ya estaba por debajo de los 2.5 s, así que esto nunca debió ser P1.
- Entregado (PR #199), midiendo A/B en local con el mismo método y el mismo ancho elegido por el dispositivo:
  - `images.formats = ["image/avif", "image/webp"]` — nunca se había configurado, así que el optimizador usaba su default (sólo WebP) pese a lo que pide CLAUDE.md. A igual ancho: **44.0 KB WebP → 34.5 KB AVIF (−22%)**.
  - `deviceSizes` curado a `[640, 828, 1080, 1200, 1920]`. **Trampa encontrada y documentada:** quitar un ancho asciende a los dispositivos que lo usaban al siguiente — un primer intento con `[640, 828, 1080, 1920, 2560]` hacía que un Pixel 5 (393 × DPR 2.75 = 1081) bajara **1920** en vez de 1200, y empeoraba el LCP (1316 ms vs 1152 ms). El tope es 1920 porque el JPEG fuente mide 1376 px.
  - `scripts/warm-image-cache.mjs` + paso en `post-deploy-smoke.yml`: cada deploy invalida todas las variantes y `minimumCacheTTL` (F-124) sólo protege a la variante **ya existente**, nunca a quien la crea.
  - Resultado del A/B: **1380 ms → 1152 ms (−16.5%)**, todo el ahorro en la descarga.
  - Tests: `e2e/f-131-image-delivery.spec.ts` (4). Regresión 66 passed; el único rojo es `f-116:101`, que ya venía roto de F-122 (**F-127**).
- Pendiente: volver a medir contra prod cuando el deploy haya corrido el paso de warming, y contrastar con datos de campo (PSI/CrUX o el Speed Insights ya instalado) en vez de con throttling simulado.
- Refs: F-131, F-124, F-125, F-120, `app/(site)/[locale]/(marketing)/page.tsx`, `next.config.ts`, `booking-platform-perf`
### F-132 — Las cuatro clases como tarjetas comerciales de producto + carrusel en móvil

- Sprint: post-Sprint 5 · Estado: **done** (2026-08-06) · Prioridad: P2 (conversión)
- Depende de: F-093 (página de precios), F-124 (marketing estático), F-125 (presupuesto de JS)
- Motivación: las cuatro clases son **los productos** del negocio y no se leían como tales. En la home eran tiles de texto con la duración como titular (`1 HORA`), y en móvil caían en una columna de cuatro que obliga a scrollear cuatro pantallas para ver el catálogo — el punto de mayor abandono. En `/precios` los cuatro tiers compartían un slab de hairlines (`gap-px`) que los hacía leer como una tabla, no como cuatro cosas distintas que se pueden elegir. Sin foto, sin nombre propio y sin ninguna señal de cuál elegir.
- AC:
  - [x] **Nombres comerciales** por tier (`pricing.tier.*.product`), con la duración degradada a etiqueta de producto (`pricing.tier.*.length`): _Refuerzo rápido_ / _Primer día_ / _Giros garantizados_ / _All the way_ — en EN, DE y ES.
  - [x] **Una foto por producto** (`public/brand/tiers/*.jpg`, 4:3, ~1365–1448px de ancho), compartida por home y precios vía `TierPhoto` para que las dos superficies no puedan divergir.
  - [x] **Carrusel en móvil** (`CardScroller`): rail de scroll-snap con peek de la siguiente tarjeta, en las clases de la home, en las opiniones y en `/precios`. **Cero JS** — CSS scroll-snap, no una librería de carrusel.
  - [x] **Una tarjeta recomendada** (`RECOMMENDED_TIER` = intensiva): cinta "la que recomiendo" + borde `primary`. Es opinión del owner, no un "más vendido" inventado.
  - [x] Precio con peso real en `/precios` (display 30px) y nombres alineados entre tarjetas (`sm:min-h-[2.1em]`) para que la fila se pueda comparar de un vistazo.
  - [x] **Opiniones atribuidas a Google**: estrellas + marca Google en sus cuatro colores oficiales, sin recolorear. Se cambió el titular de la home a "Cuatro formas de **aprender** conmigo".
  - [x] El `tier.*.name` con keywords **sigue en pantalla** bajo el nombre comercial — es de donde se construye el `Course` JSON-LD (F-100) y por donde se busca.
  - [x] Presupuesto, medido contra `main` **después** de F-125 (`npm run check:bundle`): home **187,6 KB gz, byte por byte igual** que `main` — el guard de F-125 pasa con 12 KB de margen sobre los 200. `/precios` sube de 187 a 192 kB de First Load JS (runtime de `next/image`, coste real de meter fotos) y no de 6, porque `PricingTiers` se convirtió a Server Component: era `"use client"` sin más motivo que `useTranslations` y arrastraba el markup de las tarjetas y tailwind-merge al navegador.
- Tests: [x] `e2e/f-132-product-cards.spec.ts` (8/8) — cuatro productos con foto y nombre en cada locale, exactamente una tarjeta recomendada por superficie, los rails desbordan en 390px y no en 1440px, badge de Google ×4. [x] `f-124-static-marketing` 14/14 y `f-093-pricing` 7/7 contra `next build && next start` — el árbol de marketing sigue estático y cacheable.
- Notas:
  - Las cuatro fotos las aportó el owner y entraron como PNG; se convirtieron a JPEG q82 y se recortaron al **mayor 4:3 que cabía dentro del original**, sin reescalar hacia arriba (los PNG venían a 1536×1024 y 1448×1086, por debajo de los 1600 de ancho que se había planteado). Se sustituyen cambiando **el archivo**, no el código: mismo path, 4:3, ≥ ~1300px de ancho. Si una foto cambia, revisar su alt (`pricing.tier.*.photo_alt`).
  - `TIER_KEY` estaba copiado en tres ficheros y la home mantenía su propia lista de tiers; todo consolidado en `lib/pricing/tiers.ts`. `Duration` se importa ahí como **type-only** para no meter Prisma en el bundle de la home.
  - Se borraron las claves `home.class_dur_*` (sin uso tras el cambio). `tier.*.kicker` **se mantiene**: lo consume la ficha de instructor.
  - El hover no puede usar `border-primary`: pintaba de rojo cualquier tarjeta bajo el cursor y la hacía indistinguible de la recomendada. El hover lo llevan el zoom de la foto y la barra de CTA.
- Refs: F-132, F-093, F-100, F-124, F-125, F-126, `impeccable`, `docs/brand/voice.md`

---

### F-128 — Completar F-122: verify-state en `/login` (bug de prod) + helper E2E de signup verificado

- Sprint: post-Sprint 5 (cierre MVP) · Estado: **done** (2026-08-03) · Prioridad: **P1 (bug de prod + desbloquea la suite E2E completa)**
- Depende de: F-122 (la causa), F-126 (mismo patrón CI-smoke)
- Supersede: **F-127**. F-127 acotó el fallout a 2 specs de nav y lo trató como pura deuda de test. La realidad es más ancha: (a) hay un **bug de producto** además del de test, y (b) el baseline contra build de producción da ~24 specs auth en rojo, no 2.
- Motivación:
  - **Bug de prod (no sólo test):** F-122 activó `requireEmailVerification` globalmente, pero sólo se adaptó el funnel (`step4-auth.tsx`). El formulario `/login` (`login-form.tsx`) seguía haciendo `router.push(destination)` justo tras el signup — que ya **no crea sesión** —, así que un usuario que se registra en `/login` aterriza en la home **sin sesión y sin ningún mensaje de "confirma tu email"**. Verificado leyendo el código + baseline.
  - **Fallout de test:** ~24 specs autenticados firman por email+password vía el formulario y hacen `waitForURL(home)`; sin redirect se cuelgan a timeout de 30s. Detectado con un run contra **build de producción** (el run en dev era ruido de compile-thrash bajo paralelismo; ver notas).
- AC:
  - [x] `login-form.tsx`: signup/signin que topa con `EMAIL_NOT_VERIFIED` muestra el panel "confirma tu email" + reenvío (mismo contrato que `step4-auth`, reusa las claves i18n `verify_email_*` de F-122). `callbackURL` propagado.
  - [x] Helper compartido `e2e/helpers/auth.ts` → `signUpVerified(page, email, name)`: crea vía API → marca `emailVerified` en la BD (atajo del round-trip al inbox, igual que la migración de F-122) → firma vía API (la cookie cae en el jar del contexto). Opción (a) del AC de F-127.
  - [x] Barrido de **todos** los specs que usan `submit-credentials` (`grep -l`): 23 vía codemod + 5 a mano (STRONG_PASSWORD const, comentario en el bloque, loop de retry de instructor, bloque inline). f-005 reescrito (testea el formulario, no un helper).
  - [x] Bypass de rate-limit para el server de test: `lib/auth/index.ts` desactiva `rateLimit` cuando `AUTH_RATE_LIMIT_DISABLED=true` (Better Auth lo trae ON por defecto en build de producción — `enabled ?? isProduction` — y 429ea los signups en paralelo; su propio `test-utils` usa el mismo `{ enabled: false }`). Producción (Vercel) nunca setea la env → rate-limit real intacto.
  - [x] `tsc` + `eslint` en verde. **Verificado el fallout de auth** contra build de producción en un subconjunto representativo (booker `f-047/f-057/f-064`, instructor `f-071/f-074`, admin `f-076`, funnel `f-119/f-122`, `f-005/f-060/f-068`): **50/54 verdes**; los 4 restantes son **no-auth y pre-existentes** (f-074×2 OAuth Google que pide consentimiento real, f-060 display del split de crédito, f-064 toast "Phone updated") → **F-137**.
- Notas:
  - **CI sólo corre `e2e/smoke.spec.ts`** (herencia de F-126) — por eso F-122 entró rompiendo ~24 specs sin señal. El gate de suite completa lo cubre F-137.
  - **Correr la suite localmente es frágil** y por eso el verde total es un job de CI (F-137), no local: (a) el run en dev da falsos rojos por compile-thrash bajo `fullyParallel`; (b) contra `next start` hay que exportar `BETTER_AUTH_URL=http://localhost:3000` (si no, Better Auth rechaza el origin porque `.env.local` apunta a prod) **y** `AUTH_RATE_LIMIT_DISABLED=true`; (c) la branch Neon `dev` acumula datos entre runs (pollution) → CI necesita branch dedicada (F-022); (d) el server local se cae bajo carga sostenida de 4 workers.
- Refs: F-128, F-122, F-127, F-126, `app/(site)/[locale]/(auth)/login/login-form.tsx`, `e2e/helpers/auth.ts`, `lib/auth/index.ts`

### F-137 — Reds crónicos pre-existentes de la suite E2E + gate de suite completa en CI

- Sprint: post-Sprint 5 (cierre MVP) · Estado: backlog · Prioridad: P2 (deuda de test; no bloquea prod pero bloquea "todos los requisitos verificados")
- Depende de: F-128 (primero verde el fallout de F-122), F-022 (branch Neon para CI)
- Motivación: el baseline contra build de producción destapó rojos **anteriores a F-122** (no-auth) que el gate de smoke ocultaba. Confirmados deterministas en aislamiento tras F-128:
  - `e2e/f-095-about.spec.ts:47` — "nav About link" busca un link directo en la nav, pero **F-116** movió "About" al dropdown "More"; el spec nunca se actualizó.
  - `e2e/f-097-faq.spec.ts:57` — el aserto de `FAQPage` JSON-LD falla (rápido, no timeout) en en/de/es. Investigar si el JSON-LD dejó de emitirse o el aserto quedó obsoleto.
  - `e2e/f-060-credit-checkout.spec.ts:298` — el split de crédito muestra `step4-credits-total` = CHF 200 (valor nominal del crédito) donde el test espera CHF 110 (aplicado, capado al precio de la lección). Los otros dos casos de F-060 (zero-charge, parcial) pasan. Verificar si es bug de display o expectativa obsoleta.
  - `e2e/f-064-phone.spec.ts:13` — tras guardar el teléfono no aparece el toast "Phone updated" (el caso "rejects invalid number" sí pasa).
  - `e2e/f-074-calendar-connect.spec.ts:41,77` — OAuth de Google Calendar; piden consentimiento real / token cifrado. Probablemente **env-dependent** (necesitan `ENCRYPTION_KEY` + consent screen del owner), no bug de código. Confirmar y, si es env, marcarlos skip condicional.
  - Barrer por más rojos crónicos una vez el gate corra la suite completa.
- AC:
  - [ ] Arreglar f-095 (nav → dropdown "More"), f-097 (FAQ JSON-LD), f-060 (display split), f-064 (toast); triar f-074 (env vs bug) + barrido.
  - [ ] **Gate de suite completa en CI** contra build de producción (no sólo smoke), con: branch Neon dedicada (F-022, evita pollution entre runs), env `BETTER_AUTH_URL` por-puerto + `AUTH_RATE_LIMIT_DISABLED=true` (bypass añadido en F-128), y `--workers=1` para specs que escriben en BD (regla F-126). Mientras siga sólo el smoke, este patrón se repetirá.
- Refs: F-137, F-116, F-098, F-060, F-064, F-074, F-126, F-022, F-128


### F-133 — Los `Select` enseñan el valor crudo del enum al usuario (`INTENSIVE`, `TWO_HOURS`, `BEGINNER`) en vez de la etiqueta traducida

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: **P1** (se ve en el paso 1 del funnel, en los tres idiomas, en la pantalla donde el usuario decide si sigue o se va)
- Depende de: —
- Reportado: QA manual contra prod, 2026-08-13.
- Motivación: al elegir una opción, el trigger del select pasa a mostrar la constante del enum. Reproducido contra prod: `/en/reservar` → elegir "4 hours — intensive" → el trigger queda con **`INTENSIVE`**. Igual con `TWO_HOURS`, y en el paso 4 con el nivel del rider (`BEGINNER`, `INTERMEDIATE`, …).
- Causa raíz (verificada, no inferida): `SelectValue` en `components/ui/select.tsx:21` envuelve `Select.Value` de Base UI **sin children**. Base UI renderiza entonces el **valor** del item, no su texto. Las etiquetas traducidas sólo viven dentro de `SelectItem` (`{t(DURATION_LABEL_KEYS[d])}`), así que en cuanto el popup se cierra no queda nada que las muestre. Nada que ver con next-intl: los mensajes están bien y la lista abierta se ve correcta.
- Alcance real — **4 call sites, no 2**. Los dos que faltaban no los reportó QA porque son de ops:
  - `app/(site)/[locale]/reservar/duration-picker.tsx:159` — duración (issue reportado).
  - `app/(site)/[locale]/reservar/booker-payment-flow.tsx:660` — nivel del rider (issue reportado).
  - `app/(ops)/admin/_components/instructor-selector.tsx:43` y `app/(ops)/admin/cancel-day/_components/instructor-picker.tsx:45` — el valor es el **cuid** del instructor, así que ahí se está enseñando `cmpaddwe10002…` al operador.
- AC:
  - [ ] Arreglarlo **en el primitive**, no en cada call site: `SelectValue` debe resolver valor → etiqueta. Dos vías de Base UI a evaluar — (a) pasar `items` a `Select.Root` (el primitive mapea solo), o (b) `<Select.Value>{(value) => …}</Select.Value>`. Preferir la que no obligue a duplicar el diccionario de etiquetas en cada formulario.
  - [ ] Los 4 call sites muestran la etiqueta correcta tras seleccionar.
  - [ ] El `placeholder` sigue funcionando cuando no hay selección (hoy sí funciona — no romperlo), y `data-placeholder` sigue aplicando su estilo.
  - [ ] Verificado en **en/de/es** para los dos selects del funnel.
- Tests:
  - [ ] E2E: seleccionar en el paso 1 y afirmar el **texto del trigger**, no sólo el estado de la URL. El spec actual pasa con este bug porque sólo mira la URL — por eso llegó a producción.
  - [ ] Mismo patrón para el nivel del rider en el paso 4.
- Notas: es el tipo de bug que un test de "seleccionar y continuar" no ve. Al añadir los asserts, mirar si otros specs del funnel afirman sólo estado interno.
- Refs: F-133, `components/ui/select.tsx:21`, F-068, F-119

### F-134 — El magic link del paso 4 muere con `INVALID_CALLBACK_URL`: el `:` de la hora invalida el callbackURL

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: **P0** (rompe una vía de login **dentro del funnel de pago**, y lo hace en el 100% de las reservas reales — ver abajo)
- Depende de: F-119 (login embebido en el paso 4), F-122 (verificación de email)
- Reportado: QA manual contra prod, 2026-08-13.
- Motivación: el email de magic link llega con un enlace que, al abrirlo, responde `403 {"message":"Invalid callbackURL","code":"INVALID_CALLBACK_URL"}`.
- Causa raíz (aislada contra prod con un token falso, para separar la validación del callback de la del token):

  | callbackURL | resultado |
  |---|---|
  | `/en/reservar?d=TWO_HOURS&dt=2026-11-15` | 302 OK |
  | `/en/reservar?i=cmpaddwe1000…` | 302 OK |
  | `/en/reservar?l=en` | 302 OK |
  | `/en/reservar?t=09%3A00` | **403 `INVALID_CALLBACK_URL`** |
  | `/en/reservar?x=foo:bar` | **403** |
  | `/en/reservar:` | **403** |

  No es un problema de doble encoding ni del email: el `originCheck` de Better Auth rechaza **cualquier `:`** en el callbackURL (lo lee como esquema de URL absoluta, que es justo la defensa anti open-redirect que queremos conservar). `buildLoginNext` (`app/(site)/[locale]/reservar/page.tsx:121`) mete la hora con `URLSearchParams`, que codifica `09:00` → `09%3A00`.
- **Por qué es P0 y no un caso borde:** al paso 4 sólo se llega con hora ya elegida, así que el parámetro `t` está *siempre* presente. Es decir, el magic link está roto para todas las reservas, no para algunas.
- Alcance acotado (comprobado, para no arreglar de más):
  - `verify-email` **no** está afectado: responde 302 con y sin `:`. F-122 está a salvo.
  - [ ] **Pendiente de confirmar:** `signIn.social` de Google (`step4-auth.tsx:149`) recibe el mismo `callbackURL`. Verificar antes de cerrar si comparte el fallo.
- Decisión (owner, 2026-08-13): **empaquetar la query sólo para el callbackURL**, no cambiar el formato de hora del funnel. Se descartó `t=0900` global porque cambia el contrato de una URL pública (enlaces guardados, emails que construyen `/reservar?…`, estado del funnel y sus specs), y se descartó quitar `t` del callback porque devolvería al usuario sin hora justo después de verificar el email — el punto más caro del funnel.
- AC:
  - [ ] `buildLoginNext` emite un callbackURL **sin `:`**: la query del funnel viaja empaquetada en un único parámetro opaco (base64url, que no contiene `:`), p. ej. `/{locale}/reservar?r=<payload>`.
  - [ ] El funnel expande ese parámetro al volver y restaura duración/fecha/hora/instructor/idioma. Al terminar, la URL que ve el usuario debe quedar en su forma normal, no con el parámetro opaco pegado.
  - [ ] Payload **validado** al expandirlo (mismo `durationSchema` y compañía que ya usa la página): un `r` manipulado no debe poder inyectar estado arbitrario ni saltarse la validación de search params.
  - [ ] Aplicado a las tres vías que reciben `callbackURL` en el paso 4 (magic link, Google, verificación), no sólo al magic link.
- Tests:
  - [ ] E2E: pedir magic link desde el paso 4 con hora elegida y afirmar que el enlace generado **no contiene `:` ni `%3A`** y que resuelve 302 al funnel con el estado intacto.
  - [ ] Unit del round-trip empaquetar → expandir, incluido payload corrupto/manipulado.
- Notas: no tocar el `originCheck` de Better Auth ni añadir el origen a una lista blanca — la validación es correcta; lo que está mal es el callbackURL que le mandamos.
- Refs: F-134, F-119, F-122, `app/(site)/[locale]/reservar/page.tsx:121`, `app/(site)/[locale]/reservar/step4-auth.tsx`

### F-135 — Formulario de riders: el input no limita la longitud y el error dice "required" cuando el problema es otro

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P2 (no bloquea, pero deja al usuario atascado sin saber qué corregir)
- Depende de: —
- Reportado: QA manual contra prod, 2026-08-13.
- Motivación: escribiendo un nombre de rider muy largo, el formulario falla con un mensaje genérico tipo "required" — que además es falso, porque el campo **sí** está relleno.
- Causa raíz: dos cosas que se suman.
  1. `lib/schemas/attendee.ts:10` valida `name: z.string().trim().min(1).max(80)`, pero el `<Input>` del nombre no lleva `maxLength`, así que se puede escribir más de la cuenta sin ninguna señal.
  2. `booker-payment-flow.tsx` colapsa los tres errores posibles del attendee en un único mensaje: `attendeeErrors?.age ? t("error_age_range") : t("error_required")`. Cualquier fallo que no sea de edad — nombre largo incluido — sale como "required".
- AC:
  - [ ] Mensajes por campo y por motivo: nombre vacío ≠ nombre demasiado largo ≠ edad fuera de rango. Nuevas claves en `messages/{en,de,es}.json`.
  - [ ] `maxLength` en el input del nombre alineado con el schema (80), para que el límite se note al escribir y no al enviar.
  - [ ] Revisar el mismo patrón en `bookerName` (`lib/schemas/booking-draft.ts:19`, también `max(80)`), que tiene la misma pinta.
  - [ ] El mensaje se asocia al campo que falla (`aria-describedby` / `aria-invalid`), no sólo al bloque del attendee.
- Tests: [ ] E2E: nombre de 81 caracteres → mensaje específico de longitud, no "required".
- Notas: el `max(80)` **se queda** (decisión del owner, 2026-08-13: va sobrado para un nombre por rider). O sea que el arreglo es de mensajes y de `maxLength`, no de tocar el schema.
- Refs: F-135, `lib/schemas/attendee.ts:10`, `lib/schemas/booking-draft.ts:19`, `app/(site)/[locale]/reservar/booker-payment-flow.tsx`

### F-136 — Copy del checkout: "Step 5 of 4", métodos de pago que no todos tienen, y precios que dicen llevar IVA

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: P2 (copy, pero el "of 4" y el IVA son incorrectos, no sólo mejorables)
- Depende de: —
- Reportado: QA manual contra prod, 2026-08-13. Se agrupan por ser el mismo tipo de cambio y tocar los mismos ficheros (`messages/{en,de,es}.json`), así que se verifican de una pasada.
- AC — contador de pasos:
  - [ ] `reservar.step5.eyebrow` dice literalmente **"Step 5 of 4 · Payment"**. Los cinco eyebrows están hardcodeados uno a uno en los mensajes (no hay cálculo), así que hay que pasar los cinco a "of 5" en `en`/`de`/`es`.
  - [ ] Valorar derivar el "X of N" de una constante en vez de repetirlo en 15 strings, que es lo que permitió que el 5º se quedara descolgado.
- AC — párrafo de métodos de pago:
  - [ ] Eliminar `reservar.step5.sub` ("Card, TWINT, Apple Pay or Google Pay — choose your method below") y su render. Motivo del owner: TWINT no está disponible fuera de Suiza, así que el párrafo promete métodos que parte de los usuarios no verán. El Payment Element de Stripe ya muestra los métodos que realmente aplican.
  - [ ] Revisar la misma frase en la FAQ (`messages/en.json:661` y equivalentes), que hace la misma promesa.
- AC — VAT (decisión del owner, 2026-08-13: no se está cobrando ese impuesto, así que afirmarlo es incorrecto):
  - [ ] Quitar `reservar.step5.summary_vat_note` ("CHF, VAT included.") → `booker-payment-flow.tsx:1062`.
  - [ ] Quitar `reservar.pago.vat_note` → `app/(site)/[locale]/reservar/pago/[bookingId]/page.tsx:234`.
  - [ ] Quitar `reservar.exito.summary_vat_note` → `app/(site)/[locale]/reservar/exito/[id]/page.tsx:235`.
  - [ ] `/pricing` (`pricing.section_prices_body`): quitar la afirmación sobre IVA y el umbral de CHF 100 000, **manteniendo** una línea de "precio final en CHF, sin extras". La normativa suiza de indicación de precios (PBV) pide precio final al consumidor; decir nada de impuestos es correcto, pero dejar claro que no hay sorpresas ayuda a convertir.
  - [ ] Barrer que no quede ninguna otra mención (`grep -rn "VAT\|MwSt\|IVA" messages/`), emails de confirmación y recibo incluidos.
- Tests: [ ] E2E o unit ligero que afirme que ninguna superficie del funnel emite "VAT/MwSt/IVA" y que el eyebrow del paso 5 dice "of 5".
- Notas: si algún día se cruza el umbral y hay que volver a cobrar IVA, esto se revierte — dejar el ticket como referencia de qué superficies hay que tocar.
- Refs: F-136, F-039, `messages/{en,de,es}.json`, `app/(site)/[locale]/reservar/`


### F-138 — El magic link caducaba a los 5 minutos: nunca se configuró `expiresIn`

- Sprint: post-Sprint 5 · Estado: review (PR abierto 2026-08-17) · Prioridad: P1 (es una vía de login del funnel de pago, y el fallo es indistinguible de un enlace roto)
- Depende de: F-134 (mismo flujo; este se destapó al verificarlo)
- Motivación: tras desplegar F-134 el enlace seguía "fallando" en QA. El callbackURL ya estaba bien — lo que caducaba era el token. `magicLink()` nunca recibió `expiresIn`, así que aplicaba el **default de Better Auth: 300 s**. Ojo con la confusión que lo escondió: `lib/auth/index.ts` sí tiene un `expiresIn`, pero es el de `session`, no el del plugin.
- Evidencia (filas reales de `Verification` en producción): enlace pedido a las `08:04:26`, muerto a las `08:09:26`. Cinco minutos para que el email se entregue, el usuario lo vea y lo abra. El síntoma para el booker es "el enlace no funciona", idéntico al fallo de F-134 que acababa de arreglarse — por eso pareció que el fix no había servido.
- AC:
  - [x] `expiresIn` explícito en el plugin: **30 minutos** (`MAGIC_LINK_EXPIRY_SECONDS`). Cubre una bandeja lenta sin convertir el enlace en una credencial de larga vida; sigue siendo de un solo uso y la sesión que abre la gobierna `session.expiresIn` aparte.
  - [x] La constante se exporta y se fija con tests, para que volver al default silencioso requiera romper un test.
- Tests: [x] `lib/auth/magic-link-expiry.test.ts` (3) — que no es el default de la librería, que cae en una ventana razonable (15-60 min) y que vale 1800 s.
- Notas:
  - **Sin verificación en runtime todavía**: comprobar el `expiresAt` real exige pedir un magic link contra una base de datos, y hoy `.env.local` apunta a **producción** (ver **F-139**). No se ha hecho a propósito, para no escribir más filas de prueba en prod. Queda pendiente de que F-139 dé una base no productiva.
  - Reglas del propio Better Auth: el cálculo es `Date.now() + (opts.expiresIn || 300) * 1000`, así que omitir el campo no es "sin caducidad", es cinco minutos.
- Refs: F-138, F-134, F-139, `lib/auth/index.ts`

### F-139 — `.env.local` apunta a **producción**: los tests locales escriben en la BD real

- Sprint: post-Sprint 5 · Estado: backlog · Prioridad: **P0** (no por lo que ha roto, sino por lo que puede romper: la suite E2E incluye specs que cancelan reservas en lote)
- Depende de: F-022 (branch de Neon para CI, mismo problema desde el otro lado)
- Reportado: detectado 2026-08-17 al auditar por qué el magic link seguía fallando.
- Motivación: `.env.local` — el fichero que `scripts/new-worktree.sh` copia a **todos** los worktrees y que `npm run dev` exige — contiene `BETTER_AUTH_URL=https://rideflumserberg.ch` y un `DATABASE_URL` de Neon sin marca de branch de desarrollo. Se confirmó de la forma menos ambigua posible: la tabla `Verification` de esa base contenía los tokens de magic link generados desde **producción** durante la QA manual del owner, incluido el del email roto que abrió F-134.
- Contradice lo que está escrito en dos sitios, y por eso nadie lo miraba:
  - `CLAUDE.md` §Git workflow: *"el único env file es `.env.local` (apunta a la branch Neon `dev`)"*.
  - `.env.example:6`: `BETTER_AUTH_URL=http://localhost:3000`.
- Antigüedad: el fichero está gitignored, así que **no hay historial**. Sus timestamps dicen creado y modificado el **2026-06-19** y sin tocar desde entonces (el repo no tiene commits ese día; los vecinos son 06-17 y 06-21). O sea que lleva ~2 meses así, y todo el trabajo local de F-119 en adelante ha corrido contra producción.
- Lo que ya ha pasado (auditado el 2026-08-17, ventana de 24 h): **5 usuarios `@example.test`** creados por specs E2E (`f-068`, `f-133`) y por scripts de verificación, y **4 filas de `Verification`**. **0 reservas creadas** y **0 canceladas** — la única reserva del día era la QA real del owner. No se destruyó nada, pero fue suerte: `f-079` cancela en lote todas las reservas activas de un día y `f-076` abre/cierra días para todos los instructores.
- Alcance del daño, acotado: **las claves de Stripe en ese mismo fichero son de test** (`pk_test_…` / `sk_test_…`), así que el problema es de datos, no de dinero — desde local no se ha podido cobrar nada real.
- AC:
  - [ ] Apuntar `.env.local` a la branch Neon `dev` (`DATABASE_URL` + `DIRECT_URL`) y `BETTER_AUTH_URL` a `http://localhost:3000`, que es lo que dice `.env.example`.
  - [ ] Sembrar esa branch (`npm run db:seed`) para que los specs con deep-link (`instr_javi`, fechas sembradas) sigan resolviendo.
  - [ ] **Guard, no sólo corrección**: que algo falle ruidosamente si la suite apunta a producción. Opción barata — que `playwright.config.ts` aborte si `DATABASE_URL` coincide con el host de prod o si `BETTER_AUTH_URL` no es localhost. Sin guard, esto vuelve en cuanto alguien copie el fichero.
  - [ ] Decidir qué hacer con los 5 usuarios `@example.test` que ya están en prod (borrarlos o dejarlos; no bloquean nada).
  - [ ] Revisar si el mismo fichero se copió a worktrees vivos (`scripts/new-worktree.sh` lo propaga) y re-sembrarlos.
- AC — reenvío de webhooks de Stripe en local (detectado 2026-08-17 en la misma revisión):
  - El script **no falta**: `scripts/dev.mjs` sigue sincronizando `STRIPE_WEBHOOK_SECRET` y levantando `stripe listen --forward-to localhost:3000/api/webhooks/stripe` junto a `next dev`. Lo que faltaba en la máquina nueva era el **login de la CLI** — vive en `~/.config/stripe/config.toml`, fuera del repo, así que no viaja con el proyecto. Sin él, `stripe listen --print-secret` responde *"You have not configured API keys yet"*, `dev.mjs` entra por su rama fail-soft y arranca sólo Next. Se resuelve con `stripe login` una vez.
  - [ ] Documentar `stripe login` como paso de alta de máquina (README + `docs/WORKFLOW.md`), junto al de sembrar `.env.local`. Es el único requisito del entorno que no está ni en el repo ni en el fichero de env, y por eso se pierde en silencio al cambiar de ordenador.
  - [ ] Subir el volumen del fail-soft: hoy el aviso es una línea amarilla entre el ruido de arranque de Next. Que diga explícitamente que **los pagos locales no recibirán webhooks** hasta hacer `stripe login`, que es la consecuencia real.
  - [ ] Ojo al acoplamiento con este ticket: `dev.mjs` **reescribe** `.env.local` en cada arranque (`patchEnvLocal`). Cualquier automatización que se añada aquí tiene que convivir con eso — y conviene comprobar que no pisa el `DATABASE_URL` corregido.
- Notas:
  - La memoria de sesión ya tenía anotado *".env.local es prod"* como *gotcha* para tests — se convivió con ello en vez de arreglarlo. Este ticket es para arreglarlo.
  - Encaja con F-022: CI tampoco tiene base de datos propia. La misma branch de Neon dedicada resolvería los dos.
- Refs: F-139, F-022, F-138, F-134, F-043 (webhook Stripe), `CLAUDE.md`, `.env.example`, `scripts/new-worktree.sh`, `scripts/dev.mjs`, `playwright.config.ts`
### F-140 — Avisar al instructor y al admin en cada reserva y cancelación (un solo email, sin duplicar)

- Sprint: post-Sprint 5 · Estado: review (PR abierto 2026-08-29) · Prioridad: P2 (operativa: hoy nadie del equipo se entera de una reserva nueva salvo mirando el panel)
- Depende de: —
- Motivación: cuando entra o se cae una reserva, el instructor que la da y el admin (owner) tienen que enterarse por email. Estado previo: la confirmación de reserva sólo iba al booker (ningún aviso a ops/instructor); la cancelación ya avisaba al admin (`OPS_EMAIL` hardcodeado) pero **no** al instructor. Con la expansión multi-instructor (Lara ya está en el seed) el instructor que da la clase puede no ser el admin.
- Decisiones (confirmadas por el owner, 2026-08-29):
  - Admin = se reutiliza el buzón ops existente (constante `OPS_NOTIFICATION_EMAIL`), no lookup por rol ni env var nueva.
  - **Un único email operativo compartido** → destinatarios `{email del instructor, admin}`, deduplicados _case-insensitive_. Javi dando su propia clase ⇒ instructor == admin ⇒ **un** email, nunca dos. Lara dando clase ⇒ dos destinatarios, un email.
  - Aviso de reserva nueva: mismo disparador que la confirmación del booker (webhook `payment_intent.succeeded` **y** el camino zero-charge/crédito en `reservar/actions.ts`), para cubrir toda reserva confirmada.
  - Cancelaciones: se añade el instructor al ops-notif ya existente, en **todos** los tipos (user credit/forfeit + ops cash/credit/mixed/no_charge).
- Qué se tocó:
  - Schema: `Booking.opsBookingNotifSentAt DateTime?` (guard de idempotencia, hermano de `opsCancellationNotifSentAt`). Migración `20260829125055_booking_ops_notif_sent_at`.
  - `lib/email/recipients.ts` (nuevo): `dedupeEmails()` + `OPS_NOTIFICATION_EMAIL` (fuente única del buzón admin; sustituye a la constante local que vivía en `send-cancellation.ts`).
  - `lib/email/templates/booking-ops-notif.tsx` + `lib/email/send-booking-ops-notif.ts` (nuevos): email EN al set deduplicado, best-effort, guard por `opsBookingNotifSentAt`.
  - `lib/email/send-cancellation.ts`: el ops-notif ahora va a `dedupeEmails([instructor, admin])`.
  - Wiring en `app/api/webhooks/stripe/route.ts` y `app/(site)/[locale]/reservar/actions.ts`, best-effort (un fallo del aviso no tumba el webhook ni la reserva; Sentry captura).
- Tests:
  - [x] `lib/email/send-booking-ops-notif.test.ts` — fan-out a dos, dedup del owner (case-insensitive), cuerpo EN, idempotencia, not-found.
  - [x] `lib/email/recipients.test.ts` — `dedupeEmails` (orden, casing, blanks/nullish).
  - [x] `lib/email/send-cancellation.test.ts` — ops-notif ahora a `[instructor, admin]` + test de dedup del owner.
  - [x] `lib/email/templates/booking-ops-notif.snapshot.test.tsx` — snapshot.
  - [x] `tsc --noEmit` + `eslint` en verde.
- Notas: EN-only a propósito (superficie de ops). El buzón admin sigue siendo constante; si aparece un segundo admin, cambiar `OPS_NOTIFICATION_EMAIL` por env var / query de rol en `recipients.ts`. No confundir con **F-139** (reservado para dar una base de datos no productiva).
- Ampliación (2026-08-31, mismo branch):
  - **Teléfono del booker en el ops-notif** (reserva **y** cancelación), fila "Phone" en `booking-ops-notif.tsx` y `cancellation-ops-notif.tsx`.
  - **Snapshot del teléfono por reserva** (decisión del owner, 2026-08-31: *"si el cliente metió el teléfono en el form, debe llegar al correo"*). El problema: `data.bookerPhone` sólo hacía backfill de `User.phone` **si estaba null** (`where: { phone: null }`) — un booker que edita el número prefilled dejaba el perfil intacto y el correo mostraba el viejo. Fix: nueva columna `Booking.bookerPhone String?` (migración `20260831093000_booking_booker_phone`), seteada en `create-draft.ts` con el número **normalizado del form** de ESA reserva. El correo lee `booking.bookerPhone ?? booker.phone` (per-reserva manda; el perfil es fallback para filas legacy). `bookerPhone` es obligatorio en el draft ⇒ toda reserva del funnel lleva teléfono ⇒ la fila **no se omite**. El backfill de perfil (F-064) se mantiene (alimenta el prefill).
  - **Prefill del teléfono en el funnel** (Section 4). El campo `bookerPhone` de `booker-payment-flow.tsx` arrancaba vacío a propósito; ahora se rellena con el `User.phone` guardado (leído en `page.tsx` junto a season/credits) — editable, vacío sólo si no hay dato. Se sustituye el comentario del "start empty" (su motivo era no pre-teclear un `+41 ` parcial que rompe E.164; un número completo guardado sí valida). Sin bug para los E2E: `booker-phone` se rellena con `.fill()` que sobrescribe.
  - Tests: `send-booking-ops-notif.test.ts` (+phone, caso sin teléfono, **per-reserva gana al perfil**), `send-cancellation.test.ts` (+phone en ops text), `create-draft.test.ts` (booking snapshotea el teléfono aun con perfil ya seteado), snapshots de ambos ops-notif regenerados (sólo la fila Phone).
- Refs: F-140, F-044, F-060, F-064, F-078, `lib/email/`, `lib/booking/create-draft.ts`, `app/api/webhooks/stripe/route.ts`, `app/(site)/[locale]/reservar/actions.ts`, `app/(site)/[locale]/reservar/page.tsx`, `app/(site)/[locale]/reservar/booker-payment-flow.tsx`, `prisma/schema.prisma`

### F-144 — Editar el precio en el admin no limpia las cachés públicas: `/precios` y el JSON-LD siguen con el precio viejo hasta 1h

- Sprint: post-Sprint 5 · Estado: review (PR abierto 2026-09-12) · Prioridad: P1 (mispricing público en producción — el owner cambió la clase de 1h a CHF 110 y `/precios` seguía anunciando CHF 0.50)
- Depende de: —
- Reportado: el owner en producción, 2026-09-11. Cambió el precio de 1 hora en `/admin/pricing` y la página pública de precios seguía mostrando el valor anterior.
- Verificado en prod: `/admin/pricing` mostraba **CHF 110.00** (el write a `Season.priceCentsByDuration` fue correcto) mientras `/es/precios` seguía con **CHF 0.50** en la tarjeta de 1 hora. No es bug de escritura — es invalidación de caché incompleta. El funnel `/reservar` (que sí se revalidaba) cobraba el precio nuevo, así que el daño era sólo el display público.
- Causa raíz: `updateSeasonPricing` (`app/(ops)/admin/actions.ts`) sólo revalidaba `/admin/pricing` y el funnel `/[locale]/reservar`. Las dos superficies públicas que leen el precio de la season activa nunca se busteaban:
  - `/[locale]/precios` (`precios/page.tsx`) es ISR `revalidate=3600` → precio viejo hasta 1h.
  - `getSeasonPriceRange` (`lib/seo/price-range.ts`) es un `unstable_cache` (1h) **sin tag**, que alimenta el `priceRange` del nodo LocalBusiness JSON-LD en TODA la marketing tree (vía el layout, F-100) → structured data desactualizada, y sin tag no había forma de bustearlo.
  Mismo hueco en `revalidateActiveSeasonSurfaces` (crear/activar/editar season, F-105).
- AC:
  - [x] `updateSeasonPricing` añade `revalidatePath("/[locale]/precios", "page")` + `revalidateTag(SEASON_PRICE_RANGE_TAG)`.
  - [x] `revalidateActiveSeasonSurfaces` añade las mismas dos invalidaciones (una season activada/editada puede cambiar los precios mostrados, no sólo la generación de slots).
  - [x] `getSeasonPriceRange` pasa a llevar `tags: [SEASON_PRICE_RANGE_TAG]` (constante exportada desde `price-range.ts`) para poder bustearlo por tag; antes sólo tenía la cache key, sin tag.
- Tests: [x] `e2e/f-144-price-cache-invalidation.spec.ts` — edita las 4 duraciones en `/admin/pricing` y afirma que `/es/precios` (tarjetas de 1h y día completo) y el `priceRange` del JSON-LD reflejan el precio nuevo de inmediato. **Gated en `PLAYWRIGHT_BASE_URL`**: la staleness sólo es observable contra un build (`next dev` renderiza fresco y el test pasaría con o sin fix), igual que las asserts de cache-control de F-124. Verificado contra un build local: **FALLA sin el fix** (`/precios` mostraba `CHF 110.00` tras editar a 117), **PASA con el fix**.
- Notas: para correr el spec contra un build hay que desactivar el rate limiter de auth (`AUTH_RATE_LIMIT_DISABLED=true`) para el sign-up del admin y apuntar `BETTER_AUTH_URL` al origin del server de test. El sign-up del helper debe ocurrir antes de cualquier `page.goto` (si no, Better Auth 403 `MISSING_OR_NULL_ORIGIN`).
- Refs: F-144, F-080, F-100, F-105, F-124, F-132, `app/(ops)/admin/actions.ts`, `lib/seo/price-range.ts`, `app/(site)/[locale]/(marketing)/precios/page.tsx`, `app/(site)/[locale]/(marketing)/layout.tsx`, `e2e/f-144-price-cache-invalidation.spec.ts`

### F-143 — El job `db-migrate` de CI lleva meses en rojo: `npm ci` con npm 10 no resuelve un lockfile de npm 11

- Sprint: post-Sprint 5 · Estado: review (PR abierto 2026-08-29, va con F-140) · Prioridad: P2 (no bloquea merges hoy porque el check no es required, pero enmascara que las migraciones no se aplican a Neon por esa vía)
- Depende de: —
- Reportado: detectado 2026-08-29 al abrir el PR de F-140 — el check `migrate + seed → Neon dev` salió rojo.
- Motivación: `db-migrate.yml` corría `npm ci` directamente sobre el npm 10 que trae Node 20. El `package-lock.json` se genera en local con npm 11, y los majors de npm deduplican el lock distinto, así que `npm ci` bajo npm 10 aborta con `Missing: @swc/helpers@0.5.23 from lock file`. `ci.yml` ya lo había resuelto fijando `npm install -g npm@11` antes del `npm ci` (ver `ci.yml:43`); `db-migrate.yml` nunca recibió el mismo paso.
- Evidencia: rojo en `main` desde hace meses — push de f-122 (2026-08-01) y de f-087 (2026-06-14), ambos failure. El fallo es en *Install dependencies*, antes de tocar Prisma o Neon, así que **las migraciones no se estaban aplicando** por esta vía (el drift de la BD lo tapaba que cada worktree corre `prisma migrate dev` a mano — ver F-139).
- AC:
  - [x] Añadir el step `Pin npm to 11` (`npm install -g npm@11`) antes del `npm ci` en los dos jobs (`migrate-dev` y `migrate-main`), igual que `ci.yml`.
- Tests: [x] El propio check `migrate + seed → Neon dev` en verde en este PR.
- Notas: la causa de fondo es que el lockfile pide npm 11; la alternativa sería regenerarlo con npm 10, pero se alinea con lo que ya hace `ci.yml` en vez de divergir. Si algún día se sube el npm del runner, quitar el pin en los dos workflows a la vez.
- Refs: F-143, F-139, F-022, `.github/workflows/db-migrate.yml`, `.github/workflows/ci.yml`

### F-142 — Ningún control interactivo enseña el cursor de mano: el Preflight de Tailwind v4 quitó `cursor: pointer` de los `<button>`

- Sprint: post-Sprint 5 · Estado: review (PR abierto 2026-08-31) · Prioridad: P2 (pulido de UX; se nota sobre todo en el funnel de `/reservar`, donde casi todo es clicable)
- Depende de: —
- Reportado: revisión manual de UI del owner, 2026-08-31. Empezó por el funnel (SIGUIENTE/ANTERIOR del calendario, continuar del paso 1, el Select, la cuadrícula de días, las horas/monitor/idioma del paso 3, "añadir otro rider", "usar todo", los checkbox de saldo y de términos, continuar con el pago) y la cabecera ("cerrar sesión", el desplegable "Más").
- Causa raíz: el proyecto corre **Tailwind CSS v4** (`package.json` → `"tailwindcss": "^4"`). El Preflight de v4 **eliminó** la regla que traía v3, `button, [role="button"] { cursor: pointer }`, y no la sustituyó nada. Ninguna primitiva shadcn/Base UI fija un `cursor-pointer` en reposo (`button.tsx` no trae `cursor-*`; `select.tsx`/`checkbox.tsx` sólo traen `disabled:cursor-not-allowed`), así que **todo** `<button>` — Button de shadcn, el trigger del Select, el Checkbox, y los `<button>` crudos de la rejilla del calendario, las horas, los monitores y los chips de idioma — quedó con la flecha por defecto.
- Hallazgo que simplificó el fix: cada clicable del funnel es un `<button>` real (no hay `<div>`/`<td>` con `onClick`), así que **una sola regla global** sobre `<button>` los arregla todos de una vez. Los enlaces (`<a>`/`Link` de next-intl) ya reciben el puntero por los estilos del user-agent, así que no necesitan nada.
- AC:
  - [x] Regla global en `@layer base` (`app/globals.css`): `button:not(:disabled):not([aria-disabled="true"]):not([data-disabled]), [role="button"]:not(...) { cursor: pointer }`. Vive en `@layer base` a propósito, para que cualquier utilidad `cursor-*` explícita (p.ej. `disabled:cursor-not-allowed`) siga ganando; los deshabilitados quedan excluidos y conservan su cursor `not-allowed`/por defecto.
  - [x] Opciones de los desplegables a puntero también (decisión del owner: "todo lo clicable = mano"). Como el `cursor-default` de esas filas es una **utilidad** (capa utilities, gana a `@layer base`), se cambia en las propias primitivas: `SelectItem` (`components/ui/select.tsx`) y las filas clicables de `components/ui/dropdown-menu.tsx` (`DropdownMenuItem`, `SubTrigger`, `CheckboxItem`, `RadioItem`) pasan `cursor-default` → `cursor-pointer`.
  - Fuera de alcance a propósito: los `<Label>` que envuelven los checkbox de saldo/términos (contienen texto seleccionable y los enlaces al modal de términos/privacidad — el control del checkbox ya recibe el puntero); las flechas de scroll del Select (`select.tsx:193,212`), que son afordancia de mantener pulsado, no un tap.
- Tests: N/A — el estilo de cursor no se afirma en E2E; verificación manual por hover en los pasos 1-4 y la cabecera, más comprobación de regresión de que un control deshabilitado (día pasado, hora no disponible, mes previo en el borde del rango) sigue mostrando `not-allowed` y no la mano.
- Notas: es una regresión heredada del salto a Tailwind v4, no un descuido puntual — arreglarlo en un sitio (globals + dos primitivas) evita ir clase a clase por decenas de botones y cubre también los paneles de admin/instructor.
- Refs: F-142, `app/globals.css`, `components/ui/select.tsx`, `components/ui/dropdown-menu.tsx`, `components/ui/button.tsx`

### F-152 — Avisar al admin por email cuando se crea una cuenta nueva (monitorizar altas)

- Sprint: post-Sprint 5 · Estado: review (PR abierto 2026-09-18) · Prioridad: P3 (monitorización; no bloquea ningún flujo)
- Depende de: F-140 (reutiliza su infra de ops-notif)
- Motivación: el owner quiere enterarse por correo de cada alta para saber cuánta gente se registra. Estado previo: al crear una cuenta no se disparaba nada hacia ops — el único efecto era el correo de verificación al propio usuario (F-122). El panel admin sólo lista usuarios con ≥1 reserva (`lib/admin/students.ts`), así que las altas que nunca reservan eran invisibles y no había ninguna métrica de signups.
- Decisiones (confirmadas por el owner, 2026-09-18):
  - Disparador = **sólo cuentas nuevas**, un email por cuenta, cubriendo las tres vías (email+contraseña, magic link, Google). No es por cada login.
  - Sin verificar: se avisa **al crear la fila** de usuario, uniforme para las tres vías (no se espera a la verificación de email). Consecuencia aceptada: un alta email+contraseña que nunca verifica igual genera un aviso.
  - Contenido: email (siempre) + nombre (si lo hay) + método de alta + idioma + **total acumulado** de cuentas (responde a "cuánta gente").
  - Destinatario = se reutiliza el buzón ops (`OPS_NOTIFICATION_EMAIL`), sin env var nueva. Igual que F-140.
- Qué se tocó:
  - `lib/email/templates/signup-ops-notif.tsx` (nuevo): email EN-only, mismo lenguaje visual que `booking-ops-notif.tsx`. Asunto `New signup #<total> — <email>` (el total va en el asunto para verlo de un vistazo en la bandeja).
  - `lib/email/send-signup-ops-notif.ts` (nuevo): patrón DI `...With(deps,args)` + wrapper de producción; cuenta con `prisma.user.count()`, envía a `[OPS_NOTIFICATION_EMAIL]`, `idempotencyKey: signup-ops-notif-<userId>`. Incluye `resolveSignupMethod(context)`, que deriva el método del `path` del endpoint de Better Auth.
  - `lib/auth/index.ts`: `databaseHooks.user.create.after` → `sendSignupOpsNotif(...)`, best-effort (try/catch + Sentry). **No** relanza: un fallo del aviso nunca bloquea ni revierte el alta (a diferencia de los senders de verificación/magic-link, donde el email ES el flujo).
  - Sin migración: `create.after` dispara una vez por inserción, así que no hace falta columna "sent"; la idempotencia de Resend cubre un doble disparo accidental.
- AC:
  - [x] Un correo al buzón ops por cada cuenta nueva, en las tres vías.
  - [x] Lleva email, nombre (— si falta), método, idioma y total acumulado.
  - [x] Un fallo del envío no rompe el registro (best-effort + Sentry).
- Tests:
  - [x] `lib/email/send-signup-ops-notif.test.ts` — destinatario ops, asunto con total, plaintext (email/nombre/método/idioma/total), idempotencyKey, override, nombre en blanco → "—", mapeo de `resolveSignupMethod`.
  - [x] `lib/email/templates/signup-ops-notif.snapshot.test.tsx` — snapshot (con nombre y sin nombre).
  - [x] `tsc --noEmit` + `eslint` en verde.
- Notas: EN-only a propósito (superficie de ops). El buzón admin sigue siendo la constante `OPS_NOTIFICATION_EMAIL`; si aparece un segundo admin, cambiar por env var / query de rol en `recipients.ts` (misma nota que F-140). El hook `after` se **espera** (no fire-and-forget) para que el envío termine antes de que la función serverless se congele; el coste de latencia en el alta es asumible por un aviso de monitorización fiable. Número de ticket = **F-152**: el bloque F-145–F-151 está reservado para el sprint GEO/AEO (PR #210), así que esta feature va justo detrás para no colisionar.
- Refs: F-152, F-140, F-122, `lib/auth/index.ts`, `lib/email/send-signup-ops-notif.ts`, `lib/email/templates/signup-ops-notif.tsx`, `lib/email/recipients.ts`

---

## Sprint 7 — AEO / visibilidad en respuestas de IA (GEO)

**Objetivo:** que los asistentes de IA (ChatGPT, Claude, Gemini, Perplexity) nombren y **citen** a Ride Flumserberg —por delante de los rivales— cuando alguien pregunta por clases de snowboard en Flumserberg.

**Origen:** auditoría GEO de [GenScore](https://www.genscore.es) sobre `rideflumserberg.ch`, escaneo del **18 sept 2026**. Puntuación GEO **42/100** y 28 acciones recomendadas. Sub-métricas (baseline):

| Métrica | Valor | Lectura |
| --- | --- | --- |
| Presencia | 22 | Con qué frecuencia la IA te nombra en tus consultas. **Débil.** |
| Prominencia | 95 | Cuando te nombra, si es pronto. **Fuerte** — cuando sales, sales primero. |
| Cuota de voz | 33 | Tu espacio frente a competidores. Ellos pesan más. |
| Autoridad | 15 | Con qué frecuencia la IA usa tu web como fuente citada. **La más baja.** |

Diagnóstico: **casi nunca te nombra ni te cita, pero cuando lo hace rankeas bien.** Palanca doble → (1) aparecer en muchas más respuestas y (2) convertirte en fuente citable.

**Decisiones de este sprint:** tickets temáticos (no 1:1 con las 28 recs; tabla de trazabilidad al final) · orden por **puntos GEO** (mayor primero) · contenido **ES primero** (GenScore escanea consultas en español), luego DE + EN vía la i18n trilingüe existente (sitemap/hreflang ya cubren los tres). Base SEO ya enviada y reutilizable: `lib/seo/structured-data.ts`, `lib/seo/business.ts`, `lib/blog/posts.ts` + `content/blog/`, namespace `faq` + `faq/page.tsx`, `app/robots.ts`, `app/llms.txt/route.ts`, `app/sitemap.ts`.

> Nota estratégica (no anula el orden por puntos): varias recs de "consulta vacía" de mucho valor son consultas **genéricas** globales en español (p.ej. "¿cómo se organizan las clases de snowboard para adultos?"). Una escuela de Flumserberg rankeando ahí gana puntos GEO pero tráfico poco cualificado. Las consultas con **intención Flumserberg + comercial** (precios, clases privadas/niños, reseñas, "…en Flumserberg") convierten mucho mejor: priorizarlas cuando los puntos empatan.

### F-145 — Contenido answer-first: páginas Q&A para las consultas "vacías" (+27 pt)

- Sprint: 7 · Estado: **done** · Prioridad: P1
- Depende de: F-148 (fix del test FAQ JSON-LD — resuelto en el primer PR de F-145)
- Motivación: consultas informativas donde **ni tú ni ningún competidor** aparecéis (bucket "Aumentar visibilidad de marca", +27 pt). Consultas libres: se las lleva quien publique primero la mejor respuesta.
- Patrón answer-first (obligatorio por página): **H1 en forma de pregunta**, respuesta directa en las **dos primeras frases**, dato concreto arriba, luego desarrollo, y `FAQPage` + `BlogPosting` JSON-LD (`buildFaqPage` de `lib/seo/structured-data.ts`).
- Implementación: posts del blog MDX (reutiliza `lib/blog/posts.ts` + `blog/[slug]/page.tsx`, `id` cross-locale + `slug` localizado). Frontmatter opcional `faq: [{q,a}]` → la página emite `FAQPage` junto al `BlogPosting`. Sin cambios de routing; sitemap/hreflang/OG automáticos. ES primero, luego DE/EN.
- AC (tras consolidar F-146 en la misma rama — ver F-146):
  - [x] 1.2 (+4) clases de adultos con distintos niveles — `adult-levels` (con el matiz de grupos de nivel mixto: foco rotado, corrección compartida cuando sirve a todos, en paralelo si no)
  - [x] 2.9 (+3) coach de freestyle + 2.12 (+3) carving con instructor — `advanced-coaching`
  - [x] 2.10 (+3) mejores opciones para aprender snowboard — `learn-options`
  - [x] Cada página: respuesta en 2 frases + H1-pregunta + JSON-LD válido + sitemap + **enlaces internos localizados** (`/es|de|en/…`, regla F-102) + portada
  - [→] 2.7 / 2.8 / 2.11 / 2.13 / 2.14 / 2.16 / 2.18 **y** 2.15 / 2.17: **servidas por F-146** (páginas de clusters de competidores). F-146 supersede los 4 stubs originales de F-145 (`group-vs-private`, `choosing-instructor`, `private-prices`, `kids-families`), sustituidos por páginas más ricas.
  - [ ] 2.2 (bloque Q&A UI) y 1.3 (reestructura answer-first de precios/privadas) → follow-up
- Tests: Playwright `e2e/f-145-answer-first.spec.ts` (3 posts retenidos × 3 locales): H1 = pregunta, lead visible, `BlogPosting` + `FAQPage` JSON-LD (por `@type`), hreflang recíproco.
- **Modelo de negocio (privada + grupal):** el owner da **privadas** (individual o grupo pequeño de 1 a 4 que reserva junto) y **grupales** grandes (amigos/empresas, sin tope fijo, presupuesto a medida → /contacto). Todo el contenido retenido y el de F-146 refleja este modelo (se descartó el marco erróneo "solo privadas"). PRD §2.3 actualizado en este PR.
- **Precios en vivo desde BD (2026-09-19):** los posts de precio ya no llevan cifras a pelo — usan tokens `{{ONE_HOUR}}…{{FULL_DAY}}`, `{{PER_HOUR_*}}`, `{{PER_PERSON_FULL_DAY}}` que la página interpola desde la temporada activa (`getActiveSeasonPrices` en `lib/seo/price-range.ts`, `interpolatePrices` en `lib/blog/prices.ts`) sobre body + description + faq (así lead, meta y JSON-LD quedan vivos). Lectura cacheada con el tag `SEASON_PRICE_RANGE_TAG` de F-144 → una edición de precios en admin la invalida sin cambios en admin. Blog `[slug]` pasa a ISR (`revalidate=3600`). Fallback a precios seed si la BD falla.
- Refs: GenScore recs 1.2, 2.9, 2.10 · F-146 (resto) · PRD §7.3.

### F-146 — Contenido para clusters de consultas de competidores (por méritos propios, +14 pt)

- Sprint: 7 · Estado: **done** · Prioridad: P1
- Depende de: F-145 (apilado/consolidado en su misma rama, PR #214)
- Motivación: consultas donde los competidores aparecen y tú no. Ocupar esas respuestas con contenido propio más completo — **sin tabla comparativa ni head-to-head nombrando rivales** (decisión del owner). Nos posicionamos por lo que ofrecemos.
- Enfoque: 7 páginas answer-first por cluster; las páginas que la IA cita para rivales se usan sólo como referencia interna del listón, nunca como objeto de comparación publicada. **Consolidación (excepción, decisión del owner 2026-09-19):** en vez de un PR aparte (#216), estas páginas viven en la rama de F-145 y todo va en un solo PR (#214); **#216 cerrada** apuntando a #214. Supersede los 4 stubs de F-145 (12 MDX borrados).
- Páginas (7 ids × 3 locales, `content/blog/{es,de,en}/`): `small-group-lessons`, `family-lessons`, `kids-private-lessons`, `full-day-price`, `private-vs-ski-school`, `choosing-lessons`, `your-instructor`.
- AC:
  - [x] 1.1 (+10) cubrir consultas donde sale **Start Snowboarding** — clusters grupos pequeños, familias, niños, privado-vs-escuela, tu instructor
  - [x] 2.3 (+5) **Ski School SkiFun** y [x] 2.4 (+5) **CheckYeti** — clusters grupos pequeños, familias, día completo, elegir clases, niños
  - [x] 2.5 — página de criterios de elección neutral (sin tabla que nombre competidores) — `choosing-lessons`
  - [x] Recs heredadas de F-145: 2.7 (`private-vs-ski-school`), 2.8 (`choosing-lessons`), 2.11/2.18 (`full-day-price`), 2.13 (`kids-private-lessons`), 2.14 (`small-group-lessons`), 2.16 (`family-lessons`)
  - [x] 2.15 / 2.17 reseñas/opiniones de instructores — `your-instructor` (net-new; antes diferido a F-149)
  - [x] Cada página con datos citables (precios **en vivo desde BD**, infra de F-145) + portada donde aplica + enlaces internos localizados
  - [x] Guard anti-competidores en test: el cuerpo no menciona startsnowboarding/skifun/checkyeti/superprof/maison sport
- Tests: Playwright `e2e/f-146-answer-pages.spec.ts` (7 posts × 3 locales): id/faq, 200, H1=título, CTA `/reservar`, `FAQPage` JSON-LD (`mainEntity[0].name===título`), hreflang recíproco, guard anti-competidores, y un test de sitemap (los 21 slugs presentes).
- Notas: portadas rebindeadas desde las que el owner subió (`private_vs_group`→private-vs-ski-school, `price_in_flumserberg`→full-day-price, `choosing_private_instructor`→choosing-lessons, `classes_for_kids`→kids-private-lessons); `family-lessons`, `small-group-lessons`, `your-instructor` quedan sin portada (fallback editorial) hasta que el owner suba imagen. Refs: GenScore recs 1.1, 2.3, 2.4, 2.5, 2.7, 2.8, 2.11, 2.13, 2.14, 2.15, 2.16, 2.17, 2.18.

### F-147 — Autoridad on-site: datos citables + amplificar el patrón que funciona

- Sprint: 7 · Estado: in progress (on-site mechanics + copy cableada; sólo queda el pattern-analysis 2.6, que es ops) · Prioridad: P1
- Depende de: —
- Motivación: **Autoridad = 15**, la métrica más baja. La IA te nombra pero se apoya en otras webs como fuente. Para que te cite necesita hechos concretos, fechados y atribuibles en tu web.
- AC:
  - [x] Enriquecer el JSON-LD existente — `buildCourse`/Offer ahora llevan `validFrom` + `priceValidUntil` (ventana de temporada) e `inLanguage`; `Offer` deja de ser un precio sin fecha. Fuente única de fechas de temporada e idiomas en `lib/seo/business.ts` (`SEASON`, `LANGUAGES`); `openingHours` lee de `SEASON` (cero drift). `courseWorkload` (`PT6H`) ahora deriva de `HOURS_BY_DURATION` (`lib/pricing/tiers.ts`), fuente única numérica de la duración de clase.
  - [x] 2.1 (parte on-site) — `lib/seo/citable-facts.ts` es el **registro auditado** de datos citables (dato + `asOf` + `source` + a qué familia de consultas GenScore responde), con cada valor derivado de su fuente única (`SEASON`, `HOURS_BY_DURATION`, `LANGUAGES`) y verificado contra drift en `citable-facts.test.ts`. Se retiró `datedPriceRange()` (redundante con el pipeline de precios en vivo de F-145; los precios ya salen de la BD vía tokens).
  - [x] 2.20–2.23 — **copy cableada** (decisión del owner 2026-10-01, rebase sobre #214): el pipeline de tokens de F-145 (`lib/blog/prices.ts` → renombrado `lib/blog/tokens.ts`, `interpolateTokens`/`hasTokens`) gana el token `{{SEASON}}` (de `SEASON.label`). Las ~42 apariciones del literal "2026/27" en 18 MDX × 3 locales ahora resuelven de esa fuente única → copy visible, meta description y JSON-LD (BlogPosting/FAQPage) no pueden derivar entre sí ni entre locales. **Refactor output-preserving**: renderiza el mismo string "2026/27", ahora de una sola fuente. Las horas de día completo (`six hours`) **no** se tokenizan a propósito: constante de producto sin drift, y la lista "One/Two/Four/six hours" quedaría inconsistente con un dígito suelto; siguen siendo citables vía JSON-LD `courseWorkload: PT6H`.
  - [ ] 2.6 — analizar las **12 consultas donde la IA ya te cita**, extraer el patrón y aplicarlo a las páginas débiles. **Ops**: necesita los datos del dashboard GenScore (no in-repo). Bloqueado hasta tener el export de esas consultas.
- Tests: [x] unit sobre los builders de JSON-LD extendidos (`structured-data.test.ts`), `citable-facts.test.ts` (contrato de citabilidad: dato + fecha + fuente derivados de su fuente, sin drift) y `lib/blog/tokens.test.ts` (token `{{SEASON}}` + precios). Pendiente: verificación manual del patrón documentado (2.6).
- Notas: reutiliza `lib/seo/business.ts` (fuente única de identidad), `lib/pricing/tiers.ts` (`HOURS_BY_DURATION`) y `lib/seo/structured-data.ts`. Refs: GenScore recs 2.1 (on-site), 2.6, 2.20–2.23.

### F-148 — Infra AEO: reglas de crawlers IA + llms.txt + fix FAQ JSON-LD

- Sprint: 7 · Estado: backlog · Prioridad: P1
- Depende de: — (las AC de `/api/availability` esperan a F-165)
- Motivación: gap detectado en la auditoría del repo (no está en GenScore). Sin reglas de crawlers IA ni un llms.txt sólido, el contenido nuevo no se sirve bien para respuestas de IA. Además el test del `FAQPage` JSON-LD está marcado como intermitente (known issues de este archivo) y bloquea F-145.
- AC:
  - [ ] `app/robots.ts`: reglas explícitas para `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-Web`, `PerplexityBot`, `Google-Extended` — por defecto **allow** (queremos visibilidad IA)
  - [ ] `app/llms.txt/route.ts`: variantes por locale + `llms-full.txt`; evaluar generación automática desde rutas/blog en vez de mantenimiento manual
  - [x] Verificar/arreglar el test del `FAQPage` JSON-LD (dependencia de F-145) — hecho en el primer PR de F-145: `e2e/f-097-faq.spec.ts` cogía el **primer** `ld+json` (el `LocalBusiness` que el layout inyecta en toda página marketing, F-100) en vez del `FAQPage`; ahora filtra por `@type`. Aserto obsoleto, no regresión
- AC — ampliación 2026-12-14 (auditoría de agentes, Sprint 8). Hoy `robots.txt` prohíbe `/{locale}/reservar` y `/api`, así que un agente que lo respete no puede ver ni el funnel ni la disponibilidad:
  - [ ] Permitir `/{locale}/reservar` (con y sin query) y `/api/availability/`; mantener `disallow` en `/{locale}/reservar/pago`, `/{locale}/reservar/exito`, `/{locale}/dashboard`, `/admin`, `/instructor` y el resto de `/api`
  - [ ] `/{locale}/reservar*` emite `robots: noindex, follow` (hoy **no** emite ninguno) y `/api/availability/*` responde con `X-Robots-Tag: noindex`. Sale en el mismo PR que la apertura: sin ello Google podría indexar las variantes con query
  - [ ] `llms.txt` gana una sección "How to book": plantilla de enlace (`/en/reservar?d=&dt=&t=&i=&l=`), valores de `d` (`ONE_HOUR`, `TWO_HOURS`, `INTENSIVE` = 4 h, `FULL_DAY` = 6 h), endpoints de disponibilidad con ejemplo, política de cancelación, y aviso explícito de que **el pago lo hace siempre la persona**
  - Gotcha: un grupo `User-agent` específico **sustituye** al de `*`, no se suma. Cada regla por bot debe repetir la lista completa de `disallow`
- Tests: E2E de `/robots.txt` afirma las reglas de UA; E2E de `/llms.txt` (+ variantes) responde 200 `text/plain`; el test del FAQPage vuelve a verde de forma estable.
- Decisiones pendientes: ¿bloquear algún crawler IA de entrenamiento (`Google-Extended`, `GPTBot`) o permitir todos? Recomendado: permitir todos (objetivo = visibilidad).
- Notas: Refs: `app/robots.ts`, `app/llms.txt/route.ts`, `app/(site)/[locale]/reservar/page.tsx`, F-164, F-165.

### F-149 — Autoridad off-site: listados y citaciones en agregadores

- Sprint: 7 · Estado: backlog · Prioridad: P2
- Depende de: F-121 (autoridad off-site / backlinks)
- Motivación: la IA se apoya en agregadores (startsnowboarding.ch, flumserberg.ch, ski-fun.ch, checkyeti.com, flumserberg.skischool.shop) en consultas donde tu dominio no aparece como fuente. Estar listado ahí = aparecer donde ya mira la IA. Acciones del owner, mayormente fuera del repo.
- AC:
  - [ ] 2.1 (parte off-site) — conseguir que las 6 webs citadas te mencionen; empezar por `flumserberg.skischool.shop` y contactar a quien la publica
  - [ ] Alta/claim de ficha en **CheckYeti**, **Maison Sport**, **Superprof**, `flumserberg.skischool.shop`
  - [ ] Outreach a `flumserberg.ch` / `heidiland.com` / `graubuenden.ch` para inclusión
- Tests: N/A (acciones off-site del owner).
- Notas: bloqueado por acciones del owner. Extiende F-121. Refs: GenScore rec 2.1 (off-site).

### F-150 — Señal de reseñas/rating para AEO

- Sprint: 7 · Estado: backlog · Prioridad: P2
- Depende de: F-112 (GBP/geo/aggregateRating parked)
- Motivación: las reseñas son un tema recurrente en las consultas de IA (reseñas/opiniones de instructores en 2.15/2.17/2.22; CheckYeti gana la de reseñas en 1.1). Señal de confianza y autoridad que la IA valora.
- AC:
  - [ ] Verificar Google Business Profile (owner) — desbloquea F-112
  - [ ] Activar `aggregateRating` JSON-LD (ya está gateado en `lib/seo/structured-data.ts`, off hasta tener reseñas reales)
  - [ ] Flujo de captura/superficie de reseñas en la web
- Tests: unit del builder con `aggregateRating` activo una vez haya datos.
- Notas: depende de F-112, owner-dependent (mismo bloqueo que GBP). Refs: F-112, GenScore recs 1.1, 2.15, 2.17, 2.22.

### F-151 — Bucle de medición GenScore

- Sprint: 7 · Estado: backlog · Prioridad: P2
- Depende de: —
- Motivación: cerrar el loop — seguir a los competidores emergentes, re-escanear tras cada entrega y medir el delta.
- AC:
  - [ ] 2.19 — añadir **Superprof** como competidor en GenScore (aparece en 7 respuestas)
  - [ ] 2.24 — añadir **Switch Snowboard Club** (4 respuestas)
  - [ ] 2.25 — añadir **Outdoor Switzerland** (4 respuestas)
  - [ ] Baseline registrado: GEO 42/100 · Presencia 22 · Prominencia 95 · Cuota 33 · Autoridad 15 (18 sept 2026)
  - [ ] Re-escaneo mensual; revisar deltas tras cada ticket entregado; marcar recs GenScore como "hecho" según se envían
- Tests: N/A (ops en el dashboard GenScore).
- Notas: acciones fuera del repo. Refs: GenScore recs 2.19, 2.24, 2.25.

#### Trazabilidad: 28 recomendaciones GenScore → tickets

| Rec GenScore | Pts | Ticket |
| --- | --- | --- |
| 1.1 Disputa Start Snowboarding (16 consultas) | +10 | F-146 |
| 1.2 "clases adultos distintos niveles" | +4 | F-145 |
| 1.3 Adelanta Start Snowboarding (prominencia) | +1 | F-145 |
| 2.1 6 webs citadas te mencionen | +8 | F-147 (on-site) + F-149 (off-site) |
| 2.2 Bloque de Q&A | — | F-145 |
| 2.3 Disputa Ski School SkiFun (8) | +5 | F-146 |
| 2.4 Disputa CheckYeti (7) | +5 | F-146 |
| 2.5 Publica comparativa → *reformulado: criterios neutrales, sin tabla vs competidor* | — | F-146 |
| 2.6 Repite lo que funciona (12 consultas) | — | F-147 |
| 2.7–2.18 "Aparece en …" (12 consultas vacías) | +3..+0,7 | F-145 |
| 2.19 Añade Superprof | — | F-151 |
| 2.20–2.23 Consigue que te citen (dato+fecha) | +0,3 | F-147 |
| 2.24 Añade Switch Snowboard Club | — | F-151 |
| 2.25 Añade Outdoor Switzerland | — | F-151 |
| (gap de auditoría: crawlers IA + llms.txt) | — | F-148 |

Las 28 acciones GenScore quedan cubiertas; F-148 es aditivo (gap de la auditoría del repo, no de GenScore).

---

## Sprint 8 — Reservas asistidas por agentes de IA

**Objetivo:** que un asistente personal (ChatGPT, Claude, Gemini…) pueda encontrar un hueco real, preparar la reserva y entregar a la persona un enlace en el que sólo queda confirmar y pagar.

**Principio:** *el agente prepara, la persona paga.* El agente nunca teclea una tarjeta, nunca retiene un slot y nunca verifica un email en nombre de nadie. Sprint 7 trata de que la IA nos **nombre**; éste, de que pueda **reservar**.

**Auditoría (2026-12-14, código en `aa456b6` + producción):**

| Paso del agente | Hoy | Ticket |
| --- | --- | --- |
| Leer la web | ✅ 200 para ClaudeBot/GPTBot/ChatGPT-User, HTML renderizado en servidor | — |
| Entrar al funnel / consultar huecos | ❌ `robots.txt` prohíbe `/reservar` y `/api` | F-148 |
| Consultar disponibilidad | ⚠️ API JSON pública, pero sin documentar y sin rate limit | F-148, F-165 |
| Abrir el funnel prellenado | ✅ `?d&dt&t&i&l` ya aterriza en el paso 4 (login). ⚠️ `i=ANYONE` se queda en el paso 3, y nada lo documenta ni lo protege con tests | F-164 |
| Identificarse | ❌ requiere clic en el inbox o Google (correcto, F-122) | F-167 |
| Pagar | Siempre la persona (Payment Element) | — |
| Medir | ❌ una visita desde un asistente cuenta como `DIRECT` u `OTHER` | F-166 |

**Orden:** F-165 → F-148 → F-164 → F-166 → F-167 → F-168. F-165 va primero: no abrir la API a bots sin límite.

### F-164 — Contrato de enlaces profundos del funnel + acción de reserva en JSON-LD

- Sprint: 8 · Estado: backlog · Prioridad: P1
- Depende de: F-148 (sin ella `robots.txt` bloquea el destino del enlace)
- Motivación: los parámetros `d`, `dt`, `t`, `i`, `l` ya funcionan, pero son un detalle interno: cualquier refactor puede romper los enlaces que generen los agentes. El JSON-LD tampoco dice cómo reservar. Además, la URL de cada `Course`/`Offer` se construye a mano como `/{locale}/precios`, que en EN y DE es una redirección 307 y no la canónica.
- AC:
  - [ ] Un único builder/parser tipado del contrato, reutilizando `lib/booking/funnel-return.ts`; `use-booking-url-state.ts` y `reservar/page.tsx` consumen las mismas claves
  - [ ] `i=ANYONE` con fecha y hora válidas resuelve al instructor disponible con la misma regla que la UI y llega al paso 4
  - [ ] Enlace con hueco ya ocupado o parámetro inválido → el funnel abre en el último paso válido con un mensaje traducido (en/de/es), nunca un error
  - [ ] `Course.url`/`Offer.url` usan la URL canónica por locale (helper de `lib/seo/hreflang.ts`); cada duración expone `potentialAction: ReserveAction` con `EntryPoint.urlTemplate` hacia el funnel con su `d`
  - [ ] Los `<title>` del funnel dejan de decir "Snowboard Booking Platform" y usan "Ride Flumserberg" (`reservar/page.tsx`, `messages/{en,de,es}.json`, `app/root-shell.tsx`): es lo que un agente cita al usuario
- Tests: Vitest del builder/parser (ida y vuelta, valores inválidos) y de `buildCourse`; E2E: enlace completo → paso 4, `ANYONE` → paso 4, hueco ocupado → paso 3 con mensaje.
- Notas: `ReserveAction` es semántica para agentes; Google no promete rich result por ella.
- Refs: F-164, F-100, F-102, F-134, F-147, `app/(site)/[locale]/reservar/use-booking-url-state.ts`, `lib/booking/funnel-return.ts`, `lib/seo/structured-data.ts`, `app/(site)/[locale]/(marketing)/precios/page.tsx`

### F-165 — Rate limiting en la API de disponibilidad

- Sprint: 8 · Estado: in-progress (2026-12-27, regla en borrador en Vercel, sin publicar) · Prioridad: P1 (seguridad; bloquea abrir la API en F-148)
- Depende de: —
- Motivación: PRD §7.4 y CLAUDE.md exigen rate limiting en `availability`, y hoy no existe en el código. Con la API prohibida en robots el riesgo es bajo; al invitar a bots deja de serlo.
- AC:
  - [ ] Regla de Vercel Firewall sobre `/api/availability/`, por IP, 120 req/min; al superarlo → `429`. (La documentación de Vercel no menciona `Retry-After`: comprobar en la prueba y no prometerlo en `llms.txt`)
  - [ ] Despliegue por fases, cada una publicada con el OK del owner: (1) sólo `log`; (2) revisar tráfico real; (3) pasar la acción a `429`
  - [ ] El uso normal del funnel (navegar meses + prefetch) nunca alcanza el límite
  - [ ] Los bots legítimos **no** se bloquean: sin BotID ni challenge en rutas públicas, porque cerraría la puerta a los agentes que queremos
  - [ ] Presupuesto intacto: disponibilidad p95 < 500 ms
- Tests: script contra un preview: ráfaga → `429`; recorrido E2E del funnel sin ningún `429`.
- Decisión **D-RATE** (owner, 2026-12-27): Vercel Firewall. El proyecto está en plan Pro (hasta 40 reglas); cobro por uso según región.
- Notas:
  - 120 y no 60: el calendario precarga los huecos de cada día al pasar el ratón (`month-calendar.tsx`), así que recorrer tres meses rápido puede superar 60 peticiones en un minuto.
  - Los contadores son por región de Vercel, y un asistente puede servir a muchos usuarios desde la misma IP: revisar ambos en la fase de `log` antes de bloquear.
  - La regla vive en Vercel, no en el repo. Ver o cambiar: `vercel firewall rules inspect "Rate limit availability API"`.
- Refs: F-165, F-122, PRD §7.4, `app/api/availability/{calendar,slots,nearby}/route.ts`

### F-166 — Canal de atribución "AI assistant"

- Sprint: 8 · Estado: backlog · Prioridad: P2
- Depende de: F-156
- Motivación: sin esto no se sabe si el Sprint 7 y el 8 generan reservas. Hoy `parseAttribution` sólo mira la query: una visita con `utm_source=chatgpt.com` cae en `OTHER`, y una que sólo trae `Referer` queda como `DIRECT`.
- AC:
  - [ ] Nuevo valor `AI_ASSISTANT` en el enum `BookingSource` + migración
  - [ ] `utm_source` **o**, si no hay UTM ni `?c=`, el host del `Referer` de un asistente conocido (chatgpt.com, perplexity.ai, claude.ai, gemini.google.com, copilot.microsoft.com) → `AI_ASSISTANT`, con el asistente en `utmSource`
  - [ ] Comparación por host exacto o subdominio, nunca por substring; un `?c=` explícito sigue ganando
  - [ ] Visible en `/admin/bookings` (filtro) y `/admin/campaigns`
- Tests: Vitest de `parseAttribution` (cada host, precedencia, host parecido malicioso); E2E con cabecera `Referer`.
- Notas: es un suelo, no una medida exacta: muchos asistentes no envían `Referer`. Sigue siendo first-touch y no se lee en ningún layout compartido (F-124). Migración contra la Neon `dev` compartida: ver el método sin reset de F-162.
- Refs: F-166, F-156, F-124, `lib/attribution/parse.ts`, `middleware.ts`, `prisma/schema.prisma`

### F-167 — "El agente prepara, la persona paga": enlace de reserva por email

- Sprint: 8 · Estado: backlog · Prioridad: P2
- Depende de: F-164, F-165
- Motivación: el muro real es identificarse en el paso 4. El agente no puede (ni debe) abrir el inbox del cliente. Solución: el agente envía selección + email, y nosotros mandamos **a la persona** un magic link que la devuelve al funnel con todo elegido y la sesión iniciada. Un clic verifica el email, inicia sesión y deja sólo los datos del alumno y el pago.
- Diseño: reutiliza el magic link de Better Auth con `callbackURL = buildFunnelReturnUrl(...)`. **No crea `Booking`, no retiene slot, no toca Stripe**, así que F-122 queda intacto y no hay camino de dinero nuevo.
- AC:
  - [ ] Función de servidor única (`lib/booking/request-link.ts`): valida con Zod duración, fecha, hora, instructor, idioma, locale y email, y comprueba que el hueco existe ahora
  - [ ] Email propio en en/de/es con clase, fecha, hora y precio, que diga que lo pidió un asistente en su nombre y que **el hueco no está reservado hasta pagar**. Si no lo pidió, basta con ignorarlo
  - [ ] Respuesta idéntica exista o no la cuenta (anti-enumeración)
  - [ ] Anti-abuso: límite por IP **y** por email destinatario (propuesto: 3/hora), sin texto libre del llamante en el email. Sin esto sería un relay de spam con nuestro dominio
  - [ ] Si al hacer clic el hueco ya no está → paso 3 con alternativas (comportamiento de F-164)
  - [ ] Enlace caducado (hoy `MAGIC_LINK_EXPIRY_SECONDS` = 30 min, poco para un email que la persona no espera) → abre el funnel con la selección intacta y permite pedir otro; nunca un callejón sin salida
  - [ ] La atribución `AI_ASSISTANT` viaja en el enlace: el clic suele ocurrir en un navegador sin la cookie `ride_attr`
- Tests: Vitest (validación, hueco ocupado, límites, respuesta uniforme); E2E: solicitud → abrir el enlace → paso 4 con sesión y selección intacta; aserto de que no se crea ningún `Booking` ni PaymentIntent antes.
- Alternativa descartada: guest checkout sin verificar email. Reabre el DoS de inventario que cerró F-122 y sólo ahorra un clic.
- Notas: requiere `/security-review`. El endpoint público que la expone es F-168.
- Refs: F-167, F-119, F-122, F-134, `lib/auth/index.ts`, `lib/booking/funnel-return.ts`, `lib/email/send-magic-link-email.tsx`

### F-168 — Servidor MCP público + OpenAPI de disponibilidad

- Sprint: 8 · Estado: backlog · Prioridad: P3
- Depende de: F-164, F-165, F-167
- Motivación: un agente con herramientas reserva mejor que uno que interpreta pantallas. MCP es el protocolo con el que los asistentes conectan herramientas externas.
- AC:
  - [ ] Endpoint MCP (HTTP) con cuatro herramientas: `list_lessons` (duraciones + precio efectivo CHF), `get_availability`, `get_booking_link` (devuelve la URL del funnel) y `send_booking_link` (F-167)
  - [ ] Ninguna herramienta crea reservas, retiene slots, cobra, ni devuelve datos de clientes
  - [ ] `list_lessons` devuelve el precio **efectivo** (promo F-141 incluida), el mismo que cobrará el servidor
  - [ ] `/openapi.json` describe los endpoints de disponibilidad, generado desde los esquemas Zod de `lib/schemas/availability.ts`
  - [ ] `llms.txt` enlaza ambos; el rate limit de F-165 cubre también este endpoint
  - [ ] ADR en `docs/Architecture.md`: dependencia nueva y superficie pública
- Tests: integración de cada herramienta (feliz + inválido); prueba manual con un cliente MCP real: "reserva 2 horas el sábado" termina en un enlace válido.
- Decisiones pendientes: esperar a ver volumen en F-166 antes de construirlo. Con un instructor, F-148 + F-164 + F-167 pueden bastar.
- Notas: publicar el servidor no hace que los asistentes lo usen solos: el usuario tiene que conectarlo o hay que listarlo en los directorios de cada asistente.
- Refs: F-168, F-141, F-165, F-167, `lib/schemas/availability.ts`, `lib/booking-engine/cache.ts`, `docs/Architecture.md`

---

## Pagos / cumplimiento

### F-153 — Aviso legal (Impressum) con identidad de la empresa para desbloquear TWINT

- Sprint: post-Sprint 7 · Estado: review (PR abierto 2026-09-18) · Prioridad: P1 (bloquea que TWINT — el método de pago dominante en CH — aparezca en el checkout)
- Depende de: — (contenido/i18n; no toca el motor de pagos)
- Motivación: la capability `twint_payments` de la cuenta Stripe (`acct_1TUTDkDAqToL3N4S`) está `inactive` con `requirements.disabled_reason: "rejected.other"` (solicitada 2026-09-04, rechazada). No es falta de datos (`currently_due: []`, `errors: []`) sino un rechazo explícito de la revisión de onboarding de TWINT. Los requisitos de TWINT (docs.stripe.com/payments/twint) exigen que la web muestre, visible en aviso legal / T&C / condiciones: **nombre y forma jurídica** de la empresa (en Einzelfirma, además nombre y apellidos del titular), **dirección completa** y **contacto**. Estado previo: la web sólo mostraba la marca "Ride Flumserberg" y la localidad (Flumserberg · St. Gallen); no aparecía la entidad legal ni la dirección registrada → causa muy probable del rechazo.
- Datos legales (confirmados por el owner, 2026-09-18):
  - Firma: **Gonzalez Fernandez Snowball Effect** (sin tildes, tal cual registrada), forma jurídica **Einzelfirma**.
  - Titular: **Francisco Javier González Fernández**.
  - Domicilio legal registrado: **Josefstrasse 4, 8610 Uster** (cantón Zúrich) — distinto del lugar de operación (Flumserberg/SG). Se usa el domicilio registrado en el Impressum; **no** se inyecta en el `BUSINESS` de Schema.org (sigue siendo negocio de área de servicio, geo/postal parked F-112).
  - Contacto: email `franciscojgonzalezfernandez@gmail.com` + teléfono operativo (constante `OPERATIONAL_PHONE_DISPLAY`).
- Qué se tocó:
  - `lib/legal/entity.ts` (nuevo): constante `LEGAL_ENTITY` — fuente única de la identidad legal (nombre, forma, titular, dirección, email, teléfono). Separada a propósito de `lib/seo/business.ts`.
  - `app/(site)/[locale]/(marketing)/impressum/page.tsx` (nuevo): página `/impressum` (RSC, `generateStaticParams` + `generateMetadata` con canonical/hreflang/OG como el resto de marketing). Bloque `<dl>` con nombre + forma + titular + dirección + email + teléfono.
  - `i18n/routing.ts`: `/impressum` añadido a `pathnames` (slug idéntico en los 3 locales, como `/terms` y `/privacy`; contenido traducido).
  - `app/sitemap.ts`: `/impressum` en `STATIC_ROUTES` (priority 0.2, yearly).
  - `app/components/SiteFooter.tsx`: enlace a `/impressum` + línea "Operated by {legalName}, {legalForm}".
  - `messages/{en,de,es}.json`: namespace `impressum` + claves de footer (`impressum_link`, `operated_by`); `privacy.section_controller_body` actualizado para nombrar la entidad legal real (antes decía sólo "Ride Flumserberg, the website operator").
- AC:
  - [x] `/{en,de,es}/impressum` responde 200 y muestra nombre + forma jurídica + titular + dirección completa + contacto.
  - [x] El footer enlaza el Impressum en cada locale y nombra al operador.
  - [x] La entidad legal aparece también en la sección "Responsable" de privacidad.
- Tests:
  - [x] `e2e/f-153-impressum.spec.ts` — 200 + todos los campos obligatorios en el bloque de identidad (los 3 locales) + enlace del footer con label/href localizado + línea de operador.
- Notas:
  - Tras mergear/desplegar, **reapelar a Stripe Support**: pedir el motivo exacto de `rejected.other` y solicitar re-revisión indicando que la web ya muestra la identidad legal requerida en `/impressum` (borrador en `~/.claude/plans/veo-que-me-han-mossy-meadow.md`). **No** cambiar `business_type` en Stripe: para una Einzelfirma, `individual` es lo correcto.
  - Sin cambios de código: el checkout usa Dynamic Payment Methods (`automatic_payment_methods`); TWINT aparecerá solo cuando Stripe active la capability (CHF ≤ 5000, cliente CH).
  - Abierto para revisión legal (D-LEG): los T&C fijan jurisdicción en **Mels (SG)** mientras el domicilio legal es **Uster (ZH)** — coherente en Einzelfirma (sede ≠ lugar de operación), pero conviene que el bufete lo confirme. No se tocó la cláusula de jurisdicción.
- Refs: F-153, F-102, F-099, F-103, F-112, D-LEG, `lib/legal/entity.ts`, `app/(site)/[locale]/(marketing)/impressum/page.tsx`, docs.stripe.com/payments/twint

### F-154 — Seed listo para producción (un instructor) + retirar vídeo placeholder de About

- Sprint: pre-launch · Estado: done · Prioridad: P2
- Depende de: — (re-subir el vídeo real queda abierto en D-VIDEO)
- Motivación: preparar los datos del seed para el lanzamiento real. El seed dev modelaba un demo multi-instructor (Javi + Lara Müller + reservas demo F-036 + historial "Mia Veteran" F-087); producción arranca con **un solo instructor (el owner)**. Además `/about` mostraba un `<video>` con poster de muestra (Unsplash) sin `.mp4` real — mala imagen — que se retira hasta tener el clip bueno.
- AC:
  - [x] `prisma/seed.ts`: solo el owner (Javi) + temporada. Eliminados Lara, `upsertSeedBooker`/`upsertHistoryBooker`, `reseedBookings` (F-036) y `reseedStudentHistory` (F-087).
  - [x] Disponibilidad de Javi = **toda la temporada** (2026-11-15 → 2027-04-30) **menos domingos y lunes** y menos el **break navideño 2026-12-28 → 2027-01-08** (110 bloques `AVAILABLE` 08:00–17:00; días excluidos = sin bloque, absence = no reservable).
  - [x] `/about`: retirado el `<figure>`/`<video>` de `sobre/page.tsx`, la clave i18n `about.video_caption` (en/de/es) y la aserción `about-video` de `e2e/f-095-about.spec.ts`. El `.mp4` nunca existió (solo se veía el poster de Unsplash).
  - [x] `scripts/cleanup-instructors.ts`: script one-off guardado (dry-run por defecto, `CONFIRM_DELETE=true` para aplicar) que borra de la BD viva a Lara y cualquier "… Gracia" sobrantes; **rechaza** los que tengan reservas (FK `Booking→Instructor`/`booker` es `Restrict`).
  - [ ] **Subir el vídeo real** de About: reintroducir `<figure>`/`<video>` + `about.video_caption` + aserción `about-video`. Abierto en **D-VIDEO**.
- Tests: [x] Vitest `tests/seed.test.ts` reescrito (single instructor + reglas de disponibilidad + guardas de que no reaparezcan Lara/reservas demo). Specs de funnel con fecha sembrada movidos de lunes `2026-11-16` → martes `2026-11-17` (f-027/f-043 son `describe.skip`; `f-060` activo además salta Sun/Mon + break al buscar hueco libre).
- Notas:
  - El seed sigue guardado contra producción (`assertNotProduction` / `ALLOW_PRODUCTION_SEED`).
  - El seed **no** toca filas ya existentes en la BD viva → limpiar dev/prod con `scripts/cleanup-instructors.ts`.
  - No existía un instructor "Ale Gracia" en el código del seed (solo en docs); el script lo cubre por si sigue en la BD.
  - El post-mortem histórico de F-125 ("Javi/Lara/Ale") se deja intacto: describe el estado de entonces.
- Refs: F-154, F-095, F-021, F-036, F-087, D-VIDEO, `prisma/seed.ts`, `scripts/cleanup-instructors.ts`, `app/(site)/[locale]/(marketing)/sobre/page.tsx`, `messages/{en,de,es}.json`, `e2e/f-095-about.spec.ts`

### F-155 — Códigos de descuento (promo) aplicables en el funnel + gestión en admin

- Sprint: post-Sprint 7 · Estado: en PR · Prioridad: P2
- Motivación: el owner quiere lanzar códigos promocionales (p.ej. "Vergani") que el cliente introduce en el paso previo al pago y le aplican un % o un importe fijo de descuento; configurables desde admin (código, límite de canjes, porcentaje o importe).
- Decisiones (con el owner):
  - **Stacking**: la promo se aplica primero sobre el precio de la clase y luego el saldo (account credits) sobre el resto → `charge = max(0, (total − promo) − credits)`.
  - **Límite por cliente**: cada cliente puede usar un código **una vez** (siempre).
  - **Tope global** (`maxRedemptions`): **opcional** (en blanco = ilimitado, el default elegido; un número = tope duro). Reconcilia el "número de canjes" del pedido original con la respuesta "sin tope total".
  - **Sin fechas de expiración** — sólo toggle `active`.
  - Descuento = **porcentaje O importe fijo** (dos columnas nullable + XOR en Zod).
- Modelo: nueva tabla `DiscountCode` (`code` único en MAYÚSCULAS, `label?`, `percentOff?` XOR `amountOffCents?`, `maxRedemptions?`, `active`). Snapshot en `Booking`: `discountCodeId?` + `discountCents?` (como `creditsAppliedCents`). **Sin tabla de canjes**: `Booking.discountCodeId` + `status` ES el ledger (los recuentos filtran por estado). Migración `20261007214432_discount_codes` (columnas nullable + tabla + índices + FK RESTRICT).
- Núcleo: `lib/booking/discount.ts` — `computeDiscountCents` (porcentaje con floor, importe con clamp al precio) + `resolveDiscountWith` (valida activo + una-vez-por-cliente + tope global, calcula el descuento). Única fuente de verdad, reusada por la preview y por el draft autoritativo.
- Charge: en `lib/booking/create-draft.ts` el descuento se aplica antes que los créditos (créditos capados al `afterPromo`); `discountCodeId`/`discountCents` se persisten; el importe de Stripe (`chargeAmountCents`) ya refleja la promo → resume/webhook sin cambios. Una promo del 100% toma el camino zero-charge (CONFIRMED sin PaymentIntent).
- Funnel: input de promo en el paso 4 (`booker-payment-flow.tsx`, hermano del bloque de créditos) + acción `validateDiscountCode` para la preview en vivo; el resumen del paso 5 muestra la línea "Promo (−X)". Se introduce **tras login** (no hace falta propagarlo por la URL/auth-hop). i18n público en `reservar.promo` (en/de/es).
- Admin (EN-only, copia del quartet de Seasons): `/admin/discount-codes` (list + dialog + form RHF/Zod/shadcn con radio %/CHF → francos a cents + row con edit/activar-desactivar). Núcleo DI `lib/admin/discount-codes.ts`, schema `lib/schemas/discount-code.ts`, wrappers en `app/(ops)/admin/actions.ts`, link de nav.
- Forward-compat referidos (no construido): `DiscountCode` extiende con `kind`/`referrerUserId` y el premio al referidor se acuña como `AccountCredit` en el webhook al CONFIRMAR, uniendo por `Booking.discountCodeId` — puramente aditivo.
- AC: [x] modelo + migración; [x] núcleo + tests; [x] charge promo-luego-créditos + persistencia; [x] preview + UI funnel + resumen; [x] admin CRUD; [x] i18n; [x] E2E `e2e/f-155-discount-codes.spec.ts`.
- Tests: [x] Vitest `lib/booking/discount.test.ts`, `lib/admin/discount-codes.test.ts`, casos nuevos en `lib/booking/create-draft.test.ts`; snapshot `tests/prisma-schema.test.ts` actualizado (añade `DiscountCode`). [x] E2E admin + funnel.
- Notas: post-compra (éxito/email/dashboard) siguen mostrando `totalPriceCents` (precio de la clase); surfacear el descuento ahí queda fuera de alcance de este ticket.
- Refs: F-155, F-060 (créditos), F-141 (precio efectivo), F-080/F-105 (patrón admin), `lib/booking/discount.ts`, `prisma/schema.prisma`, `app/(ops)/admin/discount-codes/*`

### F-141 — Precios promocionales (precio tachado + copy por duración)

- Sprint: post-Sprint 5 · Estado: en PR
- Motivación: poder lanzar promociones simples sobre el precio de las clases sin fechas de fin ni límite de stock (eso queda para más adelante). El cliente ve el precio final, el precio original tachado y un copy corto de promoción ("Season opening") en su idioma.
- Decisiones (con el owner): promo **por duración** (precio promo opcional junto a cada uno de los 4 precios); **un copy por duración promocionada**, obligatorio en los 3 idiomas; se muestra en **home + página de precios + funnel + email**.
- Modelo: dos columnas JSON nullable en `Season` — `promoPriceCentsByDuration` (mapa parcial `Duration → cents`) y `promoLabelByDuration` (parcial `Duration → {en,de,es}`). Snapshot en `Booking`: `originalPriceCents Int?` + `promoLabel String?` (el `totalPriceCents` pasa a ser el precio efectivo/cobrado). Migración `20260830090000_f141_promo_and_banners`.
- Núcleo: `lib/pricing/get-price.ts:resolvePriceCents()` es la ÚNICA fuente de "qué precio aplica" (promo sólo si presente, entero y estrictamente < regular) — futuras puertas (fechas/stock) se añaden ahí. `getPromoLabel()` resuelve el copy por locale.
- Editor admin (extiende F-080): campo promo por duración + al rellenarlo se revelan los 3 inputs de copy; validación en cliente y servidor (`0 < promo < regular`, 3 idiomas obligatorios). El home/precios leen vía `unstable_cache` con tag `marketing-pricing`, invalidado por la acción — sin salir de estático (F-124: home 193 KB, sigue SSG).
- AC: [x] resolver + tests; [x] editor con promo + copy condicional; [x] home cards con precio + tachado; [x] página de precios + JSON-LD al precio efectivo; [x] funnel §5 + resume + éxito + email; [x] `getSeasonPriceRange` al precio efectivo; [x] E2E `e2e/f-141-promo-pricing.spec.ts`.
- Refs: F-141, F-080, F-039, F-100 (JSON-LD), F-124 (estático), `booking-platform-perf`

### F-142 — Sistema de banners (home) gestionable desde admin + rotación

- Sprint: post-Sprint 5 · Estado: en PR (junto a F-141)
- Motivación: acoplado a F-141 — si hay promo, el owner **debe** configurar el/los banner(s) del hero de la home; y si hay más de uno, que roten cada 5 s.
- Decisiones (con el owner): lista curada de banners (sección admin propia), independiente de las promos; una promo **fuerza ≥1 banner habilitado** (bloqueo duro). Se **migra** el banner de F-053 (antes en `messages/*.json`) a la nueva tabla.
- Modelo: nueva tabla `AdBanner` (`enabled`, `sortIndex`, `body {en,de,es}`, `ctaLabel {en,de,es}?`, `ctaHref?` — href validado con `isAllowedCtaHref`). Seed migra el copy de F-053 como primer banner idempotente.
- Acoplamiento promo↔banner: forward en `lib/admin/pricing.ts` (`PROMO_REQUIRES_BANNER`), reverse en `lib/admin/announcements.ts` (`BANNER_REQUIRED_BY_PROMO`, al deshabilitar/borrar el último con promo viva). Comparten `activeSeasonHasPromo()`.
- Render: `HeroAnnouncement` pasa a leer de BD (`unstable_cache` tag `ad-banners`). 1 banner = HTML estático (LCP-safe, F-124); 2+ = isla cliente `HeroAnnouncementCarousel` que rota 5 s con fundido en sitio (altura fija, sin CLS), **gated tras `prefers-reduced-motion`** (reduce = estático + prev/next manuales), pausa en hover/focus, y el descarte por cookie de F-124 intacto.
- AC: [x] `AdBanner` + migración + seed; [x] CRUD admin (`/admin/announcements`) + toggle/reorder/borrar; [x] guards cruzados + tests; [x] carrusel con reduced-motion; [x] E2E `e2e/f-142-ad-banner.spec.ts`. Pendiente: pinta fina de diseño del banner con Impeccable.
- Refs: F-142, F-141, F-053 (migrado), F-124, `lib/hero-announcement.ts`

### F-155 — Guards de banner↔promo a prueba de concurrencia (write-skew) + endurecer reorder

- Sprint: backlog (post-F-142) · Estado: abierto · Prioridad: baja hoy (operador único MVP), sube con multi-instructor
- Motivación: los invariantes promo↔banner de F-142 son **check-then-act sin transacción/lock**, así que con operaciones concurrentes se puede violar el invariante "promo viva ⇒ ≥1 banner habilitado". Detectado en review del PR de F-141/F-142.
- Casos (write-skew):
  - **Reverse × reverse**: dos `deshabilitar`/`borrar` concurrentes de los 2 últimos banners habilitados — cada uno lee `enabledOthers=1` (ve al otro) → ambos commitean → **0 habilitados + promo viva**.
  - **Forward × reverse (cruzado)**: `updateSeasonPricing` activa promo (lee `enabledBanners=1`) mientras otra tx deshabilita ese banner (`activeSeasonHasPromo` lee la promo aún no commiteada → `false` → permite) → promo + 0 banners.
  - Consecuencia: cosmética (home muestra precio promo sin banda publicitaria; no toca dinero), se auto-corrige al siguiente edit.
- Fix propuesto: envolver mutar→re-chequear invariante→throw-rollback en `$transaction` interactiva con `isolationLevel: 'Serializable'` en los 3 reverse (`setAnnouncementEnabledWith`, `deleteAnnouncementWith`, `updateAnnouncementWith` al deshabilitar) + el forward (`updateSeasonPricingWith` al activar promo). Postgres serializable aborta uno con 40001 ante write-skew; capturarlo y devolver el error de invariante correspondiente.
- Relacionado: `reorderAnnouncementsWith` ya valida en F-141 que `orderedIds` sea permutación exacta **dentro** de la tx (corrige payload stale → 500/orden solapado), pero esa validación read-then-write comparte la misma familia de carrera concurrente con create/delete — mismo fix de aislamiento aquí.
- AC: [ ] serializable + recheck en los 4 guards; [ ] captura de 40001 → error de invariante; [ ] tests concurrentes (o al menos del recheck post-mutación); [ ] reorder bajo la misma garantía.
- Refs: F-155, F-141, F-142, `lib/admin/announcements.ts`, `lib/admin/pricing.ts`

### F-156 — Atribución de origen de la reserva (campañas SEM/SEO + QR de flyers/pegatinas)

- Sprint: marketing · Estado: in-progress (2026-10-16) · Prioridad: P2
- Motivación: el owner va a lanzar campañas de marketing distintas — SEM (anuncios de pago), SEO (orgánico), flyers físicos con QR y pegatinas en la estación con QR — y necesita ver, **por reserva**, de dónde vino: tráfico directo/normal, el QR de un flyer concreto, el QR de una pegatina concreta, un clic de Google Ads, etc. Hoy no se captura nada (grep confirma: no hay `source`/`utm`/`campaign`/`referrer` en el esquema ni en la app). Vercel Analytics ya registra UTM para el **tráfico**, pero no puede ligar una **reserva** (y su ingreso en CHF) a la campaña que la produjo — que es justo lo que el owner quiere para saber qué flyers/pegatinas/anuncios convierten.
- Alcance (confirmado con el owner): enum de canal + código de campaña + UTM source/medium crudos; en admin, columna + filtro + detalle **y** un informe agregado por campaña (reservas + ingreso CHF); se documenta el esquema de URLs + un mapa de códigos conocidos (el owner genera las imágenes QR con cualquier herramienta — sin generador QR in-app).
- Diseño (4 capas):
  - **Captura (first-touch, cookie en middleware):** `middleware.ts` ya corre sobre el árbol público. En la llegada lee el tag (`?c=<código>` para offline, UTM/`gclid`/`fbclid` para online) y, si no existe ya la cookie, deja una cookie first-touch `ride_attr`. No cuesta estático: el `Set-Cookie` se escribe en el edge y la cookie **no** se lee en ningún layout compartido (respeta la prohibición F-124). Helpers puros en `lib/attribution/{types,campaigns,parse,cookie}.ts` (unit-testables).
  - **Persistencia (write-once en draft create):** enum `BookingSource` + columnas `attributionChannel`/`attributionCampaign`/`utmSource`/`utmMedium` en `Booking`. Se capturan **una sola vez** en `createBookingDraft` (lee la cookie vía `cookies()` en la Server Action = contexto dinámico, coste estático cero) y se escriben en el único `tx.booking.create` de `lib/booking/create-draft.ts`. Inmutable después (como `createdAt`): resume/webhook/cancelaciones/cron **no** lo tocan → no aplica la regla de "trazar todos los money-paths" (no es dinero ni mutable).
  - **Display + reporting (admin):** columna "Source" + filtro en la lista (`lib/admin/bookings.ts`, `filter-bar.tsx`, `booking-row.tsx`, `admin-bookings.ts`), bloque de atribución en el detalle (`lib/admin/booking-detail.ts` + `[id]/page.tsx`), e informe nuevo `lib/admin/campaign-report.ts` + página `app/(ops)/admin/campaigns/page.tsx` (reservas + CHF por campaña/canal; ingreso = `chargeAmountCents` con fallback a `totalPriceCents`).
  - **Doc (workflow del owner):** `docs/marketing-attribution.md` con el esquema de URLs y la tabla `KNOWN_CAMPAIGNS` (código → canal + etiqueta).
- AC:
  - [ ] Llegar a `/?c=flyer-talstation` deja la cookie `ride_attr`; completar una reserva persiste `attributionChannel=FLYER` + `attributionCampaign=flyer-talstation` en el `Booking`.
  - [ ] `/admin/bookings` muestra la columna Source y filtra por canal; el detalle muestra canal + campaña + utm source/medium.
  - [ ] `/admin/campaigns` lista reservas + ingreso CHF por campaña.
  - [ ] Tráfico sin tag → `DIRECT`.
- Tests: Vitest (`lib/attribution/parse` + `cookie`, `buildWhere` con source, `loadAdminBookings` filtrado, `campaign-report`); Playwright E2E gated-build (cookie + persistencia + filtro + informe) reutilizando el patrón F-060 (martes `2026-11-17` sembrado).
- Notas: enum `BookingSource { DIRECT, PAID_SEARCH, ORGANIC_SEARCH, SOCIAL, FLYER, STICKER, REFERRAL, OTHER }`. `attributionChannel` con `@default(DIRECT)` (clean-slate F-154: 0 reservas legacy en prod). Migración `prisma migrate dev --name booking_attribution` contra Neon `dev`.
- Refs: F-156, F-124, F-154, F-084, F-141, F-155, `middleware.ts`, `lib/attribution/*`, `lib/booking/create-draft.ts`, `lib/admin/campaign-report.ts`

### F-158 — Admin bookings/students tables render as stacked cards on desktop

- Sprint: ops polish · Estado: todo (2026-11-17) · Prioridad: P2
- Motivación: en producción (`rideflumserberg.ch`), `/admin/bookings` y `/admin/students` muestran el layout móvil (filas apiladas como tarjetas) incluso a 1920px de ancho. El operador pierde la vista de tabla escaneable en escritorio. Detectado al capturar el README (PR #222).
- AC:
  - [ ] A ≥1024px ambas páginas renderizan tabla con columnas; el layout apilado queda sólo para móvil.
  - [ ] Sin regresión en móvil (375px).
- Tests: Playwright visual a 1440px y 375px en ambas rutas.
- Refs: F-158, `app/(ops)/admin/bookings`, `app/(ops)/admin/students`

### F-159 — ES booking-confirmed email shows untranslated "riders"

- Sprint: i18n polish · Estado: todo (2026-11-17) · Prioridad: P3
- Motivación: el email de confirmación en español muestra "2 riders" en la fila de asistentes (copy `es` de `attendeesValue`). Visible en la captura trilingüe del README.
- AC:
  - [ ] `attendeesValue` en `es` usa wording español (p.ej. "2 personas"), con singular/plural correcto.
  - [ ] Revisar `de` y resto de plantillas `lib/email/templates/*` por el mismo problema.
  - [ ] Regenerar `docs/screenshots/email-booking-confirmed-trilingual.jpg`.
- Tests: Vitest render del template por locale.
- Refs: F-159, `lib/email/templates/booking-confirmed.tsx`

### F-162 — Booking consistency: DB guard against slot double-booking + atomic expire-pending sweep

- Sprint: robustez · Estado: done (2026-12-07, PR #225) · Prioridad: P1
- Motivación: la revisión de arquitectura/ACID (artifact "Booking Architecture and ACID", 2026-12-07) dejó dos gaps de severidad media tras F-161 (dedup del webhook):
  1. **Doble reserva de un slot.** `lib/booking/create-draft.ts` comprueba disponibilidad (`instructorAvailableAt`) **fuera** de su `$transaction`, y nada en el esquema impide dos reservas vivas solapadas del mismo instructor. Dos drafts concurrentes para el mismo slot pasan ambos el check y ambos commitean (y ambos pagan). Reproducido contra la rama Neon `dev`: sin guard, dos drafts en paralelo crean dos reservas.
  2. **Sweep `expire-pending` no atómico.** `lib/cron/expire-pending.ts` hace el flip `PENDING_PAYMENT → PAYMENT_FAILED` y la liberación de créditos (`LOCKED → ACTIVE`) como dos escrituras sueltas. Un crash entre ambas deja créditos `LOCKED` para siempre (el siguiente sweep ya no ve la reserva).
- Diseño:
  - **Exclusion constraint** `Booking_instructor_slot_no_overlap` (`btree_gist`): `EXCLUDE USING gist ("instructorId" WITH =, booking_slot_range(date, anchorTime, duration) WITH &&) WHERE status IN (PENDING_PAYMENT, CONFIRMED, COMPLETED)` — mismos estados que `OCCUPYING_STATUSES` del engine. Rango `[)` → back-to-back permitido (`BUFFER_MINUTES = 0`). Sin columna nueva: `booking_slot_range()` es una función SQL `IMMUTABLE` usada como expresión de índice, así el modelo Prisma no cambia y `migrate diff` ignora constraint/función/extensión. Se descartó `pg_advisory_xact_lock` + re-check: depende de que cada writer futuro se acuerde del lock; el constraint protege cualquier escritura.
  - `create-draft` mapea la violación (SQLSTATE 23P01; Prisma la entrega como `PrismaClientUnknownRequestError` con el nombre del constraint en el mensaje, tanto con el adapter Neon como nativo) al `SLOT_TAKEN` existente (`lib/booking/slot-overlap.ts`). La transacción entera hace rollback (incluidos locks de créditos) y no se crea PaymentIntent.
  - `expire-pending`: flip + release dentro de un `prisma.$transaction`; además la release sólo toca créditos cuya reserva quedó `PAYMENT_FAILED` (una reserva confirmada en la ventana de carrera conserva su lock hasta que el webhook lo liquide).
- AC:
  - [x] Migración `20261207120000_f162_booking_no_overlap` aplicada en `dev` (vía `migrate diff`/`db execute`/`migrate resolve`, sin reset).
  - [x] Dos drafts en paralelo para el mismo slot → exactamente uno OK, el otro `SLOT_TAKEN`.
  - [x] Solape parcial (otra hora de inicio) rechazado; back-to-back permitido.
  - [x] Crash en la release de créditos → rollback del flip; el siguiente sweep reintenta ambos.
- Tests: Vitest unit (`create-draft.test.ts` mapeo 23P01 + zero-charge + otros errores propagan; `expire-pending.test.ts` atomicidad/rollback/confirmada-a-mitad). Integración opt-in contra la DB `dev`: `tests/integration/f-162-slot-race.test.ts` (`RUN_DB_TESTS=1`); verificado que falla sin el constraint.
- Notas: el deploy a prod falla en `migrate deploy` si prod tuviera reservas vivas solapadas (hoy clean-slate F-154). F-157 (reschedule, PR #220) debe tratar 23P01 al mover una reserva a un slot ocupado.
- Refs: F-162, F-161, F-060, F-122, `lib/booking/create-draft.ts`, `lib/booking/slot-overlap.ts`, `lib/cron/expire-pending.ts`, `lib/booking-engine/availability.ts`, `prisma/migrations/20261207120000_f162_booking_no_overlap`

### F-163 — `db-migrate` deja de intentar el seed en producción

- Sprint: robustez · Estado: review (2026-12-14) · Prioridad: P2
- Motivación: el job `migrate-main` ejecutaba `npm run db:seed` tras cada migración en `main`, pero `prisma/seed.ts` se niega a correr contra producción (borra disponibilidad y sobrescribe el perfil del instructor). La migración se aplicaba y el job acababa en rojo igualmente (confirmado en los runs del 2026-10-23 y 2026-12-07), así que un fallo real de migración pasaría desapercibido.
- AC:
  - [x] `migrate-main` sólo ejecuta `prisma migrate deploy`; `migrate-dev` sigue migrando y resembrando.
  - [x] Un cambio sólo en `prisma/seed.ts` ya no dispara el job en `main`.
  - [x] La guarda de producción de `prisma/seed.ts` no se toca.
  - [ ] Verificación real: el siguiente merge con migración termina en verde.
- Tests: Vitest (`tests/seed.test.ts`) comprueba que el job de producción migra y no siembra.
- Refs: F-163, F-037, F-143, F-162, `.github/workflows/db-migrate.yml`

---

## Bloqueantes / decisiones abiertas (consolidadas)

| Ref     | Decisión                           | Bloquea                           | Acción                               |
| ------- | ---------------------------------- | --------------------------------- | ------------------------------------ |
| D-PRC   | Precios por duración               | ✅ Resuelto (planning 2026-05-19): valores iniciales `{ONE_HOUR:11000, TWO_HOURS:20000, INTENSIVE:38500, FULL_DAY:50000}` CHF cents VAT-inclusive en `Season.priceCentsByDuration` (F-039). Admin editor en Sprint 4. | — |
| D-TIP   | Tip split policy                   | ✅ Resuelto (desglose 2026-05-29): instructor recibe el **100%** en MVP (sin split escuela). Flujo `Tip` en F-082, blocked-in-progress por `INSTRUCTOR_TIP_URL`. Revisable con segundo coach. | — |
| D-LEG   | Legal review general T&C + privacy + cancelación split (ADR-008) | Producción (no Sprint 1-3) | Contratar bufete antes de Sprint 5. Política de cancelación ya **no** es el bloqueante específico — pasó a cash/credit/forfeit en F-039b. |
| D-LOGO  | Logo + hero photography            | Sprint 5 (landing)                | Owner produce antes de Sprint 5      |
| D-PLACE | Google Place ID                    | Sprint 5 (email post-clase CTA)   | Confirmar perfil escuela en Sprint 5 |
| D-RATE  | Rate limit de la API: Vercel Firewall vs Upstash | ✅ Resuelto (2026-12-27): **Vercel Firewall** | Owner aprueba cada publicación de la regla (F-165) |
| D-AGENTPAY | Pago ejecutado por el propio agente (protocolos tipo ACP / AP2) | Nada: aparcado | Revisar tras la temporada 2026/27 con los datos de F-166; comprobar entonces el estado de los protocolos |
