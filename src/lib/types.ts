export type Lang = "ar" | "en" | "de";
export type Localized = Record<Lang, string>;
export type Role = "admin" | "operation" | "student" | "instructor" | "consultant";
export type CourseKind = "recorded" | "live";
export type Level = "basic" | "advanced" | "expert";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "revise";
export type TicketStatus = "requested" | "scheduled" | "in_progress" | "done" | "cancelled";

export interface User { id: string; name: string; role: Role; title: Localized; bio: Localized; rating: number; students: number; hourlyRateCents?: number; introVideo?: string; email: string; }
export interface Industry { id: string; name: Localized; }
export interface Field { id: string; name: Localized; }
export interface Topic { id: string; title: Localized; hours: number; }
export interface Course {
  id: string; kind: CourseKind; title: Localized; description: Localized;
  industryId: string; fieldId: string; level: Level; instructorId: string | null;
  priceCents: number; discountPercent?: number; discountUntil?: string;
  freeUntil?: string | null; hours: number; topics: Topic[];
  status: ApprovalStatus; reviewNote?: string; featured: boolean;
  rating: number; students: number; sales: number; createdAt: string;
  meetingLink?: string; providerIds: string[]; // instructors who selected this live course
  serviceMode?: "one_to_one" | "small_group" | "recorded";
}
export interface TrackLevel { level: Level; courseIds: string[]; }
export interface Track {
  id: string; title: Localized; description: Localized; industryId: string; fieldId: string;
  levels: TrackLevel[]; instructorIds: string[]; priceCents: number;
  freeUntil?: string | null; featured: boolean; rating: number; students: number; createdAt: string;
}
export interface Enrollment {
  id: string; userId: string; itemId: string; itemKind: CourseKind | "track" | "topic";
  topicIds?: string[]; enrolledAt: string; completedAt?: string | null;
  accessUntil: string | null; // null = lifetime (recorded)
  paidCents: number; extensions: number;
}
export interface CartItem { id: string; userId: string; itemId: string; itemKind: CourseKind | "track" | "topic"; topicIds?: string[]; }
export interface Favorite { id: string; userId: string; targetId: string; targetKind: "course" | "track" | "instructor" | "consultant"; }
export interface Review { id: string; userId: string; targetId: string; rating: number; text: string; createdAt: string; }
export interface Availability { id: string; userId: string; day: string; from: string; to: string; note?: string; }
export interface ConsultantService { id: string; consultantId: string; title: Localized; description: Localized; hourlyRateCents: number; status: ApprovalStatus; }
export interface TicketMessage { id: string; authorId: string; text: string; createdAt: string; }
export interface Ticket {
  id: string; requesterId: string; consultantId: string; serviceId: string; subject: string;
  status: TicketStatus; scheduledAt?: string; hours: number; messages: TicketMessage[]; createdAt: string;
}
export interface BlogComment { id: string; authorId: string; text: string; createdAt: string; }
export interface Blog {
  id: string; authorId: string; title: Localized; body: Localized; industryId: string; fieldId: string;
  hidden: boolean; reactions: Record<string, string>; comments: BlogComment[]; createdAt: string;
}
export interface Answer { id: string; authorId: string; text: string; votes: Record<string, number>; createdAt: string; }
export interface Question {
  id: string; authorId: string; title: string; body: string; industryId: string; fieldId: string;
  tags: string[]; votes: Record<string, number>; answers: Answer[]; createdAt: string;
}
export interface Banner { id: string; title: Localized; targetId: string; active: boolean; }
export interface AppNotification { id: string; userId: string; text: Localized; read: boolean; createdAt: string; }
export interface SupportMessage { id: string; threadId: string; authorId: string; text: string; createdAt: string; monitored?: boolean; }
export interface Campaign { id: string; subject: string; segment: string; audience: number; status: "queued" | "draft"; createdAt: string; }
export interface InstructorRequest { id: string; userId: string; motivation: string; status: ApprovalStatus; }

export interface Db {
  users: User[]; industries: Industry[]; fields: Field[]; courses: Course[]; tracks: Track[];
  enrollments: Enrollment[]; cart: CartItem[]; favorites: Favorite[]; reviews: Review[];
  availability: Availability[]; services: ConsultantService[]; tickets: Ticket[];
  blogs: Blog[]; questions: Question[]; banners: Banner[]; notifications: AppNotification[];
  support: SupportMessage[]; campaigns: Campaign[]; instructorRequests: InstructorRequest[];
}
