# Snowboard Booking Platform

> An **AI-first**, production-grade booking system for a snowboard school in the Swiss Alps (Flumserberg). Built end-to-end by one developer + Claude Code, architected for multi-instructor expansion.

[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![Better Auth](https://img.shields.io/badge/Better%20Auth-1.6-1f6feb)](https://www.better-auth.com)
[![Stripe](https://img.shields.io/badge/Stripe-Payments-635BFF?logo=stripe&logoColor=white)](https://stripe.com)
[![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?logo=neon&logoColor=white)](https://neon.tech)
[![Vercel](https://img.shields.io/badge/Vercel-Hosting-000?logo=vercel)](https://vercel.com)
[![Sentry](https://img.shields.io/badge/Sentry-Monitoring-362D59?logo=sentry&logoColor=white)](https://sentry.io)
[![Built with Claude Code](https://img.shields.io/badge/Built%20with-Claude%20Code-D97757)](https://docs.anthropic.com/en/docs/claude-code)
[![Live](https://img.shields.io/badge/Live-rideflumserberg.ch-000?logo=vercel)](https://rideflumserberg.ch)
[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-red)](LICENSE)

**[Live Demo →](https://rideflumserberg.ch)** · **[PRD](docs/PRD.md)** · **[Architecture](docs/Architecture.md)** · **[Workflow](docs/WORKFLOW.md)** · **[Backlog](docs/FEATURES.md)**

**Jump to:** [Booking flow](#the-booking-flow) · [Admin panel](#full-admin-panel) · [Instructor panel](#instructor-panel) · [Emails](#emails-customers-and-instructors-receive) · [Stripe](#stripe-integration) · [Sentry](#observability-with-sentry) · [AI-first workflow](#ai-first-development) · [CI/CD](#cicd--github-actions--vercel--neon)

![Ride Flumserberg — editorial landing hero](docs/screenshots/hero.jpg)

---

## Why This Project

A real product I'm shipping for **a snowboard school in Flumserberg, Switzerland**. It also doubles as the canonical example of how I build software in 2026 — **AI-first**, with strict conventions, explicit agents, and a workflow that produces production code instead of prototype slop.

**The thesis:** generic booking platforms (Bókun, Peek, FareHarbor) are functional but ugly, generic, and expensive. Small independent schools deserve a premium, editorial brand and a frictionless multilingual booking flow. That's what this builds — minus the 18% commission.

---

## The Booking Flow

A single-page stepper — **Lesson → Date → Time → Details → Pay** — that never navigates away, so no server round-trip resets your progress. The three decisions that matter for conversion: **duration → smart calendar → time + instructor**. Language is a per-instructor attribute revealed only once you've picked an instructor — never a Step 1 filter (thin supply + a hard filter = lost sales).

| 1 — Duration | 2 — Smart calendar | 3 — Time + instructor |
|---|---|---|
| ![Lesson length](docs/screenshots/funnel-lesson.jpg) | ![Smart availability calendar](docs/screenshots/funnel-calendar.jpg) | ![Anchor time, instructor and language](docs/screenshots/funnel-instructor.jpg) |

Solid days on the calendar have at least one instructor free; the instructor step shows each coach's teaching languages inline, then defaults the lesson to their primary. **Details** and **Pay** (Stripe Payment Element — Card · TWINT · Apple/Google Pay) close out the flow.

**Mobile-first.** Every screen is designed for thumb-reach and one-handed use first; desktop is the secondary canvas.

<p align="center">
  <img src="docs/screenshots/mobile.png" alt="Mobile-first landing and booking" width="300">
</p>

---

## Architecture at a glance

<a href="https://claude.ai/code/artifact/3772c0e7-1120-4b8e-962f-b188f4fabd57">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/architecture-dark.png">
    <img alt="Ride Flumserberg system architecture — Cloudflare DNS in front of the Vercel edge, Next.js 15 compute, Neon Postgres, and external services (Stripe, Resend, Google, Sentry)" src="docs/diagrams/architecture-light.png">
  </picture>
</a>

Three tiers, left to right — **edge → compute → state**. Compute (Next.js 15 on Vercel) is the only tier that reaches Neon; marketing and blog render static at the edge, while the booking funnel and both operator panels run dynamically. External services hang off compute. Cloudflare owns DNS/TLS and the SPF/DKIM records Resend sends under, and routes inbound mail to Gmail.

### Booking data flow

<a href="https://claude.ai/code/artifact/d4e35e6f-6d54-4383-82c8-d7b22329f4f7">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/dataflow-dark.png">
    <img alt="Booking data flow — availability search, draft booking, Stripe payment, signed webhook, idempotent confirm transaction, then notifications and calendar" src="docs/diagrams/dataflow-light.png">
  </picture>
</a>

One booking, end to end: availability comes from a 30-minute server cache (only a full miss hits Neon), a draft holds the slot as `PENDING_PAYMENT` before any charge, and payment success arrives as a **signed Stripe webhook** — never trusted from the client. Confirm runs as a single Prisma `$transaction` (booking + `availabilityBlock` + credit), then fans out to Resend (student receipt + `.ics`; instructor and admin notified, deduped) and the instructor's Google Calendar.

> Both diagrams are static exports of interactive [Archify](https://github.com/tt-a1i/archify) diagrams — click either to open the live version (search nodes, trace call paths, switch themes).

Every dependency is intentional. See [`docs/Architecture.md`](docs/Architecture.md) for the full data model + ADRs.

---

## Full admin panel

Two audiences, one codebase. Students get the trilingual booking flow + dashboard; the owner runs the business from an English-only operator cockpit at `/admin`. Ten sections, all Server Components + Server Actions, all re-checking the `admin` role on the server.

| Lesson pricing | Season calendar |
|---|---|
| ![Admin — lesson pricing editor with per-duration prices and optional promo price](docs/screenshots/admin-pricing.jpg) | ![Admin — month calendar of every instructor's open days](docs/screenshots/admin-calendar-live.jpg) |
| **Per-duration prices** for the active season (1h · 2h · Intensive 4h · Full day 6h), each with an optional **promo price** that the funnel shows struck through (F-080, F-141). Changes apply to new bookings instantly. | Every instructor's classes and open days for the month, filterable by coach, with a **range opener** to publish a whole block of availability in one go. |
| **Discount codes** | **Home banners** |
| ![Admin — discount codes with redemption counters](docs/screenshots/admin-discount-codes.jpg) | ![Admin — rotating home banners, trilingual, toggle on/off](docs/screenshots/admin-announcements.jpg) |
| Percentage or fixed-CHF codes for partner businesses, applied in the step before payment. One use per customer, with a redemption cap and live counter (F-155). | The band above the home hero. Trilingual copy (EN · DE · ES), arrow-key reordering, enable/disable. While a promo is live, at least one banner must stay on. |

**Campaign attribution (F-156).** Every booking is tagged with its marketing source — UTM links, QR codes on flyers at the valley station, stickers in the gondola, Google Ads. The admin builds the link, the funnel records the source, and the bookings table filters by it.

![Admin — campaign link builder with UTM parameters and flyer/sticker QR codes](docs/screenshots/admin-campaigns.jpg)

Also in the cockpit: **all bookings** (search, status/source/date filters, per-booking attendees + payment + credit ledger), **student directory**, **instructor management**, **seasons**, and a **cancel-day tool** that closes every lesson on a bad-weather day in one batch — each booking refunded to the card individually, with per-row retry on partial failure.

| Student dashboard | Admin · all bookings | Admin · booking calendar |
|---|---|---|
| ![Student dashboard](docs/screenshots/dashboard.png) | ![Admin — all bookings](docs/screenshots/admin-bookings.png) | ![Admin — instructor calendar](docs/screenshots/admin-calendar.png) |

> Pricing, calendar, discount codes, banners and campaigns are **live production** captures. The last row (dashboard, bookings table, booking calendar) uses **seeded demo data** so no customer appears on screen.

---

## Instructor panel

Each coach gets their own scoped panel at `/instructor` — a week agenda, an availability editor and their public profile. Nothing outside their own schedule is reachable.

| When you can teach | How bookers see you |
|---|---|
| ![Instructor — availability windows](docs/screenshots/instructor-availability.jpg) | ![Instructor — public profile editor: photo, bio, specialties](docs/screenshots/instructor-profile.jpg) |
| Add availability windows by date and time; the booking calendar on `/reservar` updates immediately. | Photo (Vercel Blob), bio, languages and specialty tags power **Step 3** of the funnel, where the booker picks a coach. |

### Instructor feedback

After the lesson, the loop closes in both directions:

- **Coach → school (private notes, F-065).** On every `COMPLETED` booking the instructor writes an internal note — level, what to work on next, anything the next coach should know. Notes stack into a **cross-booking history per student**, so a returning rider never starts from zero. They are never shown on the student's dashboard.
- **No-show handling.** The instructor marks a no-show straight from the agenda, so the booking history stays accurate.
- **Student → school (post-class email).** After the lesson, the student gets a thank-you with a **Google review CTA** and a "book your next lesson" link (see below).

---

## Emails customers and instructors receive

Transactional email via **Resend + React Email**, one template per event, rendered in the booker's locale. Every template is snapshot-tested with Vitest.

**Booking confirmed — the same email in EN · DE · ES**, with an `.ics` calendar invite attached:

![Booking confirmation email in English, German and Spanish](docs/screenshots/email-booking-confirmed-trilingual.jpg)

| New booking → instructor | Reminder → student | After the lesson → student | Cancellation → student |
|---|---|---|---|
| ![Ops notification to the instructor with booked slot and booker contact](docs/screenshots/email-booking-ops-notif.jpg) | ![Reminder email the day before the lesson](docs/screenshots/email-booking-reminder.jpg) | ![Post-class email with Google review CTA](docs/screenshots/email-post-class.jpg) | ![Cancellation email issuing account credit](docs/screenshots/email-cancellation-credit.jpg) |
| Sent on the signed Stripe webhook. Instructor + admin, deduplicated. | Cron-driven, 24h before. Meeting point, Maps link, contact phone. | Review CTA + book-again link. | Credit amount + expiry when cancelled ≥ 48h ahead; a forfeit variant inside 48h. |

Also wired: magic-link sign-in, email verification, new-signup notice to ops, and ops-side cancellation notices.

> Email captures are rendered from the production templates with sample data (`@react-email/render`).

---

## AI-First Development

This isn't "I used Copilot to autocomplete." This is a full agentic pipeline. Every feature follows the same loop, with a documented context surface so Claude makes the right decision the first time.

### 1. Context surface (read by Claude every session)

| File | Purpose |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Stack rules, naming, design direction, security checklist, money handling, git ritual |
| [`docs/PRD.md`](docs/PRD.md) | Product + business: personas, KPIs, cancellation policy, monetization |
| [`docs/Architecture.md`](docs/Architecture.md) | Data model, integrations, ADRs |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Living backlog. **No ticket → no work.** Source of truth for scope |
| [`docs/WORKFLOW.md`](docs/WORKFLOW.md) | Agent-led feature loop: ticket → plan → build → verify → review → PR |

### 2. Feature loop

```
┌────────────┐    ┌────────────┐    ┌────────────┐    ┌────────────┐
│  A. LOCATE │ →  │  B. PLAN   │ →  │  C. BUILD  │ →  │  D. REVIEW │
│ investigtr │    │   agent    │    │   builder  │    │  + tests   │
└────────────┘    └────────────┘    └────────────┘    └────────────┘
   where is X?      step plan         1-2 files         diff + e2e
                    no edits          surgical edit     + visual
```

- **Locate** — `cavecrew-investigator` finds the code, no fixes proposed.
- **Plan** — `Plan` agent designs the implementation. Does not edit.
- **Build** — `cavecrew-builder` or main thread. Strict scope from the ticket.
- **Review** — `cavecrew-reviewer` for the diff, `playwright-skill` for E2E + visual, `impeccable` for UI, `security-review` before merging `main`.

### 3. Skills active on this repo

| Skill | Role |
|---|---|
| `impeccable` | Editorial UI direction (Aesop, Cereal, Monocle references) |
| `playwright-skill` | E2E + visual review loop |
| `vercel-react-best-practices` | React/Next.js perf base |
| `nextjs-app-router-patterns` | RSC, streaming, Server Actions |
| `mastering-typescript` | strict-mode TS, generics, mapped types |
| `prisma-database-setup` · `prisma-client-api` · `prisma-postgres` | Prisma + Neon end-to-end |
| `next-intl-add-language` | Locale + slug translation maintenance |
| `shadcn` | shadcn/ui composition, theming, CLI |
| `stripe-best-practices` · `upgrade-stripe` | Payment integration patterns + key hygiene |
| `playwright-core` · `webapp-testing` · `booking-platform-perf` | QA + Web Vitals budgets |
| `worktrees` | Per-ticket worktree lifecycle + env seeding |

### 4. Hard rules baked into `CLAUDE.md`

- **No stack substitutions** — Better Auth (not NextAuth), Prisma (not Drizzle), Resend (not SendGrid).
- **Server Components by default.** `'use client'` only when truly needed.
- **All multi-table mutations inside Prisma transactions.**
- **Money:** stored as `priceInCents: Int`. Currency math on the server. Always.
- **Worktree per ticket** (`../booking-platform.f-XXX`), descriptive commits with `Qué / Por qué / Cómo verificar / Refs` body, push + PR before `done`.

---

## Tech Stack

| Layer | Tech | Why |
|---|---|---|
| Framework | **Next.js 15** (App Router, RSC, Server Actions) | RSC ships less JS, Server Actions kill API boilerplate |
| Runtime | **React 19** + **Turbopack** | Latest concurrent rendering + fastest dev loop |
| Language | **TypeScript** (`strict`, `noUncheckedIndexedAccess`) | Compile-time guarantees on a booking domain that loves edge cases |
| Styling | **Tailwind v4** + **shadcn/ui** (heavily modified) | Editorial-grade defaults, zero runtime CSS |
| Forms | **React Hook Form** + **Zod** | Same Zod schema validates client + server |
| i18n | **next-intl** (public routes only) | EN / DE / ES with translated marketing slugs; `localePrefix: "always"` — every locale carries its prefix, including `/en` |
| Auth | **Better Auth** 1.6 (email+pwd, magic link, Google OAuth) | Modern, framework-native, type-safe sessions |
| ORM | **Prisma** 6 + `@prisma/adapter-neon` | Neon HTTP driver for Edge/serverless runtimes |
| DB | **Neon Postgres** (`main` + `dev` branches) | Branch-per-feature DBs, serverless pricing |
| Payments | **Stripe** Payment Element (Card · TWINT · Apple Pay · Google Pay) | TWINT is non-negotiable for the Swiss market |
| Email | **Resend** + React Email | Receipts, reminders, post-class CTA to Google review |
| Calendar | `ics` package + **Google Calendar API** | `.ics` for the student, push to instructor's Google Calendar |
| Storage | **Vercel Blob** | Instructor photos, blog assets |
| Monitoring | **Sentry** + Vercel Analytics + Speed Insights | Errors, Web Vitals, RUM |
| Hosting | **Vercel** + Cron Jobs | Edge runtime, scheduled jobs (reminder emails, calendar resync) |
| Testing | **Playwright** (E2E) + **Vitest** (unit) | Booking engine has 90%+ coverage target |

---

## CI/CD — GitHub Actions × Vercel × Neon

Three workflows in [`.github/workflows/`](.github/workflows/) form the deploy pipeline. Together they guarantee that a green PR ≈ a safe production push.

### `ci.yml` — gate every PR

Runs on every PR and every push to `main`:

1. `npm ci` + `prisma generate`
2. `npm run lint`
3. `npm run typecheck` (`tsc --noEmit`)
4. `npm run test:unit` (Vitest — booking engine, Zod schemas, currency utils)
5. **Playwright smoke** against the local build (cached browsers)

Concurrency group cancels stale runs. PRs from forks degrade cleanly (no secrets leaked).

### `db-migrate.yml` — keep Neon branches in sync with the code

Triggers on changes to `prisma/schema.prisma` or `prisma/migrations/**` (PRs also on `prisma/seed.ts`):

- **PR** → `prisma migrate deploy` + reseed the Neon **`dev`** branch (which backs all previews + local dev).
- **Push to `main`** → `prisma migrate deploy` only, against the Neon **`main`** branch (which backs production). Never seeded: the seed is destructive and refuses to run there.

No human runs `prisma migrate deploy` against prod. Ever. Drift is impossible by design.

### `post-deploy-smoke.yml` — verify production after every deploy

Listens on `deployment_status`. When Vercel reports a successful **Production** deploy:

1. Polls `https://rideflumserberg.ch/api/auth/get-session` until 200 (deploy fully promoted).
2. Runs Playwright smoke against the live URL.
3. Fails loud if production is broken — instead of finding out from a customer.

### Deploy story end-to-end

```
git push origin f-XXX   ──►  GitHub Actions
                              │
                              ├─ ci.yml         (lint · typecheck · unit · e2e)
                              └─ db-migrate.yml (Neon dev migrate + seed)
                              │
PR opened ───────────────►  Vercel preview deploy
                              │
review + green checks ─────►  merge to main
                              │
                              ├─ db-migrate.yml (Neon main migrate only)
                              └─ Vercel production deploy
                                    │
                                    └─► post-deploy-smoke.yml (Playwright vs rideflumserberg.ch)
```

---

## Stripe Integration

Switzerland-specific payments wired correctly from day one — and taking real money in production.

<p align="center">
  <img src="docs/screenshots/stripe-gross.jpg" alt="Stripe live dashboard — gross volume CHF 530.50 since October 2026" width="420">
</p>
<p align="center"><sub>Live Stripe account, quarter to date — gross volume across card and TWINT payments (before refunds).</sub></p>

- **Stripe Payment Element** — single component renders Card, TWINT, Apple Pay, Google Pay based on the customer's device + locale. No bespoke wallet code.
- **TWINT first-class.** Required for Swiss customers — Bókun and most generic SaaS still treat it as second-tier or charge extra.
- **PaymentIntents flow.** Server creates the intent → client confirms → webhook reconciles. Never trust the client for booking confirmation.
- **Webhook hardening** (`/api/webhooks/stripe`):
  - Signature verified against `STRIPE_WEBHOOK_SECRET` on every request.
  - Idempotent on `event.id` — replay-safe.
  - Booking state transitions happen inside a Prisma `$transaction` (booking + payment + credit ledger updated atomically).
- **Restricted API keys** in production. No `sk_live_*` master key in env. Webhook secret separate from API secret.
- **Refunds + cancellation policy** mapped to Stripe refund objects; operational cancellations issue **account credit** (legal-reviewed) instead of forcing card refunds.

The `stripe-best-practices` skill is invoked on every PR that touches `lib/stripe/` or webhook code.

---

## Vercel Hosting

| Concern | How it's handled |
|---|---|
| **Edge + Fluid Compute** | Server Actions + Route Handlers default to Node.js fluid compute. Edge only for static-ish reads. |
| **Preview deploys** | Every PR gets a public preview URL, gated by [Deployment Protection Bypass](https://vercel.com/docs/deployment-protection) so Playwright + reviewers can hit it. |
| **Production domain** | `https://rideflumserberg.ch` (apex) — TLS, HSTS, CSP applied. |
| **Env vars** | Three scopes (Development / Preview / Production). Secrets never committed. `vercel env pull` for local. |
| **Cron Jobs** | `/api/cron/reminders` (24h-before SMS/email), `/api/cron/calendar-resync` — both gated by `CRON_SECRET`. |
| **Observability** | Vercel Analytics + Speed Insights for RUM; Sentry for errors + source maps; Vercel Logs for function-level traces. |
| **Rollback** | One-click promote of any previous deploy from the Vercel dashboard. |

---

## Observability with Sentry

Errors and performance from every runtime — browser, Node.js and edge — land in one Sentry project.

- **Three entry points.** `instrumentation-client.ts` (browser), `sentry.server.config.ts` and `sentry.edge.config.ts`, loaded through Next.js `instrumentation.ts`. `onRequestError = Sentry.captureRequestError` catches every server-rendering and Route Handler failure; `app/global-error.tsx` reports React render crashes.
- **Ad-blocker-proof.** Events go through a first-party **tunnel route** (`/monitoring`), so privacy extensions don't silently drop them.
- **Readable stack traces.** Source maps are uploaded on every Vercel build (`widenClientFileUpload`) and tied to the release, so a production error points at the real TypeScript line.
- **Tracing + structured logs** enabled (`tracesSampleRate`, `enableLogs`), alongside Vercel Speed Insights for Web Vitals.
- **Performance budget first.** Session Replay was deliberately removed (F-125): rrweb is ~40 KB gzipped and was being shipped to anonymous marketing traffic, breaking the 200 KB home budget. Sentry loads off the critical path.
- **Smoke-testable.** An ops-only `/sentry-example-page` throws a frontend and a backend error on demand to verify the pipeline after a config change.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/sentry-issues.jpg" alt="Sentry issues feed for the production Next.js project: a slow DB query on the expire-pending cron, plus three low-volume errors" /></td>
    <td width="50%"><img src="docs/screenshots/sentry-web-vitals.jpg" alt="Sentry Web Vitals dashboard: p75 LCP 1.65s, CLS 0.003, TTFB 1.54s" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Issues feed</b> — every issue tagged with route and runtime; the cron's slow query surfaces as a performance issue.</sub></td>
    <td align="center"><sub><b>Web Vitals</b> — real-user p75 LCP 1.65 s and CLS 0.003, inside the project budget.</sub></td>
  </tr>
</table>

<sub>Live production data, last 30 days.</sub>

---

## Internationalization

| Surface | Locales |
|---|---|
| Public marketing + booking flow | **EN · DE · ES** |
| Student dashboard | **EN · DE · ES** |
| Instructor panel | **EN only** |
| Admin panel | **EN only** |

- **Every locale carries its prefix, including EN** (`localePrefix: "always"`) — dropping `/en` was evaluated and deferred (F-102): funnel/auth/emails build `/${locale}/…` strings server-side and need a `getPathname` refactor first.
- **Translated marketing slugs per locale** — `/en/instructors`, `/de/instruktoren`, `/es/instructores`. Not just labels, the URL itself. Blog post slugs are localized per post (shared frontmatter `id`), a separate mechanism.
- All copy via `useTranslations()` — zero hardcoded strings. ESLint rule enforced.

---

## Project Layout

```
booking-platform/
├── CLAUDE.md                       ← AI context: stack, conventions, security, git
├── docs/
│   ├── PRD.md                      ← product/business: personas, KPIs, policies
│   ├── Architecture.md             ← data model, integrations, ADRs
│   ├── FEATURES.md                 ← living backlog (source of truth for scope)
│   ├── WORKFLOW.md                 ← agent-led feature loop
│   ├── design-system.md            ← editorial tokens, typography, spacing
│   ├── screenshots/                ← README product screenshots
│   └── diagrams/                   ← Archify architecture + data-flow exports
│
├── .github/workflows/
│   ├── ci.yml                      ← lint · typecheck · unit · e2e smoke
│   ├── db-migrate.yml              ← Neon dev/main auto-migrate (+ reseed dev)
│   └── post-deploy-smoke.yml       ← Playwright vs production URL
│
├── app/
│   ├── [locale]/                   ← i18n: /en, /de, /es (all prefixed)
│   │   ├── (marketing)/            ← landing, pricing, instructors, blog, faq, legal
│   │   ├── (auth)/                 ← login (register/verify not built yet)
│   │   ├── reservar/               ← booking funnel Steps 1-3 (own chrome, outside groups — F-068)
│   │   ├── dashboard/              ← authenticated student area
│   │   └── layout.tsx
│   ├── instructor/                 ← EN only, outside [locale]
│   ├── admin/                      ← EN only, outside [locale]
│   ├── api/
│   │   ├── auth/[...all]/          ← Better Auth catch-all
│   │   ├── webhooks/stripe/        ← signature-verified, idempotent
│   │   ├── cron/                   ← reminder emails, calendar resync
│   │   ├── availability/           ← booking engine endpoint (< 500ms p95)
│   │   └── google-calendar/
│   ├── sitemap.ts                  ← multilingual, hreflang alternates (F-099)
│   ├── robots.ts
│   └── llms.txt/route.ts
│
├── content/blog/{en,de,es}/        ← MDX posts, localized slug + shared id (F-098)
│
├── lib/
│   ├── db/                         ← Prisma client (Neon adapter)
│   ├── auth/                       ← Better Auth config
│   ├── stripe/                     ← Stripe client + webhook handlers
│   ├── email/                      ← React Email templates + Resend
│   ├── calendar/                   ← ICS generator + Google Calendar
│   ├── i18n/                       ← next-intl config
│   └── booking-engine/             ← availability algorithm (core, isolated)
│
├── messages/{en,de,es}.json        ← translations
├── prisma/schema.prisma            ← single source of truth for the data model
├── e2e/                            ← Playwright suites (per-ticket)
└── tests/                          ← Vitest unit tests
```

---

## Routing

```
/en · /de · /es              landing (every locale prefixed, incl. EN)
/en/instructors              EN  instructor directory
/de/instruktoren             DE  translated slug
/es/instructores             ES  translated slug
/{locale}/reservar           booking funnel (Steps 1-3, own chrome)
/{locale}/dashboard          student dashboard (auth)
/{locale}/blog/<slug>        MDX blog, slug localized per post
/instructor                  EN  instructor panel (auth, role: instructor)
/admin                       EN  admin panel (auth, role: admin)
/sitemap.xml · /robots.txt · /llms.txt
/api/webhooks/stripe         POST  signature-verified, idempotent
/api/cron/reminders          POST  CRON_SECRET-gated
```

---

## Performance Budget

Enforced by the `booking-platform-perf` skill on every UI change.

| Metric | Budget |
|---|---|
| LCP (home, mobile) | **< 2.5s** |
| CLS (global) | **< 0.1** |
| Availability search | **< 500ms p95** |
| JS bundle on home | **< 200 KB gzipped** |
| Images | `next/image` with AVIF + WebP |

---

## Design Direction

**Editorial / premium.** Brand: **Ride Flumserberg** (F-105/F-113). References: Aesop, Cereal magazine, Outdoor Voices, Monocle.

- ✅ Display typography: **Archivo Black**, uppercase, tight tracking; body/UI: Archivo. Generous whitespace, high contrast, low saturation.
- ✅ Photography-led. Choreographed motion via `lib/motion/` primitives, gated behind `prefers-reduced-motion`.
- ❌ No purple/blue gradients. No 3-column-icon-card grids. No glassmorphism. No emoji decoration. No drop shadows — borders only.

When in doubt, the `impeccable` skill is the source of truth.

---

## Security Checklist (applied per PR)

- [x] CSRF on mutations (Better Auth + Server Actions)
- [x] Zod validation on every server input
- [x] Rate limiting on auth + availability endpoints
- [x] Stripe webhooks: signature verified + idempotent on `event.id`
- [x] Cron jobs gated by `CRON_SECRET`
- [x] Google refresh tokens encrypted at rest (AES-256-GCM)
- [x] CSP + HSTS headers, HTTPS only
- [x] Roles re-checked on the server — never trust the client
- [x] Stripe restricted API keys in production; secrets siloed per Vercel env

---

## Getting Started

```bash
# 1. Clone
git clone https://github.com/franciscojgonzalezfernandez-lgtm/snowboard-booking-platform.git
cd snowboard-booking-platform

# 2. Install
npm install

# 3. Env
cp .env.example .env.local
# Fill in: DATABASE_URL, DIRECT_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL,
#          STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY,
#          GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, CRON_SECRET

# 4. Database
npx prisma migrate dev
npx prisma db seed

# 5. Dev server
npm run dev          # http://localhost:3000
```

### Useful scripts

```bash
npm run dev              # Next.js dev (Turbopack)
npm run build            # production build (Turbopack)
npm run start            # production server
npm run lint             # ESLint
npm run typecheck        # tsc --noEmit
npm run test:unit        # Vitest
npm run test:unit:watch  # Vitest watch
npm run test:e2e         # Playwright
```

---

## Testing Strategy

| Layer | Tool | Target |
|---|---|---|
| Booking engine (`lib/booking-engine/`) | Vitest | **90%+ coverage** |
| Zod schemas, currency utils | Vitest | full |
| Happy-path booking, cancellation, credit redemption, auth | Playwright | per-ticket E2E spec |
| Visual review | Playwright + Claude | screenshot diff vs. design rules |
| Production smoke | Playwright (post-deploy workflow) | every prod release |

**Rule:** every Sprint ≥1 ticket that touches UI or a public endpoint ships with `e2e/<ticket-id>.spec.ts`. No green E2E, no `done`.

---

## Status

| Sprint | Scope | Status |
|---|---|---|
| **Sprint 0 / 0.5** | Repo, scaffolding, CI, design tokens, i18n, Vercel + Neon wiring, home × 3 locales | ✅ Done |
| **Sprint 1 / 1.5** | Booking engine + Steps 1–3 UI, hourly anchors; Resend, Stripe + TWINT, secrets | ✅ Done |
| **Sprint 2–3** | Stripe Payment Element end-to-end, cancellation + account credit ledger, student dashboard | ✅ Done |
| **Sprint 4** | Instructor panel (availability calendar, week timeline, no-show), admin surfaces, GCal sync | ✅ Done |
| **Sprint 5** | Marketing wave: brand "Ride Flumserberg", MDX blog EN/DE/ES, translated slugs, SEO (sitemap/robots/metadata/OG/Schema.org), WCAG AA | ✅ Done |
| **Post-Sprint 5** | Plan-your-visit hub (F-115), desktop header rework (F-116), blog↔YouTube (F-117) | ✅ Done |
| **Sprint 6–7** | Static marketing tree + perf (F-124/F-125), GEO / AI visibility (F-145–F-151), promo pricing + home banners (F-141), discount codes (F-155), campaign attribution (F-156) | ✅ Done |
| **Winter 2026/27** | First season live — real bookings and payments | 🚧 In progress |

Live at **[rideflumserberg.ch](https://rideflumserberg.ch)**. Follow progress in [`docs/FEATURES.md`](docs/FEATURES.md) — every shipped commit references an `F-XXX` ticket there.

---

## License

**Proprietary — All Rights Reserved.** See [`LICENSE`](LICENSE).

This repository is **source-available, not open-source**. The code is published publicly for portfolio and read-only educational reference. You may **view** it; you may **not** copy, fork for redistribution, modify, redistribute, use commercially, or use it to train AI models. No license is granted by the act of cloning or forking.

For commercial licensing or any permission request: **franciscojgonzalezfernandez@gmail.com**.

---

## Author

**Francisco Javier González** — Full-Stack Developer, Zürich

- 🌍 [javier-gonzalez-portfolio.com](https://javier-gonzalez-portfolio.com/)
- 💼 [LinkedIn](https://www.linkedin.com/in/fjgonzalezfernandez/)
- 🐙 [GitHub](https://github.com/franciscojgonzalezfernandez-lgtm)

---

> Built in the Swiss Alps with **Next.js 15**, **Claude Code**, and a strong opinion about how AI-assisted software should be shipped in 2026.

**⭐ Star if this is the kind of workflow you want to see more of.**
