import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
const localized = z.object({ en: z.string().min(1), ar: z.string().min(1), de: z.string().min(1) });
const schema = z.looseObject({ action: z.string() });
export async function POST(req: Request) { const raw = await body(req); const actor = actorOf(req); const r = repo();
  return handle(() => { // eslint-disable-next-line @typescript-eslint/no-explicit-any -- operation payload is action-discriminated; repository re-validates
    const input = schema.parse(raw) as any;
    switch (input.action) {
      case "taxonomy-upsert": return r.upsertTaxonomy(actor, input.kind, input.id, localized.parse(input.name));
      case "taxonomy-delete": return r.deleteTaxonomy(actor, input.kind, input.id);
      case "course-upsert": return { course: r.upsertCourse(actor, input) };
      case "course-delete": return r.deleteCourse(actor, input.id);
      case "course-approve": return { course: r.approveCourse(actor, input.id, input.status, input.note) };
      case "instructor-decide": return { request: r.decideInstructorRequest(actor, input.id, input.status) };
      case "track-upsert": return { track: r.upsertTrack(actor, input) };
      case "track-delete": return r.deleteTrack(actor, input.id);
      case "banner-upsert": return { banner: r.upsertBanner(actor, input) };
      case "meeting-link": return { course: r.setMeetingLink(actor, input.courseId, input.link) };
      case "campaign-queue": return { campaign: r.queueCampaign(actor, input.subject, input.segment) };
      default: throw new Error("Unknown operation action");
    }
  }); }
