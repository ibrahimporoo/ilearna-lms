import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
const schema = z.object({ action: z.enum(["add", "checkout", "extend", "favorite", "review", "become-instructor"]),
  itemId: z.string().optional(), itemKind: z.enum(["recorded", "live", "track", "topic"]).optional(),
  topicIds: z.array(z.string()).optional(), enrollmentId: z.string().optional(),
  targetId: z.string().optional(), targetKind: z.enum(["course", "track", "instructor", "consultant"]).optional(),
  rating: z.number().optional(), text: z.string().optional(), motivation: z.string().optional() });
export async function POST(req: Request) { const raw = await body(req); const actor = actorOf(req); const r = repo();
  return handle(() => { const input = schema.parse(raw);
    switch (input.action) {
      case "add": return { item: r.addToCart(actor, input.itemId!, input.itemKind!, input.topicIds), cartTotalCents: r.cartTotal(actor!.id) };
      case "checkout": return r.checkout(actor);
      case "extend": return { enrollment: r.extendEnrollment(actor, input.enrollmentId!) };
      case "favorite": return r.toggleFavorite(actor, input.targetId!, input.targetKind ?? "course");
      case "review": return { review: r.addReview(actor, input.targetId!, input.rating ?? 5, input.text ?? "") };
      case "become-instructor": return { request: r.becomeInstructor(actor, input.motivation ?? "") };
    }
  }); }
