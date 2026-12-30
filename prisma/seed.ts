/**
 * Production seed sketch: mirrors demo seed data into PostgreSQL.
 * Usage: docker compose up -d && npx prisma migrate dev && npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const connectionString = process.env.DATABASE_URL ?? "postgresql://ilearna:ilearna@localhost:5435/ilearna?schema=public";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
async function main() {
  const industry = await prisma.industry.upsert({ where: { slug: "oil-gas" }, update: {},
    create: { slug: "oil-gas", nameEn: "Oil & Gas", nameAr: "النفط والغاز", nameDe: "Öl & Gas" } });
  const field = await prisma.field.upsert({ where: { slug: "process-safety" }, update: {},
    create: { slug: "process-safety", nameEn: "Process Safety", nameAr: "سلامة العمليات", nameDe: "Prozesssicherheit" } });
  const instructor = await prisma.user.upsert({ where: { email: "mesbah@ilearna.example" }, update: {},
    create: { email: "mesbah@ilearna.example", name: "Dr. Ahmed Mesbah", role: "INSTRUCTOR" } });
  await prisma.course.upsert({ where: { id: "seed-hazop1" }, update: {},
    create: { id: "seed-hazop1", kind: "RECORDED", titleEn: "HAZOP 1 — Fundamentals", titleAr: "HAZOP 1 — الأساسيات",
      titleDe: "HAZOP 1 — Grundlagen", industryId: industry.id, fieldId: field.id, level: "BASIC",
      instructorId: instructor.id, priceCents: 14900, hours: 8, status: "APPROVED", featured: true } });
  console.log("Seeded iLearna production sketch.");
}
main().finally(() => prisma.$disconnect());
