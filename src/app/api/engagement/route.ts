import { actorOf } from "@/lib/api";
import { repo } from "@/lib/repository";
export async function GET(req: Request) { const actor = actorOf(req);
  if (!actor) return Response.json({ error: "Login required" }, { status: 401 });
  const db = repo().db;
  return Response.json({ notifications: db.notifications.filter(n => n.userId === actor.id),
    enrollments: db.enrollments.filter(e => e.userId === actor.id),
    favorites: db.favorites.filter(f => f.userId === actor.id),
    cart: db.cart.filter(c => c.userId === actor.id), cartTotalCents: repo().cartTotal(actor.id) }); }
