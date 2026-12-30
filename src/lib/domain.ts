import type { Course, Db, Level, Role, TicketStatus, Track, User } from "./types";

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export const money = (cents: number) => `€${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

/** Pricing rules from the spec: time-limited free windows and time-boxed discounts. */
export function effectivePriceCents(item: { priceCents: number; discountPercent?: number; discountUntil?: string; freeUntil?: string | null }, now = new Date()): number {
  if (item.freeUntil && new Date(item.freeUntil) > now) return 0;
  if (item.discountPercent && item.discountUntil && new Date(item.discountUntil) > now)
    return Math.round(item.priceCents * (1 - item.discountPercent / 100));
  return item.priceCents;
}
export const isFreeNow = (c: Course, now = new Date()) => effectivePriceCents(c, now) === 0;

/** Topic booking: price is proportional to the selected topics' hours. */
export function topicPriceCents(course: Course, topicIds: string[], now = new Date()): number {
  if (course.kind !== "live") throw new ApiError(400, "Topics can only be booked on live courses");
  const totalHours = course.topics.reduce((s, t) => s + t.hours, 0);
  if (!totalHours) throw new ApiError(400, "Live course has no topics");
  const selected = course.topics.filter((t) => topicIds.includes(t.id));
  if (!selected.length) throw new ApiError(400, "Select at least one topic");
  const hours = selected.reduce((s, t) => s + t.hours, 0);
  return Math.round((effectivePriceCents(course, now) * hours) / totalHours);
}

/** Access rules: recorded = lifetime; live/track = 3 months after completion (or enrolment). */
export function accessUntilFor(kind: "recorded" | "live" | "track" | "topic", from = new Date()): string | null {
  if (kind === "recorded") return null;
  const d = new Date(from); d.setMonth(d.getMonth() + 3); return d.toISOString();
}
export function extendAccess(current: string | null, now = new Date()): string {
  const base = current && new Date(current) > now ? new Date(current) : now;
  const d = new Date(base); d.setMonth(d.getMonth() + 3); return d.toISOString();
}
export const isAccessActive = (accessUntil: string | null, now = new Date()) => accessUntil === null || new Date(accessUntil) > now;
export const EXTENSION_PRICE_CENTS = 4900;

export interface CourseFilters { q?: string; industryId?: string; fieldId?: string; kind?: string; cost?: string; level?: string; topic?: string; sort?: string; }
export function filterCourses(courses: Course[], f: CourseFilters, now = new Date()): Course[] {
  let out = courses.filter((c) => c.status === "approved");
  if (f.kind) out = out.filter((c) => c.kind === f.kind);
  if (f.industryId) out = out.filter((c) => c.industryId === f.industryId);
  if (f.fieldId) out = out.filter((c) => c.fieldId === f.fieldId);
  if (f.level) out = out.filter((c) => c.level === (f.level as Level));
  if (f.cost === "free") out = out.filter((c) => isFreeNow(c, now));
  if (f.cost === "paid") out = out.filter((c) => !isFreeNow(c, now));
  if (f.topic) out = out.filter((c) => c.topics.some((t) => Object.values(t.title).join(" ").toLowerCase().includes(f.topic!.toLowerCase())));
  if (f.q) { const q = f.q.toLowerCase(); out = out.filter((c) => Object.values(c.title).join(" ").toLowerCase().includes(q) || Object.values(c.description).join(" ").toLowerCase().includes(q)); }
  if (f.sort === "newest") out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  else if (f.sort === "popular") out.sort((a, b) => b.students - a.students);
  else if (f.sort === "rating") out.sort((a, b) => b.rating - a.rating);
  else if (f.sort === "price-asc") out.sort((a, b) => effectivePriceCents(a, now) - effectivePriceCents(b, now));
  return out;
}

/** API-enforced permission matrix. Admin = full control; operation = catalog/approvals/moderation. */
export type Action =
  | "catalog:write" | "track:write" | "banner:write" | "approve" | "moderate" | "meeting:write"
  | "campaign:write" | "course:create-recorded" | "course:edit-own" | "live:select" | "availability:write"
  | "consultant:service" | "ticket:request" | "ticket:manage" | "book" | "blog:write" | "community:write" | "support:write";
const MATRIX: Record<Role, Action[]> = {
  admin: ["catalog:write", "track:write", "banner:write", "approve", "moderate", "meeting:write", "campaign:write", "course:create-recorded", "course:edit-own", "live:select", "availability:write", "consultant:service", "ticket:request", "ticket:manage", "book", "blog:write", "community:write", "support:write"],
  operation: ["catalog:write", "track:write", "banner:write", "approve", "moderate", "meeting:write", "campaign:write", "ticket:request", "book", "blog:write", "community:write", "support:write"],
  instructor: ["course:create-recorded", "course:edit-own", "live:select", "availability:write", "ticket:request", "book", "blog:write", "community:write", "support:write"],
  consultant: ["consultant:service", "availability:write", "ticket:request", "ticket:manage", "book", "blog:write", "community:write", "support:write"],
  student: ["ticket:request", "book", "blog:write", "community:write", "support:write"],
};
export const can = (user: User | undefined, action: Action) => !!user && MATRIX[user.role].includes(action);
export function requireCan(user: User | undefined, action: Action): User {
  if (!user) throw new ApiError(401, "Login required (demo: pick a role in the switcher)");
  if (!can(user, action)) throw new ApiError(403, `Role ${user.role} may not perform ${action}`);
  return user;
}

/** Consultant ticket workflow: request → schedule → in progress → done. */
const TICKET_FLOW: Record<TicketStatus, TicketStatus[]> = {
  requested: ["scheduled", "cancelled"], scheduled: ["in_progress", "cancelled"],
  in_progress: ["done", "cancelled"], done: [], cancelled: [],
};
export const canTransitionTicket = (from: TicketStatus, to: TicketStatus) => TICKET_FLOW[from].includes(to);

/** Marketing audience segments (queued only — no fake sending). */
export function audienceSize(db: Db, segment: string): number {
  if (segment === "all-students") return db.users.filter((u) => u.role === "student").length + 1240;
  if (segment === "instructors") return db.users.filter((u) => u.role === "instructor").length + 86;
  if (segment.endsWith("-interested")) {
    const fieldId = segment.replace("-interested", "");
    const buyers = new Set(db.enrollments.map((e) => e.userId));
    return 40 + db.courses.filter((c) => c.fieldId === fieldId).reduce((s, c) => s + Math.round(c.students / 10), 0) + buyers.size;
  }
  return db.users.length;
}

export function operationStats(db: Db) {
  const revenue = db.enrollments.reduce((s, e) => s + e.paidCents, 0) + db.courses.reduce((s, c) => s + c.sales * effectivePriceCents(c), 0);
  return {
    users: db.users.length, courses: db.courses.length, live: db.courses.filter((c) => c.kind === "live").length,
    recorded: db.courses.filter((c) => c.kind === "recorded").length, tracks: db.tracks.length,
    enrollments: db.enrollments.length + db.courses.reduce((s, c) => s + c.students, 0),
    pendingApprovals: db.courses.filter((c) => c.status === "pending").length + db.instructorRequests.filter((r) => r.status === "pending").length,
    revenueCents: revenue,
    byIndustry: db.industries.map((i) => ({ label: i.name.en, value: db.courses.filter((c) => c.industryId === i.id).reduce((s, c) => s + c.students, 0) })),
    byField: db.fields.map((f) => ({ label: f.name.en, value: db.courses.filter((c) => c.fieldId === f.id).length })),
    salesTrend: [42, 58, 51, 73, 69, 88, 104],
  };
}
export function instructorStats(db: Db, instructorId: string) {
  const mine = db.courses.filter((c) => c.instructorId === instructorId);
  const providing = db.courses.filter((c) => c.providerIds.includes(instructorId));
  return {
    recorded: mine.length, liveProviding: providing.length,
    students: mine.reduce((s, c) => s + c.students, 0) + providing.reduce((s, c) => s + c.students, 0),
    sales: mine.reduce((s, c) => s + c.sales, 0),
    revenueCents: mine.reduce((s, c) => s + c.sales * effectivePriceCents(c), 0),
    paidCourses: mine.filter((c) => effectivePriceCents(c) > 0).length,
  };
}
export const trackCourseCount = (t: Track) => t.levels.reduce((s, l) => s + l.courseIds.length, 0);
export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;
