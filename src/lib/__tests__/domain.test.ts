import { describe, expect, it } from "vitest";
import { accessUntilFor, audienceSize, can, effectivePriceCents, extendAccess, filterCourses, isAccessActive, topicPriceCents } from "../domain";
import { Repository } from "../repository";
import { seed } from "../seed";

const db = seed();
const course = (id: string) => db.courses.find((c) => c.id === id)!;
const user = (id: string) => db.users.find((u) => u.id === id)!;

describe("pricing", () => {
  it("applies time-boxed discount and time-limited free", () => {
    expect(effectivePriceCents(course("c-hazop1"))).toBe(10430); // 14900 -30%
    expect(effectivePriceCents(course("c-hse-cement"))).toBe(0); // free window open
    expect(effectivePriceCents({ priceCents: 10000, freeUntil: new Date(Date.now() - 1000).toISOString() })).toBe(10000);
    expect(effectivePriceCents({ priceCents: 10000, discountPercent: 50, discountUntil: new Date(Date.now() - 1000).toISOString() })).toBe(10000);
  });
  it("prices live topics by their hours", () => {
    const live = course("live-hazop"); // 40000c, 10h total
    expect(topicPriceCents(live, ["t-nodes"])).toBe(12000); // 3h
    expect(topicPriceCents(live, ["t-nodes", "t-guidewords"])).toBe(20000); // 5h
    expect(() => topicPriceCents(course("c-hazop1"), ["x"])).toThrow(/live/);
  });
});

describe("access expiry", () => {
  it("recorded is lifetime, live/track expire after 3 months, extension adds 3", () => {
    expect(accessUntilFor("recorded")).toBeNull();
    const from = new Date("2026-01-15T00:00:00Z");
    expect(accessUntilFor("live", from)).toBe("2026-04-15T00:00:00.000Z");
    expect(isAccessActive(null)).toBe(true);
    expect(isAccessActive("2020-01-01")).toBe(false);
    expect(extendAccess("2020-01-01", from)).toBe("2026-04-15T00:00:00.000Z");
  });
});

describe("catalog filters", () => {
  it("filters by industry, field, type, cost, level, topic and search", () => {
    expect(filterCourses(db.courses, { industryId: "cement" }).map((c) => c.id)).toContain("live-kiln");
    expect(filterCourses(db.courses, { kind: "live", fieldId: "process-safety" }).every((c) => c.kind === "live")).toBe(true);
    expect(filterCourses(db.courses, { cost: "free" }).map((c) => c.id)).toEqual(["c-hse-cement"]);
    expect(filterCourses(db.courses, { level: "expert" }).map((c) => c.id)).toContain("c-lopa");
    expect(filterCourses(db.courses, { topic: "HAZOP Nodes" }).map((c) => c.id)).toEqual(["live-hazop"]);
    expect(filterCourses(db.courses, { q: "HAZOP" }).length).toBeGreaterThanOrEqual(3);
    expect(filterCourses(db.courses, {}).some((c) => c.status === "pending")).toBe(false);
  });
});

describe("permissions (API-enforced in repository)", () => {
  it("matrix: student cannot approve, operation can, instructor cannot design live", () => {
    expect(can(user("u-student"), "approve")).toBe(false);
    expect(can(user("u-operation"), "approve")).toBe(true);
    expect(can(user("u-admin"), "campaign:write")).toBe(true);
    const r = new Repository(seed());
    expect(() => r.approveCourse(r.actor("u-student"), "c-pending", "approved")).toThrow(/may not/);
    expect(() => r.upsertCourse(r.actor("u-inst1"), { kind: "live", titleEn: "Sneaky live" })).toThrow(/may not/);
    expect(() => r.queueCampaign(r.actor("u-student"), "x", "all-students")).toThrow(/may not/);
    expect(() => r.createBlog(undefined, "x", "y", "oil-gas", "hse")).toThrow(/Login/);
  });
  it("instructors edit only their own recorded courses", () => {
    const r = new Repository(seed());
    expect(() => r.deleteCourse(r.actor("u-inst2"), "c-hazop1")).toThrow(/Not your course/);
    expect(r.deleteCourse(r.actor("u-inst1"), "c-hazop1")).toEqual({ deleted: "c-hazop1" });
  });
});

