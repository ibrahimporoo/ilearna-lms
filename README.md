# iLearna — Industrial Learning Association LMS

**Optimize Your Learning & Lead Your Industry.** A flagship portfolio demo of
the iLearna LIMS specification: recorded courses by instructors (HAZOP 1/2,
LOPA/SIL, RBI…), live courses designed by the operation team with sub-topics
and hours, Basic→Advanced→Expert tracks, consultants with a ticket workflow,
blogs, a StackOverflow-style community, and full operation/admin tooling —
in **Arabic (RTL), English and German**.

Zero-key demo: seeded in-memory data, real API routes, repository layer,
API-enforced permissions. No accounts, payments or emails are faked —
checkout is labelled demo and campaigns are queued.

## Design

American/German SaaS style (Linear/Stripe/Udemy clarity meets German precision):
light airy theme, Inter + IBM Plex Sans Arabic, one teal accent with amber
sparingly, generous whitespace, rounded-2xl cards with subtle borders/shadows,
sticky navbar with prominent search, explore-first home (hero search, industry
tiles, featured courses, Basic→Advanced→Expert track progression, how-it-works),
filter chips with result counts, two-column course detail with sticky enroll
card, shadcn-like hand-rolled components (no UI dependency), AA contrast,
focus-visible rings, reduced-motion support, full RTL mirroring.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest domain/repository tests
npm run typecheck && npm run lint && npm run build
```

Try it: use the **demo role switcher** (Admin / Operation / Student /
Instructor / Consultant) — permissions are enforced by the API, so e.g. a
student approving a course gets `403`. Language auto-detects from the
browser and persists; Arabic switches the whole UI to RTL.

### Demo script (5 minutes)

1. **Home** — services (live 1:1, small groups, recorded), tracks, top
   instructors, top/newest/popular courses, consultants, newest blogs.
2. **Courses** — filter by industry/field/type/cost/level/topic, search, sort.
   Open *Live HAZOP Workshop*, tick two topics — price follows their hours.
3. **Cart → demo checkout** — enrolment appears in Dashboard; recorded =
   lifetime, live = 3 months (extend the expired seeded HAZOP enrolment).
4. Switch to **Instructor** — create a recorded course (goes to approval),
   select live courses you provide, add availability.
5. Switch to **Operation** — approve/revise that course, charts, banners,
   pricing with time-limited free, meeting links, queue a campaign.
6. **Consultants** — request a ticket as student, then switch to the
   consultant and move it scheduled → in progress → done.
7. **Blogs / Community** — post, comment, react, ask/answer/vote; hide a
   blog as operation (moderation).

## Spec mapping (PDF → implementation)

| PDF requirement | Status |
|---|---|
| Recorded courses designed by instructors (HAZOP 1/2…) | ✅ Implemented (CRUD + approval) |
| Live courses designed by admin: sub-topics + hours | ✅ Implemented |
| Instructor selects live courses they provide | ✅ Implemented |
| Instructor availability calendar + list view | ✅ Implemented |
| Tracks 2–3 levels Basic/Advanced/Expert, courses per level, instructors per track | ✅ Implemented |
| Roles Admin / Operation / Student / Instructor / Consultant | ✅ Switcher + API-enforced matrix |
| Operation CRUD industries (Oil & Gas, Cement, Petrochemical…) | ✅ Implemented |
| Operation CRUD fields (Process Safety, HSE, Asset Integrity…) | ✅ Implemented |
| Operation CRUD courses/topics/tracks, pricing free/paid, time-limited free | ✅ Implemented |
| Featured banners from admin page | ✅ Implemented |
| Operation dashboards/charts (reservations, payments, instructors) | ✅ Hand-rolled SVG charts |
| Approve/reject/revise instructor services with comment | ✅ Implemented |
| Meeting-link management (Zoom/Meet), operation as facilitator | ✅ Link management + flow in ARCHITECTURE.md; provider API = roadmap |
| Recorded access lifetime; live 3 months after completion + paid extension | ✅ Implemented + tested |
| Student Udemy-like catalog, filter/search industry/field/course/topic/cost | ✅ + type/level/sort |
| Book recorded / live / track / topic(s) priced by hours | ✅ Implemented + tested |
| Become-instructor (register, later request, approval, dashboard changes) | ✅ Implemented |
| Instructor recorded CRUD, pricing/discounts (time-boxed), dashboard stats, intro video | ✅ (video = placeholder) |
| Consultant service, hourly rate, availability, ticket workflow with messages | ✅ Implemented + tested |
| Blogs public read; registered post/comment/react; industry/field filter; moderation hide | ✅ Implemented |
| Community Q&A ask/answer/vote/edit/delete own, industry/field + tags | ✅ Implemented |
| Auth + email verification, Google/Facebook/Apple/LinkedIn | 🗺 Roadmap (Auth.js, env vars documented) |
| Marketing email to target audiences | ✅ Segments + queued mock; Resend sending = roadmap |
| Payments international/national | ✅ Demo checkout labelled; Stripe = roadmap (env documented) |
| Cart, favorites (course/instructor/consultant), reviews/ratings | ✅ Implemented |
| Pages: home, recorded, tracks, live, instructors, details, blogs, community, about/contact/privacy/terms/refund | ✅ Implemented (views + detail modal + legal pages) |
| Support chat (user↔operation), student↔instructor monitored chat | ✅ Support chat mock; monitored-chat policy noted |
| Placement test, instructor selection criteria, pricing study, payout split, auto-recording check, small-group workflow detail | 🗺 Open discussion points from PDF — roadmap |
| Community subscription after 3 months (phase 2 in PDF) | 🗺 Roadmap |

## Architecture

Next.js 16 · React 19 · TypeScript · Tailwind 4 · Zod 4 · Vitest.
`src/lib/domain.ts` (pricing/access/filter/permissions/ticket rules),
`src/lib/repository.ts` (permission-enforcing repository; in-memory demo,
Prisma/PostgreSQL in production), `src/lib/seed.ts` (trilingual seed),
API routes under `src/app/api/*`. Production design: `prisma/schema.prisma`,
`docker-compose.yml` (Postgres + Redis), `.env.example` (Auth social,
Stripe, Resend, Zoom/Meet, Mux), `docs/ARCHITECTURE.md` (Mermaid, live-session
flow, scaling), GitHub Actions CI.

SEO: metadata/OpenGraph/Twitter, JSON-LD, robots, sitemap, manifest, OG image.

## Deploy to Vercel (when ready)

1. Push the repo to GitHub, import into Vercel (framework preset: Next.js).
2. Demo needs **no env vars**. Optionally set `NEXT_PUBLIC_SITE_URL`.
3. For production data: provision Postgres (Neon/Supabase), set
   `DATABASE_URL`, run `npx prisma migrate deploy`, swap the repository
   store for Prisma, then add Auth/Stripe/Resend keys from `.env.example`.

## Honest limitations

- Demo data is in-memory and resets on server restart; role switcher stands
  in for real auth (permissions are still enforced server-side).
- Checkout, campaign sending, meeting creation and video playback are
  labelled mocks/placeholders with the production integration documented —
  nothing pretends to have charged, sent or recorded.
- New content created in the UI is entered in one language (seed content and
  UI are fully trilingual); production CMS would collect ar/en/de per field.
- Stats combine seeded enrolments with catalog aggregates for a lively demo.
