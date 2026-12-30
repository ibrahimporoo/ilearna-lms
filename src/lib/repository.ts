import { seed } from "./seed";
import type { ApprovalStatus, Course, Db, TicketStatus, User } from "./types";
import { accessUntilFor, audienceSize, ApiError, canTransitionTicket, effectivePriceCents, extendAccess, EXTENSION_PRICE_CENTS, requireCan, topicPriceCents, uid } from "./domain";

/**
 * Repository layer. Demo implementation is seeded in-memory (zero keys);
 * production swaps this class for Prisma/PostgreSQL behind the same interface
 * (see prisma/schema.prisma + docs/ARCHITECTURE.md). All permission checks
 * live here so API routes cannot bypass them.
 */
export class Repository {
  constructor(public db: Db = seed()) {}
  actor(id?: string | null): User | undefined { return this.db.users.find((u) => u.id === id); }
  private notify(userId: string, en: string, ar: string, de: string) {
    this.db.notifications.unshift({ id: uid("n"), userId, text: { en, ar, de }, read: false, createdAt: new Date().toISOString() });
  }
  // ---- booking / cart / checkout (demo) ----
  addToCart(actor: User | undefined, itemId: string, itemKind: "recorded" | "live" | "track" | "topic", topicIds?: string[]) {
    const user = requireCan(actor, "book");
    if (itemKind === "topic") { const c = this.course(itemId); topicPriceCents(c, topicIds ?? []); }
    const item = { id: uid("cart"), userId: user.id, itemId, itemKind, topicIds };
    this.db.cart.push(item); return item;
  }
  cartTotal(userId: string): number {
    return this.db.cart.filter((i) => i.userId === userId).reduce((s, i) => s + this.itemPrice(i.itemId, i.itemKind, i.topicIds), 0);
  }
  itemPrice(itemId: string, kind: string, topicIds?: string[]): number {
    if (kind === "track") { const tr = this.db.tracks.find((x) => x.id === itemId); if (!tr) throw new ApiError(404, "Track not found"); return effectivePriceCents(tr); }
    const c = this.course(itemId);
    if (c.status !== "approved") throw new ApiError(400, "Course is not approved for booking");
    return kind === "topic" ? topicPriceCents(c, topicIds ?? []) : effectivePriceCents(c);
  }
  checkout(actor: User | undefined) {
    const user = requireCan(actor, "book");
    const items = this.db.cart.filter((i) => i.userId === user.id);
    if (!items.length) throw new ApiError(400, "Cart is empty");
    const created = items.map((i) => {
      const kind = i.itemKind === "topic" ? "live" : i.itemKind;
      const e = { id: uid("e"), userId: user.id, itemId: i.itemId, itemKind: i.itemKind, topicIds: i.topicIds, enrolledAt: new Date().toISOString(), accessUntil: accessUntilFor(kind), paidCents: this.itemPrice(i.itemId, i.itemKind, i.topicIds), extensions: 0 };
      this.db.enrollments.push(e);
      const c = this.db.courses.find((x) => x.id === i.itemId); if (c) { c.students++; c.sales++; }
      return e;
    });
    this.db.cart = this.db.cart.filter((i) => i.userId !== user.id);
    this.notify(user.id, "Demo checkout complete — enrolment active.", "اكتمل الدفع التجريبي — التسجيل مفعّل.", "Demo-Checkout fertig — Einschreibung aktiv.");
    return { enrollments: created, demo: true, provider: "Stripe Checkout in production (documented, not charged)" };
  }
  extendEnrollment(actor: User | undefined, enrollmentId: string) {
    const user = requireCan(actor, "book");
    const e = this.db.enrollments.find((x) => x.id === enrollmentId && x.userId === user.id);
    if (!e) throw new ApiError(404, "Enrollment not found");
    if (e.accessUntil === null) throw new ApiError(400, "Recorded courses already have lifetime access");
    e.accessUntil = extendAccess(e.accessUntil); e.extensions++; e.paidCents += EXTENSION_PRICE_CENTS;
    return e;
  }
  toggleFavorite(actor: User | undefined, targetId: string, targetKind: "course" | "track" | "instructor" | "consultant") {
    const user = requireCan(actor, "book");
    const i = this.db.favorites.findIndex((f) => f.userId === user.id && f.targetId === targetId);
    if (i >= 0) { this.db.favorites.splice(i, 1); return { favorited: false }; }
    this.db.favorites.push({ id: uid("f"), userId: user.id, targetId, targetKind }); return { favorited: true };
  }
  addReview(actor: User | undefined, targetId: string, rating: number, text: string) {
    const user = requireCan(actor, "book");
    if (rating < 1 || rating > 5) throw new ApiError(400, "Rating must be 1–5");
    const r = { id: uid("r"), userId: user.id, targetId, rating, text, createdAt: new Date().toISOString() };
    this.db.reviews.push(r); return r;
  }
  becomeInstructor(actor: User | undefined, motivation: string) {
    const user = requireCan(actor, "book");
    if (user.role === "instructor") throw new ApiError(400, "Already an instructor");
    const req = { id: uid("ir"), userId: user.id, motivation, status: "pending" as ApprovalStatus };
    this.db.instructorRequests.push(req);
    this.db.users.filter((u) => u.role === "operation" || u.role === "admin").forEach((u) => this.notify(u.id, `Instructor request from ${user.name}`, `طلب محاضر من ${user.name}`, `Dozenten-Antrag von ${user.name}`));
    return req;
  }
  // ---- operation / admin ----
  course(id: string): Course { const c = this.db.courses.find((x) => x.id === id); if (!c) throw new ApiError(404, "Course not found"); return c; }
  upsertTaxonomy(actor: User | undefined, kind: "industry" | "field", id: string | undefined, name: { en: string; ar: string; de: string }) {
    requireCan(actor, "catalog:write");
    const list = kind === "industry" ? this.db.industries : this.db.fields;
    if (id) { const x = list.find((i) => i.id === id); if (!x) throw new ApiError(404, "Not found"); x.name = name; return x; }
    const x = { id: uid(kind), name }; list.push(x); return x;
  }
  deleteTaxonomy(actor: User | undefined, kind: "industry" | "field", id: string) {
    requireCan(actor, "catalog:write");
    if (this.db.courses.some((c) => (kind === "industry" ? c.industryId : c.fieldId) === id)) throw new ApiError(400, "In use by courses — reassign first");
    if (kind === "industry") this.db.industries = this.db.industries.filter((i) => i.id !== id);
    else this.db.fields = this.db.fields.filter((i) => i.id !== id);
    return { deleted: id };
  }
  upsertCourse(actor: User | undefined, input: Partial<Course> & { titleEn: string }) {
    const user = actor;
    const existing = input.id ? this.db.courses.find((c) => c.id === input.id) : undefined;
    if (existing) {
      // Operation/admin edit anything; instructors only their own recorded courses.
      if (!(user && (user.role === "operation" || user.role === "admin"))) {
        requireCan(user, "course:edit-own");
        if (existing.instructorId !== user!.id) throw new ApiError(403, "Instructors can only edit their own courses");
      }
      Object.assign(existing, { ...input, title: { en: input.titleEn, ar: input.title?.ar ?? existing.title.ar, de: input.title?.de ?? existing.title.de } });
      delete (existing as unknown as Record<string, unknown>).titleEn;
      return existing;
    }
    if (input.kind === "live") requireCan(user, "catalog:write"); // live courses are designed by operation/admin
    else requireCan(user, "course:create-recorded");
    const c: Course = {
      id: uid("c"), kind: input.kind ?? "recorded", serviceMode: input.kind === "live" ? "small_group" : "recorded",
      title: { en: input.titleEn, ar: input.title?.ar ?? input.titleEn, de: input.title?.de ?? input.titleEn },
      description: input.description ?? { en: "", ar: "", de: "" },
      industryId: input.industryId ?? this.db.industries[0].id, fieldId: input.fieldId ?? this.db.fields[0].id,
      level: input.level ?? "basic", instructorId: input.kind === "live" ? null : (user!.role === "instructor" ? user!.id : input.instructorId ?? null),
      priceCents: input.priceCents ?? 0, discountPercent: input.discountPercent, discountUntil: input.discountUntil,
      freeUntil: input.freeUntil ?? null, hours: input.hours ?? (input.topics ?? []).reduce((s, t) => s + t.hours, 0) ?? 1,
      topics: input.topics ?? [], status: user!.role === "instructor" ? "pending" : "approved",
      featured: !!input.featured, rating: 0, students: 0, sales: 0, createdAt: new Date().toISOString(),
      meetingLink: input.meetingLink, providerIds: [],
    };
    this.db.courses.unshift(c); return c;
  }
  deleteCourse(actor: User | undefined, id: string) {
    const c = this.course(id);
    if (!(actor && (actor.role === "operation" || actor.role === "admin"))) {
      requireCan(actor, "course:edit-own");
      if (c.instructorId !== actor!.id) throw new ApiError(403, "Not your course");
    }
    this.db.courses = this.db.courses.filter((x) => x.id !== id); return { deleted: id };
  }
  approveCourse(actor: User | undefined, id: string, status: ApprovalStatus, note?: string) {
    requireCan(actor, "approve");
    const c = this.course(id); c.status = status; c.reviewNote = note;
    if (c.instructorId) this.notify(c.instructorId, `Course "${c.title.en}" ${status}${note ? `: ${note}` : ""}`, `الدورة "${c.title.ar}" ${status}`, `Kurs "${c.title.de}" ${status}`);
    return c;
  }
  decideInstructorRequest(actor: User | undefined, id: string, status: ApprovalStatus) {
    requireCan(actor, "approve");
    const r = this.db.instructorRequests.find((x) => x.id === id); if (!r) throw new ApiError(404, "Request not found");
    r.status = status;
    if (status === "approved") { const u = this.actor(r.userId); if (u) u.role = "instructor"; }
    this.notify(r.userId, `Instructor request ${status}`, `طلب المحاضر ${status}`, `Dozenten-Antrag ${status}`);
    return r;
  }
  upsertTrack(actor: User | undefined, input: Record<string, unknown>) {
    requireCan(actor, "track:write");
    const existing = input.id ? this.db.tracks.find((t) => t.id === input.id) : undefined;
    if (existing) { Object.assign(existing, input); return existing; }
    const levels = (input.levels as { level: "basic" | "advanced" | "expert"; courseIds: string[] }[]) ?? [];
    if (levels.length < 2 || levels.length > 3) throw new ApiError(400, "A track has 2–3 levels (Basic/Advanced/Expert)");
    const tr = { id: uid("track"), title: { en: String(input.titleEn ?? "New track"), ar: String(input.titleEn ?? "مسار جديد"), de: String(input.titleEn ?? "Neuer Track") }, description: { en: "", ar: "", de: "" }, industryId: String(input.industryId ?? this.db.industries[0].id), fieldId: String(input.fieldId ?? this.db.fields[0].id), levels, instructorIds: (input.instructorIds as string[]) ?? [], priceCents: Number(input.priceCents ?? 0), featured: false, rating: 0, students: 0, createdAt: new Date().toISOString() };
    this.db.tracks.unshift(tr); return tr;
  }
  deleteTrack(actor: User | undefined, id: string) { requireCan(actor, "track:write"); this.db.tracks = this.db.tracks.filter((t) => t.id !== id); return { deleted: id }; }
  upsertBanner(actor: User | undefined, input: { id?: string; titleEn: string; targetId: string; active: boolean }) {
    requireCan(actor, "banner:write");
    const existing = input.id ? this.db.banners.find((b) => b.id === input.id) : undefined;
    if (existing) { existing.title.en = input.titleEn; existing.targetId = input.targetId; existing.active = input.active; return existing; }
    const b = { id: uid("bn"), title: { en: input.titleEn, ar: input.titleEn, de: input.titleEn }, targetId: input.targetId, active: input.active };
    this.db.banners.unshift(b); return b;
  }
  setMeetingLink(actor: User | undefined, courseId: string, link: string) {
    requireCan(actor, "meeting:write"); const c = this.course(courseId);
    if (c.kind !== "live") throw new ApiError(400, "Meeting links belong to live courses");
    c.meetingLink = link; return c;
  }
  queueCampaign(actor: User | undefined, subject: string, segment: string) {
    requireCan(actor, "campaign:write");
    // Queued only: production sends via Resend with consent/unsubscribe (README). No fake "sent".
    const cmp = { id: uid("cmp"), subject, segment, audience: audienceSize(this.db, segment), status: "queued" as const, createdAt: new Date().toISOString() };
    this.db.campaigns.unshift(cmp); return cmp;
  }
  // ---- instructor / consultant ----
  selectLiveCourse(actor: User | undefined, courseId: string, provide: boolean) {
    const user = requireCan(actor, "live:select"); const c = this.course(courseId);
    if (c.kind !== "live") throw new ApiError(400, "Only live courses can be selected to provide");
    c.providerIds = provide ? [...new Set([...c.providerIds, user.id])] : c.providerIds.filter((id) => id !== user.id);
    return c;
  }
  addAvailability(actor: User | undefined, day: string, from: string, to: string) {
    const user = requireCan(actor, "availability:write");
    const a = { id: uid("a"), userId: user.id, day, from, to }; this.db.availability.push(a); return a;
  }
  upsertService(actor: User | undefined, titleEn: string, hourlyRateCents: number) {
    const user = requireCan(actor, "consultant:service");
    const s = { id: uid("s"), consultantId: user.id, title: { en: titleEn, ar: titleEn, de: titleEn }, description: { en: "", ar: "", de: "" }, hourlyRateCents, status: "pending" as ApprovalStatus };
    this.db.services.unshift(s); return s;
  }
  createTicket(actor: User | undefined, serviceId: string, subject: string, hours: number) {
    const user = requireCan(actor, "ticket:request");
    const svc = this.db.services.find((s) => s.id === serviceId); if (!svc) throw new ApiError(404, "Service not found");
    const tk = { id: uid("tk"), requesterId: user.id, consultantId: svc.consultantId, serviceId, subject, status: "requested" as TicketStatus, hours, createdAt: new Date().toISOString(), messages: [{ id: uid("tm"), authorId: user.id, text: subject, createdAt: new Date().toISOString() }] };
    this.db.tickets.unshift(tk); this.notify(svc.consultantId, `New consultation ticket: ${subject}`, `تذكرة استشارة جديدة: ${subject}`, `Neues Beratungsticket: ${subject}`);
    return tk;
  }
  transitionTicket(actor: User | undefined, id: string, to: TicketStatus, scheduledAt?: string) {
    const tk = this.db.tickets.find((x) => x.id === id); if (!tk) throw new ApiError(404, "Ticket not found");
    if (!actor || (actor.id !== tk.consultantId && actor.role !== "operation" && actor.role !== "admin"))
      throw new ApiError(403, "Only the assigned consultant (or operation) manages this ticket");
    if (!canTransitionTicket(tk.status, to)) throw new ApiError(400, `Ticket cannot move ${tk.status} → ${to}`);
    tk.status = to; if (scheduledAt) tk.scheduledAt = scheduledAt;
    this.notify(tk.requesterId, `Consultation ticket ${to}`, `تذكرة الاستشارة ${to}`, `Beratungsticket ${to}`);
    return tk;
  }
  messageTicket(actor: User | undefined, id: string, text: string) {
    const tk = this.db.tickets.find((x) => x.id === id); if (!tk) throw new ApiError(404, "Ticket not found");
    if (!actor || (actor.id !== tk.requesterId && actor.id !== tk.consultantId)) throw new ApiError(403, "Only ticket parties can message");
    const m = { id: uid("tm"), authorId: actor.id, text, createdAt: new Date().toISOString() }; tk.messages.push(m); return m;
  }
  // ---- blogs / community / support ----
  createBlog(actor: User | undefined, titleEn: string, body: string, industryId: string, fieldId: string) {
    const user = requireCan(actor, "blog:write");
    const b = { id: uid("b"), authorId: user.id, title: { en: titleEn, ar: titleEn, de: titleEn }, body: { en: body, ar: body, de: body }, industryId, fieldId, hidden: false, reactions: {}, comments: [], createdAt: new Date().toISOString() };
    this.db.blogs.unshift(b); return b;
  }
  blogAction(actor: User | undefined, id: string, action: "comment" | "react" | "hide" | "delete" | "edit", text?: string) {
    const b = this.db.blogs.find((x) => x.id === id); if (!b) throw new ApiError(404, "Blog not found");
    if (action === "hide") { requireCan(actor, "moderate"); b.hidden = !b.hidden; return b; }
    if (action === "delete" || action === "edit") {
      if (!actor || (actor.id !== b.authorId && actor.role !== "operation" && actor.role !== "admin")) throw new ApiError(403, "Only the author or operation can edit/delete");
      if (action === "delete") this.db.blogs = this.db.blogs.filter((x) => x.id !== id);
      else if (text) { b.body = { en: text, ar: text, de: text }; }
      return b;
    }
    const user = requireCan(actor, "blog:write"); // registered only: post/comment/react
    if (action === "comment") b.comments.push({ id: uid("bc"), authorId: user.id, text: text ?? "", createdAt: new Date().toISOString() });
    else b.reactions[user.id] = b.reactions[user.id] ? "" : "like";
    if (!b.reactions[user.id]) delete b.reactions[user.id];
    return b;
  }
  askQuestion(actor: User | undefined, title: string, body: string, industryId: string, fieldId: string, tags: string[]) {
    const user = requireCan(actor, "community:write");
    const q = { id: uid("q"), authorId: user.id, title, body, industryId, fieldId, tags, votes: {}, answers: [], createdAt: new Date().toISOString() };
    this.db.questions.unshift(q); return q;
  }
  questionAction(actor: User | undefined, id: string, action: "answer" | "vote" | "edit" | "delete" | "vote-answer", text?: string, answerId?: string) {
    const q = this.db.questions.find((x) => x.id === id); if (!q) throw new ApiError(404, "Question not found");
    const user = requireCan(actor, "community:write");
    if (action === "edit" || action === "delete") {
      if (q.authorId !== user.id && user.role !== "admin" && user.role !== "operation") throw new ApiError(403, "Only your own question can be edited/deleted");
      if (action === "delete") this.db.questions = this.db.questions.filter((x) => x.id !== id);
      else if (text) q.body = text;
      return q;
    }
    if (action === "answer") q.answers.push({ id: uid("qa"), authorId: user.id, text: text ?? "", votes: {}, createdAt: new Date().toISOString() });
    else if (action === "vote") q.votes[user.id] = q.votes[user.id] === 1 ? 0 : 1;
    else { const a = q.answers.find((x) => x.id === answerId); if (!a) throw new ApiError(404, "Answer not found"); a.votes[user.id] = a.votes[user.id] === 1 ? 0 : 1; }
    return q;
  }
  supportMessage(actor: User | undefined, text: string, threadUserId?: string) {
    const user = requireCan(actor, "support:write");
    const isStaff = user.role === "operation" || user.role === "admin";
    const threadId = `support-${isStaff && threadUserId ? threadUserId : user.id}`;
    const m = { id: uid("sm"), threadId, authorId: user.id, text, createdAt: new Date().toISOString(), monitored: true };
    this.db.support.push(m); return m;
  }
}

const g = globalThis as unknown as { __ilearnaRepo?: Repository };
export const repo = (): Repository => (g.__ilearnaRepo ??= new Repository());
