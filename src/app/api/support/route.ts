import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
const schema = z.object({ text: z.string().min(1), threadUserId: z.string().optional() });
export async function POST(req: Request) { const raw = await body(req);
  return handle(() => { const input = schema.parse(raw); return { message: repo().supportMessage(actorOf(req), input.text, input.threadUserId) }; }); }
export async function GET(req: Request) { const actor = actorOf(req);
  if (!actor) return Response.json({ error: "Login required" }, { status: 401 });
  const staff = actor.role === "operation" || actor.role === "admin";
  return Response.json({ messages: repo().db.support.filter(m => staff || m.threadId === `support-${actor.id}`) }); }
