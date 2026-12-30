import { z } from "zod";
import { actorOf, body, handle } from "@/lib/api";
import { repo } from "@/lib/repository";
const schema = z.object({ action: z.enum(["service-create", "ticket-create", "ticket-transition", "ticket-message"]),
  titleEn: z.string().optional(), hourlyRateCents: z.number().optional(), serviceId: z.string().optional(),
  subject: z.string().optional(), hours: z.number().optional(), id: z.string().optional(),
  to: z.enum(["requested", "scheduled", "in_progress", "done", "cancelled"]).optional(), scheduledAt: z.string().optional(), text: z.string().optional() });
export async function POST(req: Request) { const raw = await body(req); const actor = actorOf(req); const r = repo();
  return handle(() => { const input = schema.parse(raw);
    switch (input.action) {
      case "service-create": return { service: r.upsertService(actor, input.titleEn!, input.hourlyRateCents ?? 0) };
      case "ticket-create": return { ticket: r.createTicket(actor, input.serviceId!, input.subject!, input.hours ?? 1) };
      case "ticket-transition": return { ticket: r.transitionTicket(actor, input.id!, input.to!, input.scheduledAt) };
      case "ticket-message": return { message: r.messageTicket(actor, input.id!, input.text ?? "") };
    }
  }); }
