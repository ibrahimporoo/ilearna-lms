"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon, Logo } from "@/components/icons";
import { BarChart, Donut, LineChart } from "@/components/charts";
import { detectLang, pick, t } from "@/lib/i18n";
import { effectivePriceCents, filterCourses, instructorStats, isAccessActive, money, operationStats, topicPriceCents, EXTENSION_PRICE_CENTS } from "@/lib/domain";
import type { Course, Db, Lang, Track, User } from "@/lib/types";

type View = "home" | "catalog" | "tracks" | "live" | "instructors" | "blogs" | "community" | "dashboard" | "cart" | "legal";
const btn = "rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50";
const btn2 = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-teal-600 hover:text-teal-700";
const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const card = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm";

export default function Home() {
  const [db, setDb] = useState<Db | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [view, setView] = useState<View>("home");
  const [actorId, setActorId] = useState("u-student");
  const [msg, setMsg] = useState("");
  const [detail, setDetail] = useState<{ kind: "course" | "track" | "user"; id: string } | null>(null);
  const [legal, setLegal] = useState("about");
  const [filters, setFilters] = useState({ q: "", industryId: "", fieldId: "", kind: "", cost: "", level: "", topic: "", sort: "popular" });
  const [blogFilter, setBlogFilter] = useState({ industryId: "", fieldId: "", sort: "newest" });
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [availabilityView, setAvailabilityView] = useState<"calendar" | "list">("calendar");

  const load = useCallback(async () => {
    const r = await fetch("/api/bootstrap"); const j = await r.json(); setDb(j.db);
  }, []);
  useEffect(() => { setLang(detectLang()); load(); }, [load]);
  useEffect(() => {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    window.localStorage.setItem("ilearna-lang", lang);
  }, [lang]);

  const api = useCallback(async (path: string, body: Record<string, unknown>) => {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", "x-actor-id": actorId }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(`Error ${r.status}: ${j.error ?? "request failed"}`); throw new Error(j.error); }
    setMsg("OK — saved via API."); await load(); return j;
  }, [actorId, load]);

  const actor: User | undefined = db?.users.find((u) => u.id === actorId);
  const nameOf = (id?: string | null) => db?.users.find((u) => u.id === id)?.name ?? "iLearna team";
  const indName = (id: string) => { const x = db?.industries.find((i) => i.id === id); return x ? pick(x.name, lang) : id; };
  const fldName = (id: string) => { const x = db?.fields.find((i) => i.id === id); return x ? pick(x.name, lang) : id; };
  const approved = useMemo(() => (db ? db.courses.filter((c) => c.status === "approved") : []), [db]);
  const catalog = useMemo(() => (db ? filterCourses(db.courses, { ...filters, industryId: filters.industryId || undefined, fieldId: filters.fieldId || undefined, kind: filters.kind || undefined, cost: filters.cost || undefined, level: filters.level || undefined, topic: filters.topic || undefined }) : []), [db, filters]);

  if (!db || !actor) return <main className="p-10 text-center">Loading iLearna…</main>;
  const stats = operationStats(db);
  const myCart = db.cart.filter((c) => c.userId === actor.id);
  const cartTotal = myCart.reduce((s, i) => {
    if (i.itemKind === "track") return s + effectivePriceCents(db.tracks.find((x) => x.id === i.itemId) ?? { priceCents: 0 });
    const c = db.courses.find((x) => x.id === i.itemId); if (!c) return s;
    return s + (i.itemKind === "topic" ? topicPriceCents(c, i.topicIds ?? []) : effectivePriceCents(c));
  }, 0);
  const nav: [View, string][] = [["home", t("home", lang)], ["catalog", t("catalog", lang)], ["tracks", t("tracks", lang)], ["live", t("live", lang)], ["instructors", t("instructors", lang)], ["blogs", t("blogs", lang)], ["community", t("community", lang)], ["dashboard", t("dashboard", lang)], ["cart", `${t("cart", lang)} (${myCart.length})`]];

  const courseCard = (c: Course) => {
    const price = effectivePriceCents(c); const fav = db.favorites.some((f) => f.userId === actor.id && f.targetId === c.id);
    return (<article key={c.id} className={card}>
      <div className="flex items-start justify-between gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${c.kind === "live" ? "bg-amber-100 text-amber-800" : "bg-teal-100 text-teal-800"}`}>{c.kind === "live" ? t("liveLabel", lang) : t("recorded", lang)} · {t(c.level, lang)}</span>
        <button aria-label="favorite" className={fav ? "text-rose-600" : "text-slate-400"} onClick={() => api("/api/checkout", { action: "favorite", targetId: c.id, targetKind: "course" }).catch(() => {})}><Icon name="heart" /></button>
      </div>
      <h3 className="mt-2 font-bold text-[#0b2440]">{pick(c.title, lang)}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{pick(c.description, lang)}</p>
      <p className="mt-2 text-xs text-slate-500">{indName(c.industryId)} · {fldName(c.fieldId)} · {c.hours} {t("hours", lang)}</p>
      <p className="mt-1 flex items-center gap-1 text-sm"><Icon name="star" size={15} /> {c.rating || "—"} · {c.students.toLocaleString()} {t("students", lang)} · {nameOf(c.instructorId ?? c.providerIds[0])}</p>
      <p className="mt-2 text-lg font-extrabold text-[#0b2440]">{price === 0 ? t("free", lang) : money(price)}
        {price > 0 && price < c.priceCents && <span className="ms-2 text-sm font-normal text-slate-400 line-through">{money(c.priceCents)}</span>}
        {c.freeUntil && price === 0 && <span className="ms-2 text-xs font-semibold text-teal-700">free until {c.freeUntil.slice(0, 10)}</span>}</p>
      <p className="text-xs text-slate-500">{c.kind === "recorded" ? t("lifetime", lang) : t("threeMonths", lang)}</p>
      <div className="mt-3 flex gap-2">
        <button className={btn} onClick={() => api("/api/checkout", { action: "add", itemId: c.id, itemKind: c.kind }).catch(() => {})}>{t("addCart", lang)}</button>
        <button className={btn2} onClick={() => { setDetail({ kind: "course", id: c.id }); setSelectedTopics([]); }}>{t("details", lang)}</button>
      </div>
    </article>);
  };
  const trackCard = (tr: Track) => (<article key={tr.id} className={card}>
    <span className="rounded-full bg-[#0b2440] px-2 py-0.5 text-xs font-bold text-amber-400">{tr.levels.map((l) => t(l.level, lang)).join(" → ")}</span>
    <h3 className="mt-2 font-bold text-[#0b2440]">{pick(tr.title, lang)}</h3>
    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{pick(tr.description, lang)}</p>
    <p className="mt-2 text-xs text-slate-500">{indName(tr.industryId)} · {fldName(tr.fieldId)} · {tr.levels.reduce((s, l) => s + l.courseIds.length, 0)} courses · {tr.instructorIds.map(nameOf).join(", ")}</p>
    <p className="mt-2 text-lg font-extrabold">{effectivePriceCents(tr) === 0 ? t("free", lang) : money(effectivePriceCents(tr))}</p>
    <div className="mt-3 flex gap-2">
      <button className={btn} onClick={() => api("/api/checkout", { action: "add", itemId: tr.id, itemKind: "track" }).catch(() => {})}>{t("addCart", lang)}</button>
      <button className={btn2} onClick={() => setDetail({ kind: "track", id: tr.id })}>{t("details", lang)}</button>
    </div></article>);
  const personCard = (u: User) => (<article key={u.id} className={card}>
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0b2440] text-lg font-bold text-teal-300">{u.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
    <h3 className="mt-2 font-bold">{u.name}</h3><p className="text-sm text-teal-700">{pick(u.title, lang)}</p>
    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{pick(u.bio, lang)}</p>
    <p className="mt-2 flex items-center gap-1 text-sm"><Icon name="star" size={15} /> {u.rating} · {u.students.toLocaleString()} {t("students", lang)}{u.hourlyRateCents ? ` · ${money(u.hourlyRateCents)}/h` : ""}</p>
    {u.introVideo && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Icon name="play" size={14} /> Intro video: {u.introVideo}</p>}
    <div className="mt-3 flex gap-2">
      <button className={btn2} onClick={() => setDetail({ kind: "user", id: u.id })}>{t("details", lang)}</button>
      <button className={btn2} onClick={() => api("/api/checkout", { action: "favorite", targetId: u.id, targetKind: u.role === "consultant" ? "consultant" : "instructor" }).catch(() => {})}><Icon name="heart" size={15} /></button>
    </div></article>);
  const section = (title: string, children: React.ReactNode) => (<section className="mx-auto max-w-7xl px-4 py-6">
    <h2 className="mb-4 text-2xl font-extrabold text-[#0b2440]">{title}</h2>{children}</section>);
  const grid = (children: React.ReactNode) => <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
  const filterBar = (kindLock?: string) => (<div className={`${card} mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-4`}>
    <input className={input} placeholder={t("search", lang)} value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
    <select className={input} value={filters.industryId} onChange={(e) => setFilters({ ...filters, industryId: e.target.value })}><option value="">{t("industry", lang)}: {t("all", lang)}</option>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
    <select className={input} value={filters.fieldId} onChange={(e) => setFilters({ ...filters, fieldId: e.target.value })}><option value="">{t("field", lang)}: {t("all", lang)}</option>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
    {!kindLock && <select className={input} value={filters.kind} onChange={(e) => setFilters({ ...filters, kind: e.target.value })}><option value="">{t("type", lang)}: {t("all", lang)}</option><option value="recorded">{t("recorded", lang)}</option><option value="live">{t("liveLabel", lang)}</option></select>}
    <select className={input} value={filters.cost} onChange={(e) => setFilters({ ...filters, cost: e.target.value })}><option value="">{t("cost", lang)}: {t("all", lang)}</option><option value="free">{t("free", lang)}</option><option value="paid">{t("paid", lang)}</option></select>
    <select className={input} value={filters.level} onChange={(e) => setFilters({ ...filters, level: e.target.value })}><option value="">{t("level", lang)}: {t("all", lang)}</option><option value="basic">{t("basic", lang)}</option><option value="advanced">{t("advanced", lang)}</option><option value="expert">{t("expert", lang)}</option></select>
    <input className={input} placeholder="Topic (live) e.g. HAZOP Nodes" value={filters.topic} onChange={(e) => setFilters({ ...filters, topic: e.target.value })} />
    <select className={input} value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}><option value="popular">{t("popular", lang)}</option><option value="newest">{t("newest", lang)}</option><option value="rating">Rating</option><option value="price-asc">Price ↑</option></select>
  </div>);

  const instructors = db.users.filter((u) => u.role === "instructor");
  const consultants = db.users.filter((u) => u.role === "consultant");
  const detailCourse = detail?.kind === "course" ? db.courses.find((c) => c.id === detail.id) : undefined;
  const detailTrack = detail?.kind === "track" ? db.tracks.find((x) => x.id === detail.id) : undefined;
  const detailUser = detail?.kind === "user" ? db.users.find((u) => u.id === detail.id) : undefined;

  return (<div className="min-h-screen">
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <button onClick={() => setView("home")} aria-label="iLearna home"><Logo /></button>
        <nav className="flex flex-wrap gap-1">{nav.map(([v, label]) => (
          <button key={v} onClick={() => setView(v)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${view === v ? "bg-[#0b2440] text-white" : "text-slate-700 hover:bg-slate-100"}`}>{label}</button>))}
        </nav>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-slate-500">{t("roleSwitcher", lang)}
            <select className="ms-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" value={actorId} onChange={(e) => setActorId(e.target.value)}>
              {db.users.map((u) => <option key={u.id} value={u.id}>{u.role}: {u.name}</option>)}
            </select></label>
          <div className="flex overflow-hidden rounded-lg border border-slate-300" role="group" aria-label="Language">
            {(["ar", "en", "de"] as Lang[]).map((l) => <button key={l} onClick={() => setLang(l)} className={`px-2.5 py-1.5 text-sm font-bold ${lang === l ? "bg-teal-600 text-white" : "bg-white"}`}>{l === "ar" ? "العربية" : l.toUpperCase()}</button>)}
          </div>
        </div>
      </div>
      {msg && <div className="bg-amber-50 px-4 py-2 text-center text-sm font-semibold text-amber-900" role="status">{msg} <button className="underline" onClick={() => setMsg("")}>×</button></div>}
    </header>

    {view === "home" && (<main>
      <section className="bg-[#0b2440] text-white"><div className="mx-auto max-w-7xl px-4 py-14">
        <p className="flex items-center gap-2 font-bold text-amber-400"><Icon name="factory" /> Industrial Learning Association</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">{t("tagline", lang)}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-300">{t("sub", lang)}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="rounded-lg bg-amber-500 px-5 py-3 font-bold text-[#0b2440]" onClick={() => setView("catalog")}>{t("catalog", lang)}</button>
          <button className="rounded-lg border border-teal-400 px-5 py-3 font-bold text-teal-300" onClick={() => setView("tracks")}>{t("tracks", lang)}</button>
          <button className="rounded-lg border border-slate-500 px-5 py-3 font-bold" onClick={() => setView("dashboard")}>{t("becomeInstructor", lang)}</button>
        </div>
        <div className="mt-8 grid max-w-2xl grid-cols-3 gap-4 text-center">
          {[[stats.enrollments.toLocaleString(), t("students", lang)], [String(approved.length), t("catalog", lang)], [String(db.tracks.length), t("tracks", lang)]].map(([v, l]) => (
            <div key={l} className="rounded-2xl bg-white/10 p-4"><div className="text-2xl font-extrabold text-teal-300">{v}</div><div className="text-sm text-slate-300">{l}</div></div>))}
        </div>
        {db.banners.filter((b) => b.active).map((b) => <p key={b.id} className="mt-4 inline-block rounded-full bg-amber-500/20 px-4 py-1.5 me-2 text-sm font-semibold text-amber-300">{pick(b.title, lang)}</p>)}
      </div></section>
      {section(t("services", lang), grid([
        ["live", lang === "ar" ? "مباشر فردي 1:1" : lang === "de" ? "Live 1:1" : "Live One-to-One", lang === "ar" ? "تدريب فردي حسب توفر المحاضر، برابط اجتماع تديره العمليات." : lang === "de" ? "Einzel-Coaching nach Dozenten-Verfügbarkeit, Meeting-Link vom Betriebsteam verwaltet." : "Individual coaching on instructor availability, meeting link managed by operation."],
        ["users", lang === "ar" ? "مباشر مجموعات صغيرة" : lang === "de" ? "Live Kleingruppen" : "Live Small Groups", lang === "ar" ? "ورش تفاعلية بمواضيع وساعات واضحة، احجز موضوعًا واحدًا أو الكل." : lang === "de" ? "Interaktive Workshops mit Themen & Stunden — einzeln oder komplett buchbar." : "Interactive workshops with clear sub-topics & hours — book one topic or all."],
        ["play", lang === "ar" ? "دورات مسجلة" : lang === "de" ? "Aufgezeichnete Kurse" : "Recorded Courses", lang === "ar" ? "من تصميم المحاضرين، وصول مدى الحياة، خصومات مؤقتة." : lang === "de" ? "Von Dozenten erstellt, lebenslanger Zugang, zeitlich begrenzte Rabatte." : "Instructor-designed, lifetime access, time-boxed discounts."],
      ].map(([icon, title, text]) => <article key={title} className={card}><span className="text-teal-600"><Icon name={icon} size={30} /></span><h3 className="mt-2 font-bold">{title}</h3><p className="text-sm text-slate-600">{text}</p></article>)))}
      {section(t("mainTracks", lang), grid(db.tracks.map(trackCard)))}
      {section(t("topInstructors", lang), grid([...instructors].sort((a, b) => b.rating - a.rating).map(personCard)))}
      {section(t("topCourses", lang), grid([...approved].sort((a, b) => b.rating - a.rating).slice(0, 3).map(courseCard)))}
      {section(t("newest", lang), grid([...approved].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map(courseCard)))}
      {section(t("popular", lang), grid([...approved].sort((a, b) => b.students - a.students).slice(0, 3).map(courseCard)))}
      {section(t("consultants", lang), grid(consultants.map(personCard)))}
      {section(t("newestBlogs", lang), grid(db.blogs.filter((b) => !b.hidden).slice(0, 3).map((b) => (
        <article key={b.id} className={card}><h3 className="font-bold">{pick(b.title, lang)}</h3>
          <p className="mt-1 line-clamp-3 text-sm text-slate-600">{pick(b.body, lang)}</p>
          <p className="mt-2 text-xs text-slate-500">{nameOf(b.authorId)} · {indName(b.industryId)} · {fldName(b.fieldId)}</p>
          <button className={`${btn2} mt-3`} onClick={() => setView("blogs")}>{t("details", lang)}</button></article>))))}
    </main>)}

    {view === "catalog" && <main>{section(t("catalog", lang), <>{filterBar()}{catalog.length ? grid(catalog.map(courseCard)) : <p>No courses match these filters.</p>}</>)}</main>}
    {view === "live" && <main>{section(t("live", lang), <>
      {db.banners.filter((b) => b.active).map((b) => <p key={b.id} className="mb-3 rounded-xl bg-amber-100 px-4 py-2 font-semibold text-amber-900">{pick(b.title, lang)}</p>)}
      {filterBar("live")}{grid(catalog.filter((c) => c.kind === "live").map(courseCard))}
      <h3 className="mb-2 mt-8 text-xl font-bold">Instructor availability — {availabilityView}</h3>
      <div className="mb-3 flex gap-2">{(["calendar", "list"] as const).map((v) => <button key={v} className={availabilityView === v ? btn : btn2} onClick={() => setAvailabilityView(v)}>{v}</button>)}</div>
      {availabilityView === "list"
        ? <ul className={card}>{db.availability.map((a) => <li key={a.id} className="border-b py-2 text-sm last:border-0"><b>{nameOf(a.userId)}</b> — {a.day} {a.from}–{a.to} {a.note ?? ""}</li>)}</ul>
        : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"].map((day) => (
          <div key={day} className={card}><h4 className="font-bold text-[#0b2440]">{day}</h4>
            {db.availability.filter((a) => a.day === day).map((a) => <p key={a.id} className="mt-2 rounded-lg bg-teal-50 p-2 text-sm"><b>{a.from}–{a.to}</b><br />{nameOf(a.userId)}{a.note ? ` · ${a.note}` : ""}</p>)}
            {!db.availability.some((a) => a.day === day) && <p className="mt-2 text-sm text-slate-400">—</p>}</div>))}</div>}
    </>)}</main>}
    {view === "tracks" && <main>{section(t("tracks", lang), <>
      {db.banners.filter((b) => b.active).map((b) => <p key={b.id} className="mb-3 rounded-xl bg-amber-100 px-4 py-2 font-semibold text-amber-900">{pick(b.title, lang)}</p>)}
      {filterBar()}{grid(db.tracks.filter((tr) => (!filters.industryId || tr.industryId === filters.industryId) && (!filters.fieldId || tr.fieldId === filters.fieldId) && (!filters.q || pick(tr.title, lang).toLowerCase().includes(filters.q.toLowerCase()))).map(trackCard))}
    </>)}</main>}
    {view === "instructors" && <main>{section(t("instructors", lang), <>
      {filterBar()}{grid(instructors.map(personCard))}
      <h3 className="mb-3 mt-8 text-xl font-bold">{t("consultants", lang)}</h3>{grid(consultants.map(personCard))}
    </>)}</main>}

    {view === "blogs" && <main>{section(t("blogs", lang), <>
      <p className="mb-3 rounded-xl bg-teal-50 px-4 py-2 text-sm">{t("loginToReact", lang)}</p>
      <div className={`${card} mb-4 grid gap-2 sm:grid-cols-3`}>
        <select className={input} value={blogFilter.industryId} onChange={(e) => setBlogFilter({ ...blogFilter, industryId: e.target.value })}><option value="">{t("industry", lang)}: {t("all", lang)}</option>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
        <select className={input} value={blogFilter.fieldId} onChange={(e) => setBlogFilter({ ...blogFilter, fieldId: e.target.value })}><option value="">{t("field", lang)}: {t("all", lang)}</option>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
        <select className={input} value={blogFilter.sort} onChange={(e) => setBlogFilter({ ...blogFilter, sort: e.target.value })}><option value="newest">Newest</option><option value="oldest">Oldest</option></select>
      </div>
      <form className={`${card} mb-4 grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/blogs", { action: "create", titleEn: String(f.get("title")), text: String(f.get("body")), industryId: String(f.get("industryId")), fieldId: String(f.get("fieldId")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
        <h3 className="font-bold">{t("writeBlog", lang)}</h3>
        <input name="title" required className={input} placeholder="Title" /><textarea name="body" required className={input} placeholder="Body" />
        <div className="grid gap-2 sm:grid-cols-2">
          <select name="industryId" className={input}>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
          <select name="fieldId" className={input}>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
        </div><button className={btn}>Publish</button>
      </form>
      <div className="space-y-4">{db.blogs.filter((b) => (actor.role === "operation" || actor.role === "admin" || !b.hidden) && (!blogFilter.industryId || b.industryId === blogFilter.industryId) && (!blogFilter.fieldId || b.fieldId === blogFilter.fieldId))
        .sort((a, b) => blogFilter.sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)).map((b) => (
        <article key={b.id} className={card}>
          <h3 className="text-lg font-bold">{pick(b.title, lang)} {b.hidden && <span className="text-sm text-rose-600">(hidden by operation)</span>}</h3>
          <p className="text-xs text-slate-500">{nameOf(b.authorId)} · {indName(b.industryId)} · {fldName(b.fieldId)} · {b.createdAt.slice(0, 10)}</p>
          <p className="mt-2 text-sm">{pick(b.body, lang)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={btn2} onClick={() => api("/api/blogs", { action: "react", id: b.id }).catch(() => {})}><Icon name="heart" size={15} /> {Object.keys(b.reactions).length}</button>
            {(actor.id === b.authorId || actor.role === "operation" || actor.role === "admin") && <>
              <button className={btn2} onClick={() => { const text = prompt("Edit body", pick(b.body, lang)); if (text) api("/api/blogs", { action: "edit", id: b.id, text }).catch(() => {}); }}>Edit</button>
              <button className={btn2} onClick={() => api("/api/blogs", { action: "delete", id: b.id }).catch(() => {})}>Delete</button></>}
            {(actor.role === "operation" || actor.role === "admin") && <button className={btn2} onClick={() => api("/api/blogs", { action: "hide", id: b.id }).catch(() => {})}>{b.hidden ? "Unhide" : "Hide (moderation)"}</button>}
          </div>
          <ul className="mt-3 space-y-1 text-sm">{b.comments.map((c) => <li key={c.id} className="rounded-lg bg-slate-50 p-2"><b>{nameOf(c.authorId)}:</b> {c.text}</li>)}</ul>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/blogs", { action: "comment", id: b.id, text: String(f.get("text")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <input name="text" required className={input} placeholder="Comment…" /><button className={btn}>Post</button></form>
        </article>))}</div>
    </>)}</main>}

    {view === "community" && <main>{section(t("community", lang), <>
      <form className={`${card} mb-4 grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/community", { action: "ask", title: String(f.get("title")), text: String(f.get("body")), industryId: String(f.get("industryId")), fieldId: String(f.get("fieldId")), tags: String(f.get("tags") ?? "").split(",").map((x) => x.trim()).filter(Boolean) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
        <h3 className="font-bold">{t("askQuestion", lang)}</h3>
        <input name="title" required className={input} placeholder="Question title" /><textarea name="body" required className={input} placeholder="Details / case study" />
        <div className="grid gap-2 sm:grid-cols-3">
          <select name="industryId" className={input}>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
          <select name="fieldId" className={input}>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
          <input name="tags" className={input} placeholder="tags, comma, separated" />
        </div><button className={btn}>Ask</button>
      </form>
      <div className="space-y-4">{db.questions.map((q) => (
        <article key={q.id} className={card}>
          <div className="flex gap-3"><div className="text-center">
            <button className={btn2} aria-label="upvote" onClick={() => api("/api/community", { action: "vote", id: q.id }).catch(() => {})}>▲</button>
            <div className="font-extrabold">{Object.values(q.votes).reduce((s, v) => s + v, 0)}</div></div>
            <div className="flex-1"><h3 className="font-bold">{q.title}</h3><p className="text-sm">{q.body}</p>
              <p className="mt-1 text-xs text-slate-500">{nameOf(q.authorId)} · {indName(q.industryId)} · {fldName(q.fieldId)} · {q.tags.map((x) => `#${x}`).join(" ")}</p>
              {(actor.id === q.authorId || actor.role === "admin" || actor.role === "operation") && <div className="mt-2 flex gap-2">
                <button className={btn2} onClick={() => { const text = prompt("Edit question", q.body); if (text) api("/api/community", { action: "edit", id: q.id, text }).catch(() => {}); }}>Edit own</button>
                <button className={btn2} onClick={() => api("/api/community", { action: "delete", id: q.id }).catch(() => {})}>Delete own</button></div>}
            </div></div>
          <ul className="ms-12 mt-3 space-y-2">{q.answers.map((a) => <li key={a.id} className="rounded-lg bg-teal-50 p-3 text-sm">
            <b>{nameOf(a.authorId)}:</b> {a.text}
            <button className="ms-3 font-bold text-teal-700" onClick={() => api("/api/community", { action: "vote-answer", id: q.id, answerId: a.id }).catch(() => {})}>▲ {Object.values(a.votes).reduce((s, v) => s + v, 0)}</button></li>)}</ul>
          <form className="ms-12 mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/community", { action: "answer", id: q.id, text: String(f.get("text")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <input name="text" required className={input} placeholder="Your answer…" /><button className={btn}>Answer</button></form>
        </article>))}</div>
    </>)}</main>}

    {view === "cart" && <main>{section(t("cart", lang), <div className={card}>
      {myCart.length === 0 ? <p>Cart is empty.</p> : <>
        <ul className="space-y-2">{myCart.map((i) => { const c = db.courses.find((x) => x.id === i.itemId); const tr = db.tracks.find((x) => x.id === i.itemId);
          return <li key={i.id} className="flex justify-between border-b py-2 text-sm"><span>{tr ? pick(tr.title, lang) : c ? pick(c.title, lang) : i.itemId} <span className="text-slate-500">({i.itemKind}{i.topicIds?.length ? `: ${i.topicIds.length} topics` : ""})</span></span>
          <b>{money(i.itemKind === "track" ? effectivePriceCents(tr!) : i.itemKind === "topic" ? topicPriceCents(c!, i.topicIds ?? []) : effectivePriceCents(c!))}</b></li>; })}</ul>
        <p className="mt-4 text-xl font-extrabold">Total: {money(cartTotal)}</p>
        <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{t("demoCheckout", lang)}</p>
        <button className={`${btn} mt-4`} onClick={() => api("/api/checkout", { action: "checkout" }).then(() => setView("dashboard")).catch(() => {})}>{t("checkout", lang)}</button>
      </>}
    </div>)}</main>}

    {view === "legal" && <main>{section(t(legal as "about", lang), <div className={`${card} max-w-3xl space-y-3 text-sm leading-relaxed`}>
      {legal === "about" && <p>iLearna is an industrial learning association: recorded courses by expert instructors, live courses designed by our operation team with clear sub-topics and hours, and Basic→Advanced→Expert tracks for Oil &amp; Gas, Cement, Petrochemicals, Power and Water.</p>}
      {legal === "contact" && <p>Contact: operation@ilearna.example · Support chat is available in your dashboard (monitored by the operation team). Live-session meeting links are managed by the operation team.</p>}
      {legal === "privacy" && <p>Demo privacy note: this portfolio demo stores seeded data in memory only and sets no tracking cookies (language preference in localStorage). Production would publish a GDPR privacy policy, data-processing register and consent-based marketing email.</p>}
      {legal === "terms" && <p>Recorded courses include lifetime access. Live courses and tracks include access for three months after completion; a further three months can be purchased. Community and blog content must meet our technical and conduct policy; operation may hide content that does not.</p>}
      {legal === "refund" && <p>Refund &amp; cancellation (demo policy text): recorded courses refundable within 14 days if less than 20% consumed; live sessions reschedulable up to 48 hours before start; track refunds pro-rated by completed levels. Production payments via Stripe with statutory consumer rights.</p>}
    </div>)}</main>}

    {view === "dashboard" && <main>{section(`${t("dashboard", lang)} — ${actor.name} (${actor.role})`, <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}><h3 className="mb-2 flex items-center gap-2 font-bold"><Icon name="bell" /> {t("notifications", lang)}</h3>
          {db.notifications.filter((n) => n.userId === actor.id).map((n) => <p key={n.id} className="border-b py-2 text-sm last:border-0">{pick(n.text, lang)}</p>) || null}
          {db.notifications.filter((n) => n.userId === actor.id).length === 0 && <p className="text-sm text-slate-500">—</p>}</div>
        <div className={card}><h3 className="mb-2 font-bold">My enrolments &amp; access</h3>
          {db.enrollments.filter((e) => e.userId === actor.id).map((e) => { const c = db.courses.find((x) => x.id === e.itemId); const tr = db.tracks.find((x) => x.id === e.itemId);
            const active = isAccessActive(e.accessUntil);
            return <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm last:border-0">
              <span><b>{tr ? pick(tr.title, lang) : c ? pick(c.title, lang) : e.itemId}</b> ({e.itemKind})<br />
              <span className={active ? "text-teal-700" : "font-bold text-rose-600"}>{e.accessUntil === null ? t("lifetime", lang) : `${active ? "Active" : "Expired"} until ${e.accessUntil.slice(0, 10)}`}</span></span>
              {e.accessUntil !== null && <button className={btn2} onClick={() => api("/api/checkout", { action: "extend", enrollmentId: e.id }).catch(() => {})}>Extend 3 months ({money(EXTENSION_PRICE_CENTS)} demo)</button>}
            </div>; })}
          {db.enrollments.filter((e) => e.userId === actor.id).length === 0 && <p className="text-sm text-slate-500">No enrolments yet — book from the catalog.</p>}
          <h4 className="mb-1 mt-4 font-bold">{t("favorites", lang)}</h4>
          <p className="text-sm">{db.favorites.filter((f) => f.userId === actor.id).map((f) => { const c = db.courses.find((x) => x.id === f.targetId); const u = db.users.find((x) => x.id === f.targetId); return c ? pick(c.title, lang) : u?.name ?? f.targetId; }).join(" · ") || "—"}</p>
        </div>
      </div>

      {(actor.role === "operation" || actor.role === "admin") && <>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className={card}><h3 className="mb-3 flex gap-2 font-bold"><Icon name="chart" /> Students by industry</h3><BarChart data={stats.byIndustry} /></div>
          <div className={card}><h3 className="mb-3 font-bold">Sales trend (demo)</h3><LineChart data={stats.salesTrend} />
            <p className="text-sm">Enrolments: <b>{stats.enrollments.toLocaleString()}</b> · Revenue (demo): <b>{money(stats.revenueCents)}</b> · Pending approvals: <b>{stats.pendingApprovals}</b></p></div>
          <div className={card}><h3 className="mb-3 font-bold">Catalog mix</h3><Donut parts={[{ label: "Recorded", value: stats.recorded, color: "#0d9488" }, { label: "Live", value: stats.live, color: "#f59e0b" }, { label: "Tracks", value: stats.tracks, color: "#0b2440" }]} /></div>
        </div>
        <div className={card}><h3 className="mb-2 font-bold">Approve / reject / request revision — instructor services</h3>
          {db.courses.filter((c) => c.status !== "approved").map((c) => <div key={c.id} className="flex flex-wrap items-center gap-2 border-b py-2 text-sm last:border-0">
            <span className="flex-1"><b>{pick(c.title, lang)}</b> — {nameOf(c.instructorId)} · {c.status}{c.reviewNote ? ` · “${c.reviewNote}”` : ""}</span>
            {(["approved", "rejected", "revise"] as const).map((s) => <button key={s} className={btn2} onClick={() => api("/api/operation", { action: "course-approve", id: c.id, status: s, note: s === "revise" ? "Please add learning outcomes per module." : undefined }).catch(() => {})}>{s}</button>)}
          </div>)}
          {db.instructorRequests.map((r) => <div key={r.id} className="flex flex-wrap items-center gap-2 border-b py-2 text-sm last:border-0">
            <span className="flex-1">Instructor request: <b>{nameOf(r.userId)}</b> — {r.motivation} ({r.status})</span>
            <button className={btn2} onClick={() => api("/api/operation", { action: "instructor-decide", id: r.id, status: "approved" }).catch(() => {})}>Approve instructor</button>
            <button className={btn2} onClick={() => api("/api/operation", { action: "instructor-decide", id: r.id, status: "rejected" }).catch(() => {})}>Reject</button></div>)}
          <h4 className="mb-1 mt-4 font-bold">Instructor status</h4>
          <ul className="text-sm">{instructors.map((u) => { const s = instructorStats(db, u.id); return <li key={u.id} className="border-b py-1 last:border-0">{u.name}: {s.recorded} recorded, providing {s.liveProviding} live, {s.students.toLocaleString()} students, {s.sales} sales</li>; })}</ul>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const en = String(f.get("name")); api("/api/operation", { action: "taxonomy-upsert", kind: String(f.get("kind")), name: { en, ar: en, de: en } }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <h3 className="font-bold">Industries &amp; fields (CRUD)</h3>
            <p className="text-xs text-slate-500">{db.industries.map((i) => pick(i.name, lang)).join(" · ")}</p>
            <p className="text-xs text-slate-500">{db.fields.map((i) => pick(i.name, lang)).join(" · ")}</p>
            <select name="kind" className={input}><option value="industry">Industry</option><option value="field">Field</option></select>
            <input name="name" required className={input} placeholder="New name (EN; AR/DE editable in production CMS)" /><button className={btn}>Create</button>
          </form>
          <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
            const topics = String(f.get("topics") ?? "").split("\n").filter(Boolean).map((line, i) => { const [title, hours] = line.split("|"); return { id: `t-${Date.now()}-${i}`, title: { en: title.trim(), ar: title.trim(), de: title.trim() }, hours: Number(hours ?? 1) }; });
            api("/api/operation", { action: "course-upsert", kind: "live", titleEn: String(f.get("title")), priceCents: Math.round(Number(f.get("price")) * 100), industryId: String(f.get("industryId")), fieldId: String(f.get("fieldId")), level: String(f.get("level")), topics, hours: topics.reduce((s, x) => s + x.hours, 0), meetingLink: String(f.get("meeting") ?? "") }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <h3 className="font-bold">Design a live course (sub-topics + hours)</h3>
            <input name="title" required className={input} placeholder="Live course title" />
            <textarea name="topics" required className={input} placeholder={"Topic title | hours\nDevelop HAZOP Nodes | 3"} />
            <div className="grid gap-2 sm:grid-cols-2">
              <input name="price" type="number" min="0" required className={input} placeholder="Price €" />
              <select name="level" className={input}><option value="basic">Basic</option><option value="advanced">Advanced</option><option value="expert">Expert</option></select>
              <select name="industryId" className={input}>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
              <select name="fieldId" className={input}>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
            </div>
            <input name="meeting" className={input} placeholder="Zoom / Google Meet link (managed by operation)" /><button className={btn}>Create live course</button>
          </form>
          <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
            const levels = (["basic", "advanced", "expert"] as const).map((level) => ({ level, courseIds: f.getAll(`lvl-${level}`).map(String) })).filter((l) => l.courseIds.length);
            api("/api/operation", { action: "track-upsert", titleEn: String(f.get("title")), priceCents: Math.round(Number(f.get("price")) * 100), industryId: String(f.get("industryId")), fieldId: String(f.get("fieldId")), levels, instructorIds: instructors.map((u) => u.id) }).catch(() => {}); }}>
            <h3 className="font-bold">Create track (2–3 levels)</h3>
            <input name="title" required className={input} placeholder="Track title" />
            <div className="grid gap-2 sm:grid-cols-3"><input name="price" type="number" min="0" required className={input} placeholder="Price €" />
              <select name="industryId" className={input}>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
              <select name="fieldId" className={input}>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select></div>
            {(["basic", "advanced", "expert"] as const).map((level) => <label key={level} className="text-sm"><b>{t(level, lang)}</b>
              <select name={`lvl-${level}`} multiple className={input}>{approved.map((c) => <option key={c.id} value={c.id}>{pick(c.title, lang)}</option>)}</select></label>)}
            <button className={btn}>Create track</button>
          </form>
          <div className="space-y-4">
            <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/operation", { action: "banner-upsert", titleEn: String(f.get("title")), targetId: String(f.get("targetId")), active: true }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
              <h3 className="font-bold">Featured banners (home / advertising)</h3>
              {db.banners.map((b) => <p key={b.id} className="text-sm">{b.active ? "●" : "○"} {pick(b.title, lang)} → {b.targetId}</p>)}
              <input name="title" required className={input} placeholder="Banner text" />
              <select name="targetId" className={input}>{[...db.tracks.map((x) => x.id), ...approved.map((c) => c.id)].map((id) => <option key={id} value={id}>{id}</option>)}</select>
              <button className={btn}>Add banner</button></form>
            <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
              const freeDays = Number(f.get("freeDays") ?? 0);
              api("/api/operation", { action: "course-upsert", id: String(f.get("courseId")), titleEn: pick(db.courses.find((c) => c.id === String(f.get("courseId")))!.title, "en"), priceCents: Math.round(Number(f.get("price")) * 100), freeUntil: freeDays > 0 ? new Date(Date.now() + freeDays * 86400000).toISOString() : null }).catch(() => {}); }}>
              <h3 className="font-bold">Pricing: free / paid, time-limited free</h3>
              <select name="courseId" className={input}>{db.courses.map((c) => <option key={c.id} value={c.id}>{pick(c.title, lang)} ({money(c.priceCents)})</option>)}</select>
              <div className="grid gap-2 sm:grid-cols-2"><input name="price" type="number" min="0" required className={input} placeholder="Price €" />
              <input name="freeDays" type="number" min="0" className={input} placeholder="Free for N days (0 = paid)" /></div>
              <button className={btn}>Save pricing</button></form>
            <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/operation", { action: "meeting-link", courseId: String(f.get("courseId")), link: String(f.get("link")) }).catch(() => {}); }}>
              <h3 className="font-bold">Meeting-link management (Zoom / Meet)</h3>
              <select name="courseId" className={input}>{db.courses.filter((c) => c.kind === "live").map((c) => <option key={c.id} value={c.id}>{pick(c.title, lang)}</option>)}</select>
              <input name="link" required className={input} placeholder="https://zoom.us/j/… or meet.google.com/…" /><button className={btn}>Save link</button></form>
            <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/operation", { action: "campaign-queue", subject: String(f.get("subject")), segment: String(f.get("segment")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
              <h3 className="font-bold">Marketing email campaign (queued mock — no fake sending)</h3>
              <input name="subject" required className={input} placeholder="Subject: new course / discount / track / instructor" />
              <select name="segment" className={input}><option value="all-students">All students</option><option value="instructors">Instructors</option>
                {db.fields.map((f) => <option key={f.id} value={`${f.id}-interested`}>Interested in {pick(f.name, lang)}</option>)}</select>
              <button className={btn}>Queue campaign</button>
              {db.campaigns.map((c) => <p key={c.id} className="text-sm">[{c.status}] {c.subject} → {c.segment} (~{c.audience} recipients)</p>)}
            </form>
          </div>
        </div>
      </>}

      {actor.role === "instructor" && (() => { const s = instructorStats(db, actor.id); return <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[[s.recorded, "Recorded courses"], [s.liveProviding, "Live courses I provide"], [s.students.toLocaleString(), t("students", lang)], [money(s.revenueCents), `Sales revenue (${s.sales} sales, ${s.paidCourses} paid)`]].map(([v, l]) => (
            <div key={String(l)} className={card}><div className="text-2xl font-extrabold text-[#0b2440]">{v}</div><div className="text-sm text-slate-600">{l}</div></div>))}
        </div>
        <p className="flex items-center gap-2 text-sm"><Icon name="play" /> Intro video: {actor.introVideo ?? "placeholder — upload in production (Mux/Cloudflare Stream)"}</p>
        <div className="grid gap-4 lg:grid-cols-2">
          <form className={`${card} grid gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget);
            const discount = Number(f.get("discount") ?? 0);
            api("/api/operation", { action: "course-upsert", kind: "recorded", titleEn: String(f.get("title")), priceCents: Math.round(Number(f.get("price")) * 100), discountPercent: discount || undefined, discountUntil: discount ? new Date(Date.now() + Number(f.get("discountDays") ?? 7) * 86400000).toISOString() : undefined, industryId: String(f.get("industryId")), fieldId: String(f.get("fieldId")), level: String(f.get("level")), hours: Number(f.get("hours") ?? 1) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <h3 className="font-bold">Create recorded course (goes to operation approval)</h3>
            <input name="title" required className={input} placeholder="e.g. HAZOP 3 — …" />
            <div className="grid gap-2 sm:grid-cols-3"><input name="price" type="number" min="0" required className={input} placeholder="Price €" />
              <input name="discount" type="number" min="0" max="90" className={input} placeholder="Discount %" />
              <input name="discountDays" type="number" min="1" className={input} placeholder="Discount days" />
              <input name="hours" type="number" min="1" className={input} placeholder="Hours" />
              <select name="level" className={input}><option value="basic">Basic</option><option value="advanced">Advanced</option><option value="expert">Expert</option></select>
              <select name="industryId" className={input}>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
              <select name="fieldId" className={input}>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select></div>
            <button className={btn}>Submit for approval</button>
          </form>
          <div className={card}><h3 className="mb-2 font-bold">My recorded courses</h3>
            {db.courses.filter((c) => c.instructorId === actor.id).map((c) => <div key={c.id} className="flex flex-wrap items-center gap-2 border-b py-2 text-sm last:border-0">
              <span className="flex-1"><b>{pick(c.title, lang)}</b> · {c.status} · {money(effectivePriceCents(c))} · {c.sales} sales</span>
              <button className={btn2} onClick={() => { const p = prompt("New price €", String(c.priceCents / 100)); if (p) api("/api/operation", { action: "course-upsert", id: c.id, titleEn: pick(c.title, "en"), priceCents: Math.round(Number(p) * 100) }).catch(() => {}); }}>Edit price</button>
              <button className={btn2} onClick={() => api("/api/operation", { action: "course-delete", id: c.id }).catch(() => {})}>Delete</button></div>)}
            <h3 className="mb-2 mt-5 font-bold">Live courses I can provide (designed by operation)</h3>
            {db.courses.filter((c) => c.kind === "live").map((c) => <label key={c.id} className="flex items-center gap-2 border-b py-2 text-sm last:border-0">
              <input type="checkbox" checked={c.providerIds.includes(actor.id)} onChange={(e) => api("/api/instructor", { action: "select-live", courseId: c.id, provide: e.target.checked }).catch(() => {})} />
              {pick(c.title, lang)} ({c.topics.map((x) => `${pick(x.title, lang)} ${x.hours}h`).join(", ")})</label>)}
          </div>
        </div>
      </>; })()}

      {(actor.role === "instructor" || actor.role === "consultant") && (
        <form className={`${card} grid max-w-xl gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/instructor", { action: "availability", day: String(f.get("day")), from: String(f.get("from")), to: String(f.get("to")) }).catch(() => {}); }}>
          <h3 className="flex items-center gap-2 font-bold"><Icon name="calendar" /> My availability (calendar + list views on Live page)</h3>
          <p className="text-sm">{db.availability.filter((a) => a.userId === actor.id).map((a) => `${a.day} ${a.from}–${a.to}`).join(" · ") || "—"}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <select name="day" className={input}>{["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => <option key={d}>{d}</option>)}</select>
            <input name="from" type="time" required className={input} /><input name="to" type="time" required className={input} /></div>
          <button className={btn}>Add availability</button>
        </form>)}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}><h3 className="mb-2 font-bold">{t("consultants", lang)} — services &amp; ticket workflow</h3>
          {db.services.filter((s) => s.status === "approved").map((s) => <form key={s.id} className="grid gap-2 border-b py-3 last:border-0"
            onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/consultant", { action: "ticket-create", serviceId: s.id, subject: String(f.get("subject")), hours: Number(f.get("hours") ?? 1) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <p className="text-sm"><b>{pick(s.title, lang)}</b> — {nameOf(s.consultantId)} · {money(s.hourlyRateCents)}/h<br />{pick(s.description, lang)}</p>
            <div className="flex gap-2"><input name="subject" required className={input} placeholder="Consultation request…" />
              <input name="hours" type="number" min="1" defaultValue={1} className="w-20 rounded-lg border border-slate-300 px-2" />
              <button className={btn}>Request</button></div></form>)}
          {actor.role === "consultant" && <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/consultant", { action: "service-create", titleEn: String(f.get("title")), hourlyRateCents: Math.round(Number(f.get("rate")) * 100) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            <h4 className="font-bold">Add my consultation service (hourly rate)</h4>
            <input name="title" required className={input} placeholder="Service title" />
            <input name="rate" type="number" min="0" required className={input} placeholder="Hourly rate €" /><button className={btn}>Submit service</button></form>}
        </div>
        <div className={card}><h3 className="mb-2 font-bold">Consultation tickets</h3>
          {db.tickets.filter((tk) => tk.requesterId === actor.id || tk.consultantId === actor.id || actor.role === "operation" || actor.role === "admin").map((tk) => (
            <div key={tk.id} className="border-b py-3 text-sm last:border-0">
              <p><b>{tk.subject}</b> — {nameOf(tk.requesterId)} → {nameOf(tk.consultantId)} · {tk.hours}h · <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">{tk.status}</span>
              {tk.scheduledAt && <> · {tk.scheduledAt.slice(0, 10)}</>}</p>
              <ul className="mt-2 space-y-1">{tk.messages.map((m) => <li key={m.id} className="rounded-lg bg-slate-50 p-2"><b>{nameOf(m.authorId)}:</b> {m.text}</li>)}</ul>
              <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/consultant", { action: "ticket-message", id: tk.id, text: String(f.get("text")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
                <input name="text" required className={input} placeholder="Ticket message…" /><button className={btn2}>Send</button></form>
              {actor.id === tk.consultantId && <div className="mt-2 flex flex-wrap gap-2">
                {tk.status === "requested" && <button className={btn} onClick={() => api("/api/consultant", { action: "ticket-transition", id: tk.id, to: "scheduled", scheduledAt: new Date(Date.now() + 3 * 86400000).toISOString() }).catch(() => {})}>Schedule (+3 days)</button>}
                {tk.status === "scheduled" && <button className={btn} onClick={() => api("/api/consultant", { action: "ticket-transition", id: tk.id, to: "in_progress" }).catch(() => {})}>Start (in progress)</button>}
                {tk.status === "in_progress" && <button className={btn} onClick={() => api("/api/consultant", { action: "ticket-transition", id: tk.id, to: "done" }).catch(() => {})}>Mark done</button>}
              </div>}
            </div>))}
          {db.tickets.filter((tk) => tk.requesterId === actor.id || tk.consultantId === actor.id).length === 0 && actor.role === "student" && <p className="text-sm text-slate-500">No tickets yet.</p>}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}><h3 className="mb-2 flex items-center gap-2 font-bold"><Icon name="chat" /> {t("support", lang)} (monitored by operation)</h3>
          <ul className="max-h-64 space-y-2 overflow-auto text-sm">
            {db.support.filter((m) => actor.role === "operation" || actor.role === "admin" || m.threadId === `support-${actor.id}`).map((m) => (
              <li key={m.id} className={`rounded-xl p-2 ${m.authorId === actor.id ? "bg-teal-50" : "bg-slate-50"}`}><b>{nameOf(m.authorId)}:</b> {m.text}</li>))}
          </ul>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/support", { text: String(f.get("text")), threadUserId: String(f.get("thread") || "") || undefined }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
            {(actor.role === "operation" || actor.role === "admin") && <select name="thread" className="rounded-lg border border-slate-300 px-2"><option value="">Reply as operation to…</option>{db.users.filter((u) => u.role === "student" || u.role === "instructor").map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>}
            <input name="text" required className={input} placeholder="Message operation / support…" /><button className={btn}>Send</button></form>
          <p className="mt-2 text-xs text-slate-500">Student↔instructor chat after enrolment is monitored by operation (policy compliance); Q&amp;A lives in Community.</p>
        </div>
        {actor.role !== "instructor" && <form className={`${card} grid content-start gap-2`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/checkout", { action: "become-instructor", motivation: String(f.get("motivation")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
          <h3 className="flex items-center gap-2 font-bold"><Icon name="award" /> {t("becomeInstructor", lang)}</h3>
          <p className="text-sm text-slate-600">Register as a normal user first; instructor permissions activate after operation approval. Your dashboard then changes to the instructor view.</p>
          <textarea name="motivation" required className={input} placeholder="Experience, industry, fields you can teach…" />
          <button className={btn}>Send request</button>
          {db.instructorRequests.filter((r) => r.userId === actor.id).map((r) => <p key={r.id} className="text-sm">Request status: <b>{r.status}</b></p>)}
        </form>}
      </div>
    </div>)}</main>}

    {(detailCourse || detailTrack || detailUser) && (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
        <div className="max-h-[92vh] w-full max-w-3xl overflow-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl">
          <button className="float-end text-2xl font-bold" aria-label="Close" onClick={() => setDetail(null)}>×</button>
          {detailCourse && <>
            <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-800">{detailCourse.kind} · {t(detailCourse.level, lang)} · {detailCourse.hours} {t("hours", lang)}</span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#0b2440]">{pick(detailCourse.title, lang)}</h2>
            <p className="mt-2 text-slate-700">{pick(detailCourse.description, lang)}</p>
            <p className="mt-2 text-sm text-slate-500">{indName(detailCourse.industryId)} · {fldName(detailCourse.fieldId)} · {detailCourse.rating} ★ · {detailCourse.students.toLocaleString()} {t("students", lang)}</p>
            <p className="mt-1 text-sm">Instructor(s): {[detailCourse.instructorId, ...detailCourse.providerIds].filter(Boolean).map((id) => nameOf(id)).join(", ") || "Assigned by operation"}</p>
            {detailCourse.kind === "live" && <>
              <h3 className="mb-2 mt-5 font-bold">Sub-topics (designed by operation)</h3>
              <ul className="space-y-2">{detailCourse.topics.map((tp) => <li key={tp.id} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm">
                <input type="checkbox" checked={selectedTopics.includes(tp.id)} onChange={(e) => setSelectedTopics(e.target.checked ? [...selectedTopics, tp.id] : selectedTopics.filter((x) => x !== tp.id))} />
                <span className="flex-1">{pick(tp.title, lang)}</span><b>{tp.hours}h · {money(topicPriceCents(detailCourse, [tp.id]))}</b></li>)}</ul>
              {selectedTopics.length > 0 && <p className="mt-2 font-bold">Selected topics total: {money(topicPriceCents(detailCourse, selectedTopics))}</p>}
              <button className={`${btn} mt-3`} disabled={!selectedTopics.length} onClick={() => api("/api/checkout", { action: "add", itemId: detailCourse.id, itemKind: "topic", topicIds: selectedTopics }).catch(() => {})}>{t("bookTopics", lang)}</button>
              {detailCourse.meetingLink && <p className="mt-3 text-sm">Meeting (managed by operation): <span className="text-teal-700">{detailCourse.meetingLink}</span></p>}
            </>}
            <p className="mt-4 text-2xl font-extrabold">{effectivePriceCents(detailCourse) === 0 ? t("free", lang) : money(effectivePriceCents(detailCourse))}</p>
            <p className="text-sm text-slate-500">{detailCourse.kind === "recorded" ? t("lifetime", lang) : t("threeMonths", lang)}</p>
            <button className={`${btn} mt-3`} onClick={() => api("/api/checkout", { action: "add", itemId: detailCourse.id, itemKind: detailCourse.kind }).catch(() => {})}>{t("addCart", lang)}</button>
            <h3 className="mb-2 mt-6 font-bold">{t("reviews", lang)}</h3>
            {db.reviews.filter((r) => r.targetId === detailCourse.id).map((r) => <p key={r.id} className="border-b py-2 text-sm"><b>{nameOf(r.userId)}</b> · {r.rating}★ — {r.text}</p>)}
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/checkout", { action: "review", targetId: detailCourse.id, rating: Number(f.get("rating")), text: String(f.get("text")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
              <select name="rating" className="rounded-lg border border-slate-300 px-2">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
              <input name="text" required className={input} placeholder="Write a review…" /><button className={btn2}>Review</button></form>
          </>}
          {detailTrack && <>
            <h2 className="text-2xl font-extrabold text-[#0b2440]">{pick(detailTrack.title, lang)}</h2>
            <p className="mt-2 text-slate-700">{pick(detailTrack.description, lang)}</p>
            <p className="mt-2 text-sm">Instructors for this track: {detailTrack.instructorIds.map(nameOf).join(", ")}</p>
            {detailTrack.levels.map((l) => <div key={l.level} className="mt-4"><h3 className="font-bold text-teal-700">{t(l.level, lang)}</h3>
              <ul className="mt-1 space-y-1">{l.courseIds.map((id) => { const c = db.courses.find((x) => x.id === id); return c ? <li key={id} className="flex justify-between rounded-lg bg-slate-50 p-2 text-sm"><span>{pick(c.title, lang)} ({c.kind})</span><b>{money(effectivePriceCents(c))}</b></li> : null; })}</ul></div>)}
            <p className="mt-4 text-2xl font-extrabold">{money(effectivePriceCents(detailTrack))} <span className="text-sm font-normal text-slate-500">(track price vs. single courses above)</span></p>
            <button className={`${btn} mt-3`} onClick={() => api("/api/checkout", { action: "add", itemId: detailTrack.id, itemKind: "track" }).catch(() => {})}>{t("addCart", lang)}</button>
          </>}
          {detailUser && <>
            <h2 className="text-2xl font-extrabold text-[#0b2440]">{detailUser.name}</h2>
            <p className="font-semibold text-teal-700">{pick(detailUser.title, lang)}</p>
            <p className="mt-2 text-slate-700">{pick(detailUser.bio, lang)}</p>
            {detailUser.introVideo && <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#0b2440] p-4 font-semibold text-white"><Icon name="play" /> Intro / tips video: {detailUser.introVideo}</p>}
            <h3 className="mb-2 mt-5 font-bold">Courses &amp; availability</h3>
            <ul className="text-sm">{db.courses.filter((c) => c.instructorId === detailUser.id || c.providerIds.includes(detailUser.id)).map((c) => <li key={c.id} className="border-b py-1">{pick(c.title, lang)} ({c.kind})</li>)}</ul>
            <p className="mt-2 text-sm">{db.availability.filter((a) => a.userId === detailUser.id).map((a) => `${a.day} ${a.from}–${a.to}`).join(" · ") || "Availability on request"}</p>
            {db.services.filter((s) => s.consultantId === detailUser.id).map((s) => <p key={s.id} className="mt-2 text-sm"><b>{pick(s.title, lang)}</b> — {money(s.hourlyRateCents)}/h</p>)}
            <h3 className="mb-2 mt-5 font-bold">{t("reviews", lang)}</h3>
            {db.reviews.filter((r) => r.targetId === detailUser.id).map((r) => <p key={r.id} className="text-sm"><b>{nameOf(r.userId)}</b> · {r.rating}★ — {r.text}</p>)}
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/checkout", { action: "review", targetId: detailUser.id, rating: Number(f.get("rating")), text: String(f.get("text")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
              <select name="rating" className="rounded-lg border border-slate-300 px-2">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
              <input name="text" required className={input} placeholder="Review instructor / consultant…" /><button className={btn2}>Review</button></form>
          </>}
        </div>
      </div>)}

    <footer className="mt-10 bg-[#0b2440] text-slate-300"><div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3">
      <div><Logo /><p className="mt-2 text-sm">{t("tagline", lang)}</p><p className="text-xs">Demo portfolio build — seeded data, demo checkout, no real payments or emails.</p></div>
      <nav className="grid gap-1 text-sm">
        {(["about", "contact", "privacy", "terms", "refund"] as const).map((k) => <button key={k} className="text-start hover:text-amber-400" onClick={() => { setLegal(k); setView("legal"); }}>{t(k, lang)}</button>)}
      </nav>
      <div className="text-sm"><p className="font-bold text-white">{t("industry", lang)}</p>
        <p>{db.industries.map((i) => pick(i.name, lang)).join(" · ")}</p>
        <p className="mt-2">{db.fields.map((i) => pick(i.name, lang)).join(" · ")}</p></div>
    </div></footer>
  </div>);
}
