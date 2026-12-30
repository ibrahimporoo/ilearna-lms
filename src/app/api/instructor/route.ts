import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
import { instructorStats } from "@/lib/domain";
const schema = z.object({ action: z.enum(["select-live", "availability", "stats"]), courseId: z.string().optional(), provide: z.boolean().optional(), day: z.string().optional(), from: z.string().optional(), to: z.string().optional() });
export async function POST(req: Request) { const raw = await body(req); const actor = actorOf(req); const r = repo();
  return handle(() => { const input = schema.parse(raw);
    if (input.action === "select-live") return { course: r.selectLiveCourse(actor, input.courseId!, input.provide ?? true) };
    if (input.action === "availability") return { availability: r.addAvailability(actor, input.day!, input.from!, input.to!) };
    if (!actor) throw new Error("Login required");
    return { stats: instructorStats(r.db, actor.id) };
  }); }
