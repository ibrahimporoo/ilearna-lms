import { repo } from "@/lib/repository";
import { filterCourses } from "@/lib/domain";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const courses = filterCourses(repo().db.courses, { q: p.get("q") ?? undefined, industryId: p.get("industryId") ?? undefined, fieldId: p.get("fieldId") ?? undefined, kind: p.get("kind") ?? undefined, cost: p.get("cost") ?? undefined, level: p.get("level") ?? undefined, topic: p.get("topic") ?? undefined, sort: p.get("sort") ?? undefined });
  return Response.json({ courses, tracks: repo().db.tracks, banners: repo().db.banners.filter(b => b.active) });
}
