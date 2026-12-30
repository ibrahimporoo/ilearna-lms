import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
export async function GET() { return Response.json({ questions: repo().db.questions }); }
const schema = z.object({ action: z.enum(["ask", "answer", "vote", "edit", "delete", "vote-answer"]), id: z.string().optional(), title: z.string().optional(), text: z.string().optional(), industryId: z.string().optional(), fieldId: z.string().optional(), tags: z.array(z.string()).optional(), answerId: z.string().optional() });
export async function POST(req: Request) { const raw = await body(req); const actor = actorOf(req); const r = repo();
  return handle(() => { const input = schema.parse(raw); return input.action === "ask"
    ? { question: r.askQuestion(actor, input.title!, input.text ?? "", input.industryId!, input.fieldId!, input.tags ?? []) }
    : { question: r.questionAction(actor, input.id!, input.action, input.text, input.answerId) }; }); }
