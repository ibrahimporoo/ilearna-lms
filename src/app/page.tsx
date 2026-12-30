"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon, Logo } from "@/components/icons";
import { BarChart, Donut, LineChart } from "@/components/charts";
import { detectLang, pick, t } from "@/lib/i18n";
import { effectivePriceCents, filterCourses, instructorStats, isAccessActive, money, operationStats, topicPriceCents, EXTENSION_PRICE_CENTS } from "@/lib/domain";
import type { Course, Db, Lang, Track, User } from "@/lib/types";

type View = "home" | "catalog" | "tracks" | "live" | "instructors" | "blogs" | "community" | "dashboard" | "cart" | "legal";
const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50";
const btn2 = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-teal-700 hover:text-teal-800 disabled:opacity-50";
const input = "min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-[15px] shadow-sm transition placeholder:text-slate-400 hover:border-stone-400 focus:border-teal-600 focus:outline-none focus:ring-4 focus:ring-teal-600/15";
const card = "ui-card p-5 sm:p-6";
const THUMBS = ["from-teal-700 via-teal-600 to-cyan-600", "from-[#0b2440] via-slate-800 to-teal-800", "from-amber-500 via-orange-500 to-rose-500", "from-indigo-700 via-indigo-600 to-teal-600", "from-emerald-700 via-teal-600 to-lime-600", "from-slate-800 via-[#0b2440] to-amber-600"];
const thumbFor = (id: string) => THUMBS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % THUMBS.length];
const Stars = ({ rating }: { rating: number }) => (
  <span className="inline-flex items-center gap-0.5 text-amber-500" aria-label={`${rating} / 5`}>
    {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= Math.round(rating) ? "" : "text-stone-300"}><Icon name="star" size={14} /></span>)}
  </span>);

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
  const [menuOpen, setMenuOpen] = useState(false);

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
    setMsg(t("saved", lang)); await load(); return j;
  }, [actorId, load, lang]);

  const actor: User | undefined = db?.users.find((u) => u.id === actorId);
  const nameOf = (id?: string | null) => db?.users.find((u) => u.id === id)?.name ?? "iLearna team";
  const indName = (id: string) => { const x = db?.industries.find((i) => i.id === id); return x ? pick(x.name, lang) : id; };
  const fldName = (id: string) => { const x = db?.fields.find((i) => i.id === id); return x ? pick(x.name, lang) : id; };
  const approved = useMemo(() => (db ? db.courses.filter((c) => c.status === "approved") : []), [db]);
  const catalog = useMemo(() => (db ? filterCourses(db.courses, { ...filters, industryId: filters.industryId || undefined, fieldId: filters.fieldId || undefined, kind: filters.kind || undefined, cost: filters.cost || undefined, level: filters.level || undefined, topic: filters.topic || undefined }) : []), [db, filters]);

  if (!db || !actor) return <main className="flex min-h-screen items-center justify-center bg-[#fafaf9]"><div className="text-center"><Logo /><p className="mt-4 animate-pulse font-medium text-slate-500">Loading iLearna…</p></div></main>;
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
    const discount = price > 0 && price < c.priceCents ? Math.round((1 - price / c.priceCents) * 100) : 0;
    return (<article key={c.id} className="ui-card ui-card-hover group flex flex-col overflow-hidden">
      <div className={`thumb-grid relative h-36 bg-gradient-to-br ${thumbFor(c.id)} p-4 text-white`}>
        <span className="absolute inset-0 flex items-center justify-center opacity-90 transition duration-300 group-hover:scale-110"><Icon name={c.kind === "live" ? "live" : "play"} size={46} /></span>
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-900">
          {c.kind === "live" ? t("liveLabel", lang) : t("recorded", lang)} · {t(c.level, lang)}</span>
        {discount > 0 && <span className="absolute end-4 top-4 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950">-{discount}%</span>}
        <button aria-label="favorite" aria-pressed={fav} className={`absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow transition hover:scale-105 ${fav ? "text-rose-600" : "text-slate-500"}`} onClick={() => api("/api/checkout", { action: "favorite", targetId: c.id, targetKind: "course" }).catch(() => {})}><Icon name="heart" size={18} /></button>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">{indName(c.industryId)} · {fldName(c.fieldId)}</p>
        <h3 className="mt-1.5 line-clamp-2 text-[1.05rem] font-bold leading-snug text-slate-950">{pick(c.title, lang)}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">{pick(c.description, lang)}</p>
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
          <b className="text-slate-900">{c.rating || "—"}</b><Stars rating={c.rating} />
          <span>· {c.students.toLocaleString()} {t("students", lang)}</span></p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><Icon name="clock" size={15} /> {c.hours} {t("hours", lang)} · {nameOf(c.instructorId ?? c.providerIds[0])}</p>
        <div className="mt-auto pt-4">
          <p className="flex flex-wrap items-baseline gap-2">
            <span className="text-[1.35rem] font-extrabold tracking-tight text-slate-950">{price === 0 ? t("free", lang) : money(price)}</span>
            {discount > 0 && <span className="text-sm text-slate-400 line-through">{money(c.priceCents)}</span>}
            {c.freeUntil && price === 0 && <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">free until {c.freeUntil.slice(0, 10)}</span>}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon name="check" size={13} />{c.kind === "recorded" ? t("lifetime", lang) : t("threeMonths", lang)}</p>
          <div className="mt-3.5 flex gap-2">
            <button className={`${btn} flex-1`} onClick={() => api("/api/checkout", { action: "add", itemId: c.id, itemKind: c.kind }).catch(() => {})}><Icon name="cart" size={16} />{t("addCart", lang)}</button>
            <button className={btn2} onClick={() => { setDetail({ kind: "course", id: c.id }); setSelectedTopics([]); }}>{t("details", lang)}</button>
          </div>
        </div>
      </div>
    </article>);
  };
  const trackCard = (tr: Track) => (<article key={tr.id} className="ui-card ui-card-hover flex flex-col overflow-hidden">
    <div className={`thumb-grid bg-gradient-to-br ${thumbFor(tr.id)} p-5 text-white`}>
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/85"><Icon name="track" size={16} /> {t("tracks", lang)}</p>
      <h3 className="mt-2 text-xl font-extrabold leading-snug">{pick(tr.title, lang)}</h3>
    </div>
    <div className="flex flex-1 flex-col p-5">
      <ol className="flex items-center gap-1" aria-label={tr.levels.map((l) => t(l.level, lang)).join(", ")}>
        {tr.levels.map((l, i) => (<li key={l.level} className="flex flex-1 items-center gap-1 last:flex-none">
          <span className="flex flex-col items-center gap-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-extrabold text-white">{i + 1}</span>
            <span className="whitespace-nowrap text-[11px] font-bold text-slate-700">{t(l.level, lang)}</span>
          </span>
          {i < tr.levels.length - 1 && <span className="mb-5 h-0.5 flex-1 rounded bg-teal-200" aria-hidden="true" />}
        </li>))}
      </ol>
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">{pick(tr.description, lang)}</p>
      <p className="mt-2 text-sm text-slate-500">{indName(tr.industryId)} · {fldName(tr.fieldId)} · {tr.levels.reduce((sum, l) => sum + l.courseIds.length, 0)} {t("catalog", lang)}</p>
      <p className="mt-1 text-sm text-slate-500">{tr.instructorIds.map(nameOf).join(", ")}</p>
      <div className="mt-auto pt-4">
        <p className="text-[1.35rem] font-extrabold tracking-tight text-slate-950">{effectivePriceCents(tr) === 0 ? t("free", lang) : money(effectivePriceCents(tr))}</p>
        <div className="mt-3 flex gap-2">
          <button className={`${btn} flex-1`} onClick={() => api("/api/checkout", { action: "add", itemId: tr.id, itemKind: "track" }).catch(() => {})}><Icon name="cart" size={16} />{t("addCart", lang)}</button>
          <button className={btn2} onClick={() => setDetail({ kind: "track", id: tr.id })}>{t("details", lang)}</button>
        </div>
      </div>
    </div></article>);
  const personCard = (u: User) => (<article key={u.id} className="ui-card ui-card-hover flex flex-col p-6">
    <div className="flex items-start justify-between gap-3">
      <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${thumbFor(u.id)} text-xl font-extrabold text-white shadow-sm`}>{u.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
      <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">{u.role}</span>
    </div>
    <h3 className="mt-4 text-lg font-bold text-slate-950">{u.name}</h3>
    <p className="text-sm font-semibold text-teal-700">{pick(u.title, lang)}</p>
    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{pick(u.bio, lang)}</p>
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
      <b className="text-slate-900">{u.rating}</b><Stars rating={u.rating} />
      <span>· {u.students.toLocaleString()} {t("students", lang)}</span>
      {u.hourlyRateCents ? <span className="font-bold text-slate-900">· {money(u.hourlyRateCents)}/h</span> : null}</p>
    {u.introVideo && <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-500"><Icon name="play" size={14} /> Intro video: {u.introVideo}</p>}
    <div className="mt-auto flex gap-2 pt-5">
      <button className={`${btn2} flex-1`} onClick={() => setDetail({ kind: "user", id: u.id })}>{t("details", lang)}</button>
      <button aria-label="favorite" className={`${btn2} !px-3`} onClick={() => api("/api/checkout", { action: "favorite", targetId: u.id, targetKind: u.role === "consultant" ? "consultant" : "instructor" }).catch(() => {})}><Icon name="heart" size={16} /></button>
    </div></article>);
  const section = (title: string, children: React.ReactNode, sub?: string, action?: React.ReactNode) => (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">iLearna</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{title}</h2>
          {sub && <p className="mt-2 max-w-2xl text-[1.02rem] leading-relaxed text-slate-600">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>);
  const grid = (children: React.ReactNode) => <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
  const viewAllBtn = (v: View) => <button className={`${btn2} shrink-0`} onClick={() => setView(v)}>{t("viewAll", lang)}<Icon name="arrow" size={15} /></button>;
  const activeChips: [string, string][] = [
    ...(filters.q ? [["q", `"${filters.q}"`] as [string, string]] : []),
    ...(filters.industryId ? [["industryId", indName(filters.industryId)] as [string, string]] : []),
    ...(filters.fieldId ? [["fieldId", fldName(filters.fieldId)] as [string, string]] : []),
    ...(filters.kind ? [["kind", filters.kind === "live" ? t("liveLabel", lang) : t("recorded", lang)] as [string, string]] : []),
    ...(filters.cost ? [["cost", t(filters.cost as "free", lang)] as [string, string]] : []),
    ...(filters.level ? [["level", t(filters.level as "basic", lang)] as [string, string]] : []),
    ...(filters.topic ? [["topic", filters.topic] as [string, string]] : []),
  ];
  const clearFilters = () => setFilters({ q: "", industryId: "", fieldId: "", kind: "", cost: "", level: "", topic: "", sort: filters.sort });
  const filterBar = (kindLock?: string) => (<div className="ui-card mb-7 p-4 sm:p-5">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="relative sm:col-span-2">
        <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" size={18} /></span>
        <input className={`${input} !ps-11`} placeholder={t("heroSearch", lang)} value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} aria-label={t("search", lang)} />
      </label>
      <select className={input} value={filters.industryId} onChange={(e) => setFilters({ ...filters, industryId: e.target.value })} aria-label={t("industry", lang)}><option value="">{t("industry", lang)}: {t("all", lang)}</option>{db.industries.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
      <select className={input} value={filters.fieldId} onChange={(e) => setFilters({ ...filters, fieldId: e.target.value })} aria-label={t("field", lang)}><option value="">{t("field", lang)}: {t("all", lang)}</option>{db.fields.map((i) => <option key={i.id} value={i.id}>{pick(i.name, lang)}</option>)}</select>
      {!kindLock && <select className={input} value={filters.kind} onChange={(e) => setFilters({ ...filters, kind: e.target.value })} aria-label={t("type", lang)}><option value="">{t("type", lang)}: {t("all", lang)}</option><option value="recorded">{t("recorded", lang)}</option><option value="live">{t("liveLabel", lang)}</option></select>}
      <select className={input} value={filters.cost} onChange={(e) => setFilters({ ...filters, cost: e.target.value })} aria-label={t("cost", lang)}><option value="">{t("cost", lang)}: {t("all", lang)}</option><option value="free">{t("free", lang)}</option><option value="paid">{t("paid", lang)}</option></select>
      <select className={input} value={filters.level} onChange={(e) => setFilters({ ...filters, level: e.target.value })} aria-label={t("level", lang)}><option value="">{t("level", lang)}: {t("all", lang)}</option><option value="basic">{t("basic", lang)}</option><option value="advanced">{t("advanced", lang)}</option><option value="expert">{t("expert", lang)}</option></select>
      <input className={input} placeholder="Topic (live) e.g. HAZOP Nodes" value={filters.topic} onChange={(e) => setFilters({ ...filters, topic: e.target.value })} aria-label="Topic" />
      <select className={input} value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })} aria-label="Sort"><option value="popular">{t("popular", lang)}</option><option value="newest">{t("newest", lang)}</option><option value="rating">Rating</option><option value="price-asc">Price ↑</option></select>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600"><Icon name="filter" size={15} />{catalog.length} {t("results", lang)}</span>
      {activeChips.map(([key, label]) => (
        <button key={key} onClick={() => setFilters({ ...filters, [key]: "" })} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-teal-700 py-1 pe-3 ps-3.5 text-sm font-semibold text-white transition hover:bg-teal-800">
          {label}<Icon name="x" size={13} /></button>))}
      {activeChips.length > 0 && <button onClick={clearFilters} className="min-h-9 rounded-full px-3 text-sm font-bold text-teal-800 underline decoration-2 underline-offset-4 hover:text-teal-950">{t("clearFilters", lang)}</button>}
    </div>
  </div>);
  const emptyState = (<div className="ui-card px-6 py-14 text-center">
    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Icon name="search" size={26} /></span>
    <p className="mt-4 text-lg font-bold text-slate-950">{t("noResults", lang)}</p>
    <p className="mt-1 text-slate-600">{t("noResultsHint", lang)}</p>
    <button className={`${btn} mt-5`} onClick={clearFilters}>{t("clearFilters", lang)}</button>
  </div>);

  const instructors = db.users.filter((u) => u.role === "instructor");
  const consultants = db.users.filter((u) => u.role === "consultant");
  const detailCourse = detail?.kind === "course" ? db.courses.find((c) => c.id === detail.id) : undefined;
  const detailTrack = detail?.kind === "track" ? db.tracks.find((x) => x.id === detail.id) : undefined;
  const detailUser = detail?.kind === "user" ? db.users.find((u) => u.id === detail.id) : undefined;

  const go = (v: View) => { setView(v); setMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const unread = db.notifications.filter((n) => n.userId === actor.id && !n.read).length;
  const mainNav = nav.filter(([v]) => v !== "cart" && v !== "home");
  return (<div className="min-h-screen bg-[#fafaf9] text-slate-950">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-teal-700 focus:px-4 focus:py-2 focus:font-bold focus:text-white">Skip to content</a>
    <header className="sticky top-0 z-40 border-b border-stone-200/90 bg-white/90 shadow-[0_1px_0_rgb(12_18_34/0.02)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <button onClick={() => go("home")} aria-label="iLearna home" className="shrink-0 rounded-xl"><Logo /></button>
        <label className="relative mx-2 hidden min-w-0 flex-1 lg:block">
          <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" size={18} /></span>
          <input className={`${input} !rounded-full !ps-11`} placeholder={t("heroSearch", lang)} value={filters.q}
            onChange={(e) => { setFilters({ ...filters, q: e.target.value }); if (view !== "catalog") setView("catalog"); }} aria-label={t("search", lang)} />
        </label>
        <nav className="ms-auto hidden items-center gap-0.5 xl:flex" aria-label="Primary">
          {mainNav.map(([v, label]) => (
            <button key={v} onClick={() => go(v)} aria-current={view === v ? "page" : undefined}
              className={`min-h-11 rounded-full px-3.5 py-2 text-sm font-semibold transition ${view === v ? "bg-teal-700 text-white shadow-sm" : "text-slate-700 hover:bg-stone-100 hover:text-slate-950"}`}>{label}</button>))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5 xl:ms-2">
          <button onClick={() => go("dashboard")} aria-label={t("notifications", lang)} className="relative flex h-11 w-11 items-center justify-center rounded-full text-slate-700 transition hover:bg-stone-100">
            <Icon name="bell" size={20} />
            {unread > 0 && <span className="absolute end-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-extrabold text-slate-950">{unread}</span>}
          </button>
          <button onClick={() => go("cart")} aria-label={t("cart", lang)} className={`relative flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-stone-100 ${view === "cart" ? "bg-teal-50 text-teal-800" : "text-slate-700"}`}>
            <Icon name="cart" size={20} />
            {myCart.length > 0 && <span className="absolute end-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1 text-[11px] font-extrabold text-white">{myCart.length}</span>}
          </button>
          <div className="hidden overflow-hidden rounded-full border border-stone-300 sm:flex" role="group" aria-label="Language">
            {(["ar", "en", "de"] as Lang[]).map((l) => <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={`min-h-11 px-3 py-2 text-sm font-bold transition ${lang === l ? "bg-slate-950 text-white" : "bg-white text-slate-600 hover:bg-stone-100"}`}>{l === "ar" ? "العربية" : l.toUpperCase()}</button>)}
          </div>
          <button className="flex h-11 w-11 items-center justify-center rounded-full text-slate-800 transition hover:bg-stone-100 xl:hidden" aria-label={t("menu", lang)} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <Icon name={menuOpen ? "x" : "menu"} size={22} /></button>
        </div>
      </div>
      <div className="border-t border-stone-100 bg-stone-50/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-1.5 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500"><Icon name="users" size={14} />{t("roleSwitcher", lang)}</span>
          <select className="min-h-9 rounded-full border border-stone-300 bg-white px-3 py-1 text-sm font-semibold shadow-sm" value={actorId} onChange={(e) => setActorId(e.target.value)} aria-label={t("roleSwitcher", lang)}>
            {db.users.map((u) => <option key={u.id} value={u.id}>{u.role}: {u.name}</option>)}
          </select>
          <span className="hidden text-sm text-slate-500 md:inline">{actor.name} · {pick(actor.title, lang)}</span>
          <div className="ms-auto flex overflow-hidden rounded-full border border-stone-300 sm:hidden" role="group" aria-label="Language">
            {(["ar", "en", "de"] as Lang[]).map((l) => <button key={l} onClick={() => setLang(l)} className={`min-h-9 px-2.5 py-1 text-sm font-bold ${lang === l ? "bg-slate-950 text-white" : "bg-white text-slate-600"}`}>{l === "ar" ? "عربي" : l.toUpperCase()}</button>)}
          </div>
        </div>
      </div>
      {menuOpen && <nav className="border-t border-stone-200 bg-white px-4 py-3 xl:hidden" aria-label="Mobile">
        <label className="relative mb-2 block lg:hidden">
          <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" size={18} /></span>
          <input className={`${input} !rounded-full !ps-11`} placeholder={t("heroSearch", lang)} value={filters.q}
            onChange={(e) => { setFilters({ ...filters, q: e.target.value }); setView("catalog"); }} aria-label={t("search", lang)} />
        </label>
        <div className="grid gap-1 sm:grid-cols-2">
          {nav.map(([v, label]) => (
            <button key={v} onClick={() => go(v)} className={`flex min-h-12 items-center justify-between rounded-xl px-4 py-2.5 text-start font-semibold ${view === v ? "bg-teal-700 text-white" : "text-slate-800 hover:bg-stone-100"}`}>{label}<Icon name="arrow" size={15} /></button>))}
        </div>
      </nav>}
    </header>
    {msg && <div className="toast-in fixed bottom-5 start-1/2 z-[70] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-slate-950 px-5 py-3.5 font-semibold text-white shadow-2xl rtl:translate-x-1/2" role="status">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-500"><Icon name="check" size={16} /></span>
      <span className="flex-1 text-sm">{msg}</span>
      <button aria-label="Dismiss" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10" onClick={() => setMsg("")}><Icon name="x" size={16} /></button>
    </div>}
    <div id="main">
    {view === "home" && (<main>
      <section className="relative overflow-hidden border-b border-stone-200 bg-white">
        <div className="hero-dots pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-60" aria-hidden="true" />
        <div className="pointer-events-none absolute -end-32 -top-32 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -start-24 bottom-0 h-72 w-72 rounded-full bg-amber-100/80 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.08fr_.92fr]">
          <div className="rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-sm font-bold text-teal-900">
              <Icon name="factory" size={16} />{t("heroBadge", lang)}</p>
            <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-6xl">{t("tagline", lang)}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">{t("sub", lang)}</p>
            <form className="mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-stone-300 bg-white p-2 shadow-[0_12px_32px_-16px_rgb(12_18_34/0.25)] focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/15"
              onSubmit={(e) => { e.preventDefault(); go("catalog"); }}>
              <span className="ps-2 text-slate-400"><Icon name="search" size={20} /></span>
              <input className="min-h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-400" placeholder={t("heroSearch", lang)}
                value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} aria-label={t("search", lang)} />
              <button className={`${btn} shrink-0 !rounded-xl !px-5`}>{t("explore", lang)}</button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-500">{t("popular", lang)}:</span>
              {db.fields.slice(0, 4).map((f) => (
                <button key={f.id} onClick={() => { setFilters({ ...filters, fieldId: f.id, q: "" }); go("catalog"); }}
                  className="min-h-9 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition hover:border-teal-700 hover:text-teal-800">{pick(f.name, lang)}</button>))}
            </div>
            <dl className="mt-10 grid max-w-xl grid-cols-3 divide-x divide-stone-200 rtl:divide-x-reverse">
              {[[stats.enrollments.toLocaleString(), t("students", lang)], [String(approved.length), t("catalog", lang)], [String(db.tracks.length), t("tracks", lang)]].map(([v, l], i) => (
                <div key={l} className={i === 0 ? "pe-5" : "px-5"}>
                  <dd className="text-3xl font-extrabold tracking-tight text-slate-950">{v}</dd>
                  <dt className="mt-0.5 text-sm font-medium text-slate-500">{l}</dt>
                </div>))}
            </dl>
            {db.banners.filter((b) => b.active).map((b) => <p key={b.id} className="me-2 mt-6 inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-bold text-amber-900"><Icon name="spark" size={15} />{pick(b.title, lang)}</p>)}
          </div>
          <div className="rise rise-2 relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
            <div className="ui-card rotate-1 p-5 shadow-[0_24px_48px_-24px_rgb(12_18_34/0.3)]">
              {approved[0] && <>
                <div className={`thumb-grid flex h-40 items-center justify-center rounded-xl bg-gradient-to-br ${thumbFor(approved[0].id)} text-white`}><Icon name="play" size={52} /></div>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-teal-700">{indName(approved[0].industryId)} · {fldName(approved[0].fieldId)}</p>
                <p className="mt-1 text-lg font-bold leading-snug text-slate-950">{pick(approved[0].title, lang)}</p>
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><b className="text-slate-900">{approved[0].rating}</b><Stars rating={approved[0].rating} />· {approved[0].students.toLocaleString()} {t("students", lang)}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full w-2/3 rounded-full bg-teal-600" /></div>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-teal-800"><Icon name="check" size={15} />{t("lifetime", lang)}</p>
              </>}
            </div>
            <div className="ui-card absolute -bottom-6 start-2 flex -rotate-2 items-center gap-3 p-4 shadow-[0_20px_40px_-20px_rgb(12_18_34/0.35)] sm:-start-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><Icon name="live" size={22} /></span>
              <span><b className="block text-sm text-slate-950">{t("live", lang)}</b>
              <span className="text-sm text-slate-500">{approved.filter((c) => c.kind === "live").length} · {t("threeMonths", lang).split("(")[0]}</span></span>
            </div>
            <div className="ui-card absolute -top-5 end-2 rotate-2 p-3.5 shadow-[0_20px_40px_-20px_rgb(12_18_34/0.35)]">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-950"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-extrabold text-white">1</span>{t("basic", lang)}
                <Icon name="arrow" size={14} /><span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-extrabold text-white">2</span>{t("advanced", lang)}
                <Icon name="arrow" size={14} /><span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-xs font-extrabold text-slate-950">3</span>{t("expert", lang)}</p>
            </div>
          </div>
        </div>
      </section>

      {section(t("categories", lang), <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {db.industries.map((ind) => {
          const count = approved.filter((c) => c.industryId === ind.id).length;
          return (<button key={ind.id} onClick={() => { setFilters({ ...filters, industryId: ind.id, q: "" }); go("catalog"); }}
            className="ui-card ui-card-hover group p-5 text-start">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${thumbFor(ind.id)} text-white`}><Icon name="factory" size={22} /></span>
            <span className="mt-4 block text-lg font-bold text-slate-950">{pick(ind.name, lang)}</span>
            <span className="mt-1 flex items-center justify-between text-sm text-slate-500">{count} {t("catalog", lang)}
              <span className="text-teal-700 transition group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"><Icon name="arrow" size={16} /></span></span>
          </button>); })}
      </div>, t("categoriesSub", lang))}

      <div className="border-y border-stone-200 bg-white">
      {section(t("services", lang), grid([
        ["live", lang === "ar" ? "مباشر فردي 1:1" : lang === "de" ? "Live 1:1" : "Live One-to-One", lang === "ar" ? "تدريب فردي حسب توفر المحاضر، برابط اجتماع تديره العمليات." : lang === "de" ? "Einzel-Coaching nach Dozenten-Verfügbarkeit, Meeting-Link vom Betriebsteam verwaltet." : "Individual coaching on instructor availability, meeting link managed by operation."],
        ["users", lang === "ar" ? "مباشر مجموعات صغيرة" : lang === "de" ? "Live Kleingruppen" : "Live Small Groups", lang === "ar" ? "ورش تفاعلية بمواضيع وساعات واضحة، احجز موضوعًا واحدًا أو الكل." : lang === "de" ? "Interaktive Workshops mit Themen & Stunden — einzeln oder komplett buchbar." : "Interactive workshops with clear sub-topics & hours — book one topic or all."],
        ["play", lang === "ar" ? "دورات مسجلة" : lang === "de" ? "Aufgezeichnete Kurse" : "Recorded Courses", lang === "ar" ? "من تصميم المحاضرين، وصول مدى الحياة، خصومات مؤقتة." : lang === "de" ? "Von Dozenten erstellt, lebenslanger Zugang, zeitlich begrenzte Rabatte." : "Instructor-designed, lifetime access, time-boxed discounts."],
      ].map(([icon, title, text]) => <article key={title} className={`${card} ui-card-hover`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Icon name={icon} size={24} /></span>
        <h3 className="mt-4 text-lg font-bold text-slate-950">{title}</h3>
        <p className="mt-1.5 leading-relaxed text-slate-600">{text}</p></article>)))}
      </div>

      {section(t("topCourses", lang), grid([...approved].sort((a, b) => b.rating - a.rating).slice(0, 3).map(courseCard)), undefined, viewAllBtn("catalog"))}
      {section(t("mainTracks", lang), grid(db.tracks.map(trackCard)), undefined, viewAllBtn("tracks"))}

      <div className="border-y border-stone-200 bg-white">
      {section(t("how", lang), <ol className="grid gap-5 md:grid-cols-3">
        {[[t("step1t", lang), t("step1d", lang), "target"], [t("step2t", lang), t("step2d", lang), "play"], [t("step3t", lang), t("step3d", lang), "users"]].map(([title, text, icon], i) => (
          <li key={title} className="relative rounded-2xl bg-stone-50 p-6">
            <span className="absolute end-5 top-4 text-5xl font-extrabold text-stone-200" aria-hidden="true">{i + 1}</span>
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white"><Icon name={icon} size={22} /></span>
            <h3 className="relative mt-4 text-lg font-bold text-slate-950">{title}</h3>
            <p className="relative mt-1.5 leading-relaxed text-slate-600">{text}</p>
          </li>))}
      </ol>)}
      </div>

      {section(t("topInstructors", lang), grid([...instructors].sort((a, b) => b.rating - a.rating).map(personCard)), undefined, viewAllBtn("instructors"))}
      {section(t("newest", lang), grid([...approved].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3).map(courseCard)), undefined, viewAllBtn("catalog"))}
      {section(t("popular", lang), grid([...approved].sort((a, b) => b.students - a.students).slice(0, 3).map(courseCard)), undefined, viewAllBtn("catalog"))}
      {section(t("consultants", lang), grid(consultants.map(personCard)), undefined, viewAllBtn("instructors"))}
      {section(t("newestBlogs", lang), grid(db.blogs.filter((b) => !b.hidden).slice(0, 3).map((b) => (
        <article key={b.id} className={`${card} ui-card-hover flex flex-col`}>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">{indName(b.industryId)} · {fldName(b.fieldId)}</p>
          <h3 className="mt-2 text-lg font-bold leading-snug text-slate-950">{pick(b.title, lang)}</h3>
          <p className="mt-2 line-clamp-3 leading-relaxed text-slate-600">{pick(b.body, lang)}</p>
          <p className="mt-3 text-sm text-slate-500">{nameOf(b.authorId)}</p>
          <button className={`${btn2} mt-auto self-start`} onClick={() => go("blogs")}>{t("details", lang)}<Icon name="arrow" size={15} /></button></article>))), undefined, viewAllBtn("blogs"))}

      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <div className="thumb-grid relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-[#0b2440] px-6 py-12 text-center text-white sm:px-12">
          <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">{t("ctaTitle", lang)}</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-teal-50/90">{t("ctaSub", lang)}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-bold text-slate-950 shadow transition hover:bg-amber-300" onClick={() => go("catalog")}>{t("explore", lang)}<Icon name="arrow" size={17} /></button>
            <button className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/40 px-6 py-3 font-bold text-white transition hover:bg-white/10" onClick={() => go("tracks")}>{t("tracks", lang)}</button>
          </div>
        </div>
      </section>
    </main>)}

    {view === "catalog" && <main>{section(t("catalog", lang), <>{filterBar()}{catalog.length ? grid(catalog.map(courseCard)) : emptyState}</>)}</main>}
    {view === "live" && <main>{section(t("live", lang), <>
      {db.banners.filter((b) => b.active).map((b) => <p key={b.id} className="mb-3 rounded-xl bg-amber-100 px-4 py-2 font-semibold text-amber-900">{pick(b.title, lang)}</p>)}
      {filterBar("live")}{grid(catalog.filter((c) => c.kind === "live").map(courseCard))}
      <h3 className="mb-2 mt-8 text-xl font-bold">Instructor availability — {availabilityView}</h3>
      <div className="mb-3 flex gap-2">{(["calendar", "list"] as const).map((v) => <button key={v} className={availabilityView === v ? btn : btn2} onClick={() => setAvailabilityView(v)}>{v}</button>)}</div>
      {availabilityView === "list"
        ? <ul className={card}>{db.availability.map((a) => <li key={a.id} className="border-b py-2 text-sm last:border-0"><b>{nameOf(a.userId)}</b> — {a.day} {a.from}–{a.to} {a.note ?? ""}</li>)}</ul>
        : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday", "Sunday"].map((day) => (
          <div key={day} className={card}><h4 className="font-bold text-slate-950">{day}</h4>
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

    {view === "dashboard" && <main>
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-8 sm:px-6">
          <span className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${thumbFor(actor.id)} text-xl font-extrabold text-white shadow-sm`}>
            {actor.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{t("dashboard", lang)}</p>
            <h1 className="mt-1 truncate text-3xl font-extrabold tracking-tight text-slate-950">{actor.name}</h1>
            <p className="mt-0.5 text-slate-600">{pick(actor.title, lang)} · <span className="font-bold capitalize text-teal-800">{actor.role}</span></p>
          </div>
          <dl className="flex gap-6 text-center">
            {[[db.enrollments.filter((e) => e.userId === actor.id).length, t("myLearning", lang)],
              [db.favorites.filter((f) => f.userId === actor.id).length, t("favorites", lang)],
              [unread, t("notifications", lang)]].map(([v, l]) => (
              <div key={String(l)}><dd className="text-2xl font-extrabold text-slate-950">{v}</dd><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{l}</dt></div>))}
          </dl>
        </div>
      </div>
      {section(t("myLearning", lang), <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}><h3 className="mb-2 flex items-center gap-2 font-bold"><Icon name="bell" /> {t("notifications", lang)}</h3>
          {db.notifications.filter((n) => n.userId === actor.id).map((n) => <p key={n.id} className="border-b py-2 text-sm last:border-0">{pick(n.text, lang)}</p>) || null}
          {db.notifications.filter((n) => n.userId === actor.id).length === 0 && <p className="text-sm text-slate-500">—</p>}</div>
        <div className={card}><h3 className="mb-2 font-bold">My enrolments &amp; access</h3>
          {db.enrollments.filter((e) => e.userId === actor.id).map((e) => { const c = db.courses.find((x) => x.id === e.itemId); const tr = db.tracks.find((x) => x.id === e.itemId);
            const active = isAccessActive(e.accessUntil);
            return <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-sm last:border-0">
              <span><b>{tr ? pick(tr.title, lang) : c ? pick(c.title, lang) : e.itemId}</b> ({e.itemKind})<br />
              <span className={active ? "text-teal-700" : "font-bold text-rose-600"}>{e.accessUntil === null ? t("lifetime", lang) : `${active ? "Active" : "Expired"} until ${e.accessUntil.slice(0, 10)}`}</span>
              <span className="mt-1.5 block h-1.5 w-44 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
                <span className={`block h-full rounded-full ${active ? "w-full bg-teal-600" : "w-1/4 bg-rose-500"}`} /></span></span>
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
            <div key={String(l)} className={card}><div className="text-2xl font-extrabold text-slate-950">{v}</div><div className="text-sm text-slate-600">{l}</div></div>))}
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
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true">
        <div className="rise max-h-[94vh] w-full max-w-5xl overflow-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-6 py-3.5 backdrop-blur">
            <p className="flex items-center gap-2 text-sm font-bold text-slate-600">
              <button className="hover:text-teal-800" onClick={() => { setDetail(null); go("catalog"); }}>{t("catalog", lang)}</button>
              <span aria-hidden="true">/</span><span className="text-slate-950">{t("details", lang)}</span></p>
            <button className="flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-slate-800 transition hover:bg-stone-200" aria-label="Close" onClick={() => setDetail(null)}><Icon name="x" size={19} /></button>
          </div>
          <div className="p-6 sm:p-8">
          {detailCourse && <div className="grid items-start gap-8 lg:grid-cols-[1fr_320px]">
            <div className="min-w-0">
            <div className={`thumb-grid flex h-44 items-center justify-center rounded-2xl bg-gradient-to-br ${thumbFor(detailCourse.id)} text-white`}><Icon name={detailCourse.kind === "live" ? "live" : "play"} size={56} /></div>
            <span className="mt-5 inline-flex rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-teal-900">{detailCourse.kind} · {t(detailCourse.level, lang)} · {detailCourse.hours} {t("hours", lang)}</span>
            <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">{pick(detailCourse.title, lang)}</h2>
            <p className="mt-3 text-lg leading-relaxed text-slate-600">{pick(detailCourse.description, lang)}</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
              <b className="text-slate-950">{detailCourse.rating}</b><Stars rating={detailCourse.rating} />
              <span>· {detailCourse.students.toLocaleString()} {t("students", lang)}</span>
              <span>· {indName(detailCourse.industryId)} · {fldName(detailCourse.fieldId)}</span></p>
            <p className="mt-2 text-slate-600">Instructor(s): <b className="text-slate-900">{[detailCourse.instructorId, ...detailCourse.providerIds].filter(Boolean).map((id) => nameOf(id)).join(", ") || "Assigned by operation"}</b></p>
            {detailCourse.kind === "live" && <>
              <h3 className="mb-3 mt-8 text-xl font-extrabold text-slate-950">{t("curriculum", lang)} <span className="text-sm font-semibold text-slate-500">(sub-topics designed by operation)</span></h3>
              <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200">{detailCourse.topics.map((tp) => <li key={tp.id} className="flex min-h-12 items-center gap-3 bg-white p-3.5 text-[15px] transition hover:bg-teal-50/50">
                <input type="checkbox" checked={selectedTopics.includes(tp.id)} onChange={(e) => setSelectedTopics(e.target.checked ? [...selectedTopics, tp.id] : selectedTopics.filter((x) => x !== tp.id))} />
                <span className="flex-1">{pick(tp.title, lang)}</span><b>{tp.hours}h · {money(topicPriceCents(detailCourse, [tp.id]))}</b></li>)}</ul>
              {selectedTopics.length > 0 && <p className="mt-2 font-bold">Selected topics total: {money(topicPriceCents(detailCourse, selectedTopics))}</p>}
              <button className={`${btn} mt-3`} disabled={!selectedTopics.length} onClick={() => api("/api/checkout", { action: "add", itemId: detailCourse.id, itemKind: "topic", topicIds: selectedTopics }).catch(() => {})}>{t("bookTopics", lang)}</button>
              {detailCourse.meetingLink && <p className="mt-3 text-sm">Meeting (managed by operation): <span className="text-teal-700">{detailCourse.meetingLink}</span></p>}
            </>}
            </div>
            <aside className="ui-card p-6 lg:sticky lg:top-20">
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-slate-950">{effectivePriceCents(detailCourse) === 0 ? t("free", lang) : money(effectivePriceCents(detailCourse))}</span>
                {effectivePriceCents(detailCourse) > 0 && effectivePriceCents(detailCourse) < detailCourse.priceCents &&
                  <span className="text-lg text-slate-400 line-through">{money(detailCourse.priceCents)}</span>}</p>
              <button className={`${btn} mt-5 w-full !py-3.5 !text-base`} onClick={() => api("/api/checkout", { action: "add", itemId: detailCourse.id, itemKind: detailCourse.kind }).catch(() => {})}>
                <Icon name="cart" size={18} />{t("enrollNow", lang)}</button>
              <h3 className="mt-6 font-bold text-slate-950">{t("includes", lang)}</h3>
              <ul className="mt-3 space-y-2.5 text-[15px] text-slate-700">
                <li className="flex gap-2.5"><span className="text-teal-700"><Icon name="check" size={17} /></span>{detailCourse.kind === "recorded" ? t("lifetime", lang) : t("threeMonths", lang)}</li>
                <li className="flex gap-2.5"><span className="text-teal-700"><Icon name="clock" size={17} /></span>{detailCourse.hours} {t("hours", lang)}</li>
                <li className="flex gap-2.5"><span className="text-teal-700"><Icon name="layers" size={17} /></span>{t(detailCourse.level, lang)} · {indName(detailCourse.industryId)}</li>
                <li className="flex gap-2.5"><span className="text-teal-700"><Icon name="globe" size={17} /></span>العربية · English · Deutsch</li>
                <li className="flex gap-2.5"><span className="text-teal-700"><Icon name="shield" size={17} /></span>{t("demoCheckout", lang)}</li>
              </ul>
            </aside>
            <div className="min-w-0">
            <h3 className="mb-3 mt-2 text-xl font-extrabold text-slate-950">{t("reviews", lang)}</h3>
            {db.reviews.filter((r) => r.targetId === detailCourse.id).map((r) => <p key={r.id} className="border-b py-2 text-sm"><b>{nameOf(r.userId)}</b> · {r.rating}★ — {r.text}</p>)}
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); api("/api/checkout", { action: "review", targetId: detailCourse.id, rating: Number(f.get("rating")), text: String(f.get("text")) }).then(() => e.currentTarget.reset()).catch(() => {}); }}>
              <select name="rating" className="rounded-lg border border-slate-300 px-2">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
              <input name="text" required className={input} placeholder="Write a review…" /><button className={btn2}>Review</button></form>
            </div>
          </div>}
          {detailTrack && <>
            <p className="eyebrow">{t("tracks", lang)}</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{pick(detailTrack.title, lang)}</h2>
            <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-600">{pick(detailTrack.description, lang)}</p>
            <ol className="mt-6 flex max-w-lg items-center gap-1">
              {detailTrack.levels.map((l, i) => (<li key={l.level} className="flex flex-1 items-center gap-1 last:flex-none">
                <span className="flex flex-col items-center gap-1">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-700 font-extrabold text-white">{i + 1}</span>
                  <span className="text-xs font-bold text-slate-700">{t(l.level, lang)}</span></span>
                {i < detailTrack.levels.length - 1 && <span className="mb-6 h-0.5 flex-1 rounded bg-teal-200" aria-hidden="true" />}
              </li>))}
            </ol>
            <p className="mt-2 text-sm">Instructors for this track: {detailTrack.instructorIds.map(nameOf).join(", ")}</p>
            {detailTrack.levels.map((l) => <div key={l.level} className="mt-4"><h3 className="font-bold text-teal-700">{t(l.level, lang)}</h3>
              <ul className="mt-1 space-y-1">{l.courseIds.map((id) => { const c = db.courses.find((x) => x.id === id); return c ? <li key={id} className="flex justify-between rounded-lg bg-slate-50 p-2 text-sm"><span>{pick(c.title, lang)} ({c.kind})</span><b>{money(effectivePriceCents(c))}</b></li> : null; })}</ul></div>)}
            <p className="mt-4 text-2xl font-extrabold">{money(effectivePriceCents(detailTrack))} <span className="text-sm font-normal text-slate-500">(track price vs. single courses above)</span></p>
            <button className={`${btn} mt-3`} onClick={() => api("/api/checkout", { action: "add", itemId: detailTrack.id, itemKind: "track" }).catch(() => {})}>{t("addCart", lang)}</button>
          </>}
          {detailUser && <>
            <div className="flex items-center gap-4">
              <span className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br ${thumbFor(detailUser.id)} text-2xl font-extrabold text-white`}>
                {detailUser.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
              <div><h2 className="text-3xl font-extrabold tracking-tight text-slate-950">{detailUser.name}</h2>
              <p className="mt-1 flex items-center gap-2 text-slate-600"><b className="text-slate-950">{detailUser.rating}</b><Stars rating={detailUser.rating} />· {detailUser.students.toLocaleString()} {t("students", lang)}</p></div>
            </div>
            <p className="font-semibold text-teal-700">{pick(detailUser.title, lang)}</p>
            <p className="mt-2 text-slate-700">{pick(detailUser.bio, lang)}</p>
            {detailUser.introVideo && <p className="mt-3 flex items-center gap-2 rounded-xl bg-slate-950 p-4 font-semibold text-white"><Icon name="play" /> Intro / tips video: {detailUser.introVideo}</p>}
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
        </div>
      </div>)}

    </div>
    <footer className="border-t border-stone-200 bg-slate-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="[&_span]:!text-white"><Logo /></span>
          <p className="mt-4 max-w-xs leading-relaxed">{t("tagline", lang)}</p>
          <p className="mt-3 text-sm text-slate-400">Demo portfolio build — seeded data, demo checkout, no real payments or emails.</p>
        </div>
        <nav aria-label="Explore">
          <p className="font-bold text-white">{t("explore", lang)}</p>
          <ul className="mt-4 space-y-2.5">
            {mainNav.slice(0, 6).map(([v, label]) => <li key={v}><button className="min-h-8 text-start transition hover:text-amber-400" onClick={() => go(v)}>{label}</button></li>)}
          </ul>
        </nav>
        <nav aria-label="Company">
          <p className="font-bold text-white">iLearna</p>
          <ul className="mt-4 space-y-2.5">
            {(["about", "contact", "privacy", "terms", "refund"] as const).map((k) => <li key={k}><button className="min-h-8 text-start transition hover:text-amber-400" onClick={() => { setLegal(k); go("legal"); }}>{t(k, lang)}</button></li>)}
          </ul>
        </nav>
        <div>
          <p className="font-bold text-white">{t("industry", lang)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {db.industries.map((i) => <button key={i.id} onClick={() => { setFilters({ ...filters, industryId: i.id }); go("catalog"); }}
              className="min-h-9 rounded-full border border-white/20 px-3.5 py-1.5 text-sm font-semibold transition hover:border-amber-400 hover:text-amber-300">{pick(i.name, lang)}</button>)}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-slate-400">{db.fields.map((i) => pick(i.name, lang)).join(" · ")}</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm text-slate-400 sm:px-6">
          <p>© {new Date().getFullYear()} iLearna — Industrial Learning Association</p>
          <p className="flex items-center gap-1.5"><Icon name="globe" size={15} /> العربية · English · Deutsch</p>
        </div>
      </div>
    </footer>
  </div>);
}
