import { repo } from "@/lib/repository";
import { operationStats } from "@/lib/domain";
export async function GET() { const db = repo().db; return Response.json({ db, stats: operationStats(db), demo: true }); }
