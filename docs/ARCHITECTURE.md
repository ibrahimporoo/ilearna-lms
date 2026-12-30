# iLearna LMS — Architecture

## Demo vs production

The portfolio demo is **zero-key**: seeded in-memory data behind a repository
layer, real Next.js API routes, API-enforced role permissions (demo role
switcher sends `x-actor-id`; production replaces it with Auth.js sessions).
Nothing is faked as "sent/paid": checkout is labelled demo, marketing
campaigns are **queued**, meeting links are placeholders managed by operation.

```mermaid
flowchart LR
  UI[Next.js UI<br/>ar RTL / en / de] --> API[API routes + Zod]
  API --> REPO[Repository layer<br/>permissions + domain rules]
  REPO --> MEM[(Demo: seeded in-memory)]
  REPO -. production .-> PG[(PostgreSQL via Prisma)]
  API -. production .-> STRIPE[Stripe Checkout + webhooks]
  API -. production .-> RESEND[Resend email]
  API -. production .-> MEET[Zoom / Google Meet API]
  API -. production .-> MUX[Mux / Cloudflare Stream video]
```

## Domain rules (src/lib/domain.ts, tested)

- **Recorded courses**: instructor-designed (e.g. HAZOP 1/2), lifetime access,
  time-boxed discounts, operation approval (pending/approved/rejected/revise).
- **Live courses**: designed by admin/operation with sub-topics + hours;
  instructors *select* which they provide and publish availability
  (calendar + list views). Students book the full course or single topics —
  **topic price = course price × topic hours / total hours**.
- **Tracks**: 2–3 levels (Basic/Advanced/Expert), courses chosen per level,
  instructor list shown per track, track price vs single-course prices.
- **Access**: recorded = lifetime; live/track/topic = 3 months after
  completion, paid 3-month extension.
- **Pricing**: free/paid with **time-limited** free windows; discounts expire.
- **Consultant tickets**: requested → scheduled → in_progress → done
  (invalid jumps rejected), messages between requester and consultant.
- **Permissions**: matrix in `domain.ts`, enforced in `repository.ts` so no
  API route can bypass it. Admin = full control; operation = catalog,
  tracks, banners, pricing, approvals, moderation, meeting links, campaigns.

## Live-session flow (spec asked for a plan)

```mermaid
sequenceDiagram
  participant S as Student
  participant W as Website
  participant O as Operation
  participant Z as Zoom/Meet
  S->>W: Book live course/topic (Stripe)
  W->>Z: Create meeting (API), store join URL
  W->>S: Confirmation + calendar invite (Resend)
  O->>Z: Join as facilitator/host, start recording
  Z-->>W: Recording webhook -> attach to enrollment (3-month access)
  W->>S: Recording available until access expiry
```

Recommendation: Zoom Server-to-Server OAuth for programmatic meetings +
cloud recording (plan-dependent); Google Meet via Workspace service account
as fallback. Operation joins as third participant for facilitation,
attendance and policy compliance; the site owns the link lifecycle
(create/rotate/revoke), students only see links for active enrolments.

## Scaling path

1. Swap `Repository` in-memory store for Prisma/PostgreSQL (schema provided);
   API routes and domain rules unchanged.
2. Auth.js: email verification + Google/Facebook/Apple/LinkedIn; role claims
   in session, same permission matrix server-side.
3. Stripe Checkout + webhooks → `Order`/`Enrollment`; instructor payouts via
   Stripe Connect (spec open point), local payment methods via Stripe.
4. Resend for transactional + marketing (segments already modelled:
   all-students, instructors, `<field>-interested`; consent + unsubscribe).
5. Video: Mux/Cloudflare Stream signed playback for recorded courses and
   intro videos; Redis for rate limiting, queues (campaign sending,
   recording processing) and cache; CDN for static/catalog.
6. Search: Postgres FTS first, Meilisearch/Typesense when catalog grows.
   Read replicas + connection pooling (PgBouncer) before sharding anything.

## Security notes

Server-side authorization on every mutation; Zod validation at the edge;
money in integer cents; meeting links and recordings only for active
enrolments; blog/community moderation (hide) by operation; support and
student↔instructor chat monitored by operation per policy.
