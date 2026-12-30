import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
export async function GET(req: Request) { // public read
  const p = new URL(req.url).searchParams; let blogs = repo().db.blogs;
  const actor = actorOf(req); const staff = actor && (actor.role === "operation" || actor.role === "admin");
  if (!staff) blogs = blogs.filter(b => !b.hidden);
  if (p.get("industryId")) blogs = blogs.filter(b => b.industryId === p.get("industryId"));
  if (p.get("fieldId")) blogs = blogs.filter(b => b.fieldId === p.get("fieldId"));
  blogs = [...blogs].sort((a, b) => p.get("sort") === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  return Response.json({ blogs }); }
const schema = z.object({ action: z.enum(["create", "comment", "react", "hide", "delete", "edit"]), id: z.string().optional(), titleEn: z.string().optional(), text: z.string().optional(), industryId: z.string().optional(), fieldId: z.string().optional() });
export async function POST(req: Request) { const raw = await body(req); const actor = actorOf(req); const r = repo();
  return handle(() => { const input = schema.parse(raw); return input.action === "create"
    ? { blog: r.createBlog(actor, input.titleEn!, input.text ?? "", input.industryId!, input.fieldId!) }
    : { blog: r.blogAction(actor, input.id!, input.action, input.text) }; }); }
