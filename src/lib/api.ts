import { NextResponse } from "next/server";
import { ApiError } from "./domain";
import { repo } from "./repository";
export const actorOf = (req: Request) => repo().actor(req.headers.get("x-actor-id"));
export function handle(fn: () => unknown) {
  try { return NextResponse.json(fn() as object); }
  catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    if (e && typeof e === "object" && "issues" in e) return NextResponse.json({ error: "Validation failed", issues: (e as { issues: unknown }).issues }, { status: 400 });
    return NextResponse.json({ error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
  }
}
export const body = async (req: Request) => (await req.json().catch(() => ({}))) as Record<string, unknown>;