describe("approval workflow", () => {
  it("pending instructor course → revise with note → approved; become-instructor approval flips role", () => {
    const r = new Repository(seed());
    const created = r.upsertCourse(r.actor("u-inst1"), { kind: "recorded", titleEn: "HAZOP 3", priceCents: 10000 });
    expect(created.status).toBe("pending");
    r.approveCourse(r.actor("u-operation"), created.id, "revise", "Add outcomes");
    expect(r.course(created.id).reviewNote).toBe("Add outcomes");
    r.approveCourse(r.actor("u-operation"), created.id, "approved");
    const req = r.becomeInstructor(r.actor("u-student"), "10 years process safety");
    r.decideInstructorRequest(r.actor("u-operation"), req.id, "approved");
    expect(r.actor("u-student")!.role).toBe("instructor");
  });
});

describe("booking & checkout", () => {
  it("topic booking + checkout creates 3-month access; recorded is lifetime; extension works", () => {
    const r = new Repository(seed()); const student = r.actor("u-student2");
    r.addToCart(student, "live-hazop", "topic", ["t-nodes", "t-report"]); // 5h of 10h = 20000
    r.addToCart(student, "c-lopa", "recorded");
    expect(r.cartTotal(student!.id)).toBe(20000 + 24900);
    const out = r.checkout(student);
    expect(out.demo).toBe(true);
    const topic = out.enrollments.find((e) => e.itemKind === "topic")!;
    expect(topic.accessUntil).not.toBeNull(); expect(isAccessActive(topic.accessUntil)).toBe(true);
    expect(out.enrollments.find((e) => e.itemKind === "recorded")!.accessUntil).toBeNull();
    const before = topic.accessUntil; r.extendEnrollment(student, topic.id);
    expect(new Date(topic.accessUntil!) > new Date(before!)).toBe(true);
  });
});

describe("consultant ticket workflow", () => {
  it("request → schedule → in progress → done, invalid jumps rejected, parties only", () => {
    const r = new Repository(seed());
    const tk = r.createTicket(r.actor("u-student"), "s1", "PSM audit help", 2);
    expect(tk.status).toBe("requested");
    expect(() => r.transitionTicket(r.actor("u-cons1"), tk.id, "done")).toThrow(/cannot move/);
    expect(() => r.transitionTicket(r.actor("u-student"), tk.id, "scheduled")).toThrow(/assigned consultant/);
    r.transitionTicket(r.actor("u-cons1"), tk.id, "scheduled", new Date().toISOString());
    r.messageTicket(r.actor("u-student"), tk.id, "Sharing the register now.");
    expect(() => r.messageTicket(r.actor("u-student2"), tk.id, "hi")).toThrow(/parties/);
    r.transitionTicket(r.actor("u-cons1"), tk.id, "in_progress");
    r.transitionTicket(r.actor("u-cons1"), tk.id, "done");
    expect(tk.status).toBe("done");
  });
});

describe("blogs, community, campaigns, tracks", () => {
  it("moderation hides blogs; own-question rules; campaign queued with audience; track needs 2-3 levels", () => {
    const r = new Repository(seed());
    r.blogAction(r.actor("u-operation"), "b1", "hide");
    expect(r.db.blogs.find((b) => b.id === "b1")!.hidden).toBe(true);
    expect(() => r.questionAction(r.actor("u-student2"), "q1", "delete")).toThrow(/own/);
    const cmp = r.queueCampaign(r.actor("u-operation"), "New track", "process-safety-interested");
    expect(cmp.status).toBe("queued"); expect(cmp.audience).toBe(audienceSize(r.db, "process-safety-interested"));
    expect(() => r.upsertTrack(r.actor("u-operation"), { titleEn: "Bad", levels: [{ level: "basic", courseIds: ["c-hazop1"] }] })).toThrow(/2–3 levels/);
    const tr = r.upsertTrack(r.actor("u-operation"), { titleEn: "Good", levels: [{ level: "basic", courseIds: ["c-hazop1"] }, { level: "advanced", courseIds: ["live-hazop"] }] });
    expect(tr.levels).toHaveLength(2);
  });
});
