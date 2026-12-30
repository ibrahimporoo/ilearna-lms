import type { Db, Localized } from "./types";
const L = (en: string, ar: string, de: string): Localized => ({ en, ar, de });
const day = 86400000;
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString();

/** Zero-key seeded demo data. Production replaces this with Prisma/PostgreSQL (prisma/schema.prisma). */
export function seed(): Db {
  return {
    industries: [
      { id: "oil-gas", name: L("Oil & Gas", "النفط والغاز", "Öl & Gas") },
      { id: "cement", name: L("Cement", "الأسمنت", "Zement") },
      { id: "petrochemical", name: L("Petrochemicals", "البتروكيماويات", "Petrochemie") },
      { id: "power", name: L("Power Generation", "توليد الطاقة", "Energieerzeugung") },
      { id: "water", name: L("Water & Utilities", "المياه والمرافق", "Wasser & Versorgung") },
    ],
    fields: [
      { id: "process-safety", name: L("Process Safety", "سلامة العمليات", "Prozesssicherheit") },
      { id: "hse", name: L("HSE", "الصحة والسلامة والبيئة", "HSE / Arbeitsschutz") },
      { id: "asset-integrity", name: L("Asset Integrity", "سلامة الأصول", "Anlagenintegrität") },
      { id: "maintenance", name: L("Maintenance & Reliability", "الصيانة والموثوقية", "Instandhaltung & Zuverlässigkeit") },
      { id: "operations", name: L("Plant Operations", "تشغيل المصانع", "Anlagenbetrieb") },
      { id: "environment", name: L("Environment", "البيئة", "Umwelt") },
    ],
    users: [
      { id: "u-admin", name: "Layla Haddad", role: "admin", email: "admin@ilearna.example", rating: 5, students: 0, title: L("Platform Administrator", "مديرة المنصة", "Plattform-Administratorin"), bio: L("Full control, permissions and policy.", "تحكم كامل وصلاحيات وسياسات.", "Volle Kontrolle, Berechtigungen und Richtlinien.") },
      { id: "u-operation", name: "Omar Nasser", role: "operation", email: "operation@ilearna.example", rating: 4.9, students: 0, title: L("Operation Team Lead", "قائد فريق العمليات", "Leiter Betriebsteam"), bio: L("Catalog, approvals, banners and live-session facilitation.", "الكتالوج والاعتمادات والبانرات وتيسير الجلسات المباشرة.", "Katalog, Freigaben, Banner und Live-Moderation.") },
      { id: "u-student", name: "Karim Adel", role: "student", email: "karim@example.com", rating: 0, students: 0, title: L("Process Engineer (Student)", "مهندس عمليات (طالب)", "Verfahrensingenieur (Student)"), bio: L("Learning process safety for a refinery role.", "يتعلم سلامة العمليات لدور في مصفاة.", "Lernt Prozesssicherheit für eine Raffinerie-Rolle.") },
      { id: "u-student2", name: "Mona Samir", role: "student", email: "mona@example.com", rating: 0, students: 0, title: L("HSE Engineer", "مهندسة سلامة", "HSE-Ingenieurin"), bio: L("Cement plant HSE specialist.", "متخصصة سلامة في مصنع أسمنت.", "HSE-Spezialistin im Zementwerk.") },
      { id: "u-inst1", name: "Dr. Ahmed Mesbah", role: "instructor", email: "mesbah@ilearna.example", rating: 4.9, students: 2840, introVideo: "intro-mesbah.mp4 (placeholder)", title: L("Process Safety Consultant & Instructor", "استشاري ومحاضر سلامة عمليات", "Berater & Dozent für Prozesssicherheit"), bio: L("20 years in HAZOP, LOPA and PSM across refineries and petrochemicals.", "٢٠ عامًا في HAZOP وLOPA وPSM في المصافي والبتروكيماويات.", "20 Jahre HAZOP, LOPA und PSM in Raffinerien und Petrochemie.") },
      { id: "u-inst2", name: "Sara Khalil", role: "instructor", email: "sara@ilearna.example", rating: 4.8, students: 1610, introVideo: "intro-sara.mp4 (placeholder)", title: L("Asset Integrity Instructor", "محاضرة سلامة الأصول", "Dozentin für Anlagenintegrität"), bio: L("RBI, corrosion and inspection planning for pressure equipment.", "التفتيش القائم على المخاطر والتآكل وخطط فحص معدات الضغط.", "RBI, Korrosion und Prüfplanung für Druckgeräte.") },
      { id: "u-inst3", name: "Jonas Weber", role: "instructor", email: "jonas@ilearna.example", rating: 4.7, students: 940, introVideo: "intro-jonas.mp4 (placeholder)", title: L("Maintenance & Reliability Instructor", "محاضر الصيانة والموثوقية", "Dozent für Instandhaltung"), bio: L("RCM, rotating equipment and shutdown planning in cement and power.", "الصيانة المرتكزة على الموثوقية والمعدات الدوارة وتخطيط الإيقافات.", "RCM, rotierende Maschinen und Stillstandsplanung.") },
      { id: "u-cons1", name: "Dr. Ahmed Mesbah", role: "consultant", email: "consult@ilearna.example", rating: 4.9, students: 320, hourlyRateCents: 12000, introVideo: "intro-consult.mp4 (placeholder)", title: L("Senior Process Safety Consultant", "استشاري أول سلامة عمليات", "Senior-Berater Prozesssicherheit"), bio: L("HAZOP chairing, PSM audits and incident investigation.", "رئاسة جلسات HAZOP وتدقيق PSM والتحقيق في الحوادث.", "HAZOP-Leitung, PSM-Audits und Unfalluntersuchung.") },
      { id: "u-cons2", name: "Nadia Farouk", role: "consultant", email: "nadia@ilearna.example", rating: 4.8, students: 210, hourlyRateCents: 9000, introVideo: "intro-nadia.mp4 (placeholder)", title: L("HSE & Environment Consultant", "استشارية سلامة وبيئة", "HSE- & Umweltberaterin"), bio: L("Environmental compliance and safety management systems.", "الامتثال البيئي وأنظمة إدارة السلامة.", "Umwelt-Compliance und Sicherheitsmanagementsysteme.") },
    ],
    courses: [
      { id: "c-hazop1", kind: "recorded", serviceMode: "recorded", title: L("HAZOP 1 — Fundamentals", "HAZOP 1 — الأساسيات", "HAZOP 1 — Grundlagen"), description: L("Guidewords, nodes, deviations and team roles, with refinery case studies.", "الكلمات الإرشادية والعقد والانحرافات وأدوار الفريق مع حالات من مصافٍ.", "Leitwörter, Knoten, Abweichungen und Teamrollen mit Raffinerie-Fällen."), industryId: "oil-gas", fieldId: "process-safety", level: "basic", instructorId: "u-inst1", priceCents: 14900, discountPercent: 30, discountUntil: iso(6), hours: 8, topics: [], status: "approved", featured: true, rating: 4.9, students: 1240, sales: 1180, createdAt: iso(-40), providerIds: [] },
      { id: "c-hazop2", kind: "recorded", serviceMode: "recorded", title: L("HAZOP 2 — Advanced Studies & Revalidation", "HAZOP 2 — دراسات متقدمة وإعادة التحقق", "HAZOP 2 — Vertiefung & Revalidierung"), description: L("Complex nodes, human factors, revalidation and action tracking.", "عقد معقدة وعوامل بشرية وإعادة تحقق ومتابعة الإجراءات.", "Komplexe Knoten, Human Factors, Revalidierung und Maßnahmenverfolgung."), industryId: "petrochemical", fieldId: "process-safety", level: "advanced", instructorId: "u-inst1", priceCents: 19900, hours: 10, topics: [], status: "approved", featured: true, rating: 4.8, students: 760, sales: 720, createdAt: iso(-18), providerIds: [] },
      { id: "c-lopa", kind: "recorded", serviceMode: "recorded", title: L("LOPA & SIL in Practice", "LOPA وSIL عمليًا", "LOPA & SIL in der Praxis"), description: L("IPL credit, risk matrices and SIL verification worked examples.", "اعتماد طبقات الحماية ومصفوفات المخاطر وأمثلة تحقق SIL.", "IPL-Anrechnung, Risikomatrix und SIL-Nachweis mit Beispielen."), industryId: "oil-gas", fieldId: "process-safety", level: "expert", instructorId: "u-inst1", priceCents: 24900, hours: 12, topics: [], status: "approved", featured: false, rating: 4.9, students: 430, sales: 410, createdAt: iso(-9), providerIds: [] },
      { id: "c-rbi", kind: "recorded", serviceMode: "recorded", title: L("Risk-Based Inspection (RBI) Essentials", "أساسيات التفتيش القائم على المخاطر", "Risikobasierte Inspektion (RBI)"), description: L("Damage mechanisms, inspection planning and API 580/581 workflow.", "آليات التلف وتخطيط التفتيش وسير عمل API 580/581.", "Schadensmechanismen, Prüfplanung und API 580/581-Workflow."), industryId: "petrochemical", fieldId: "asset-integrity", level: "advanced", instructorId: "u-inst2", priceCents: 17900, discountPercent: 20, discountUntil: iso(4), hours: 9, topics: [], status: "approved", featured: true, rating: 4.8, students: 690, sales: 650, createdAt: iso(-25), providerIds: [] },
      { id: "c-hse-cement", kind: "recorded", serviceMode: "recorded", title: L("HSE for Cement Plants", "السلامة في مصانع الأسمنت", "HSE für Zementwerke"), description: L("Dust, kiln safety, confined space and contractor management.", "الغبار وسلامة الأفران والأماكن المغلقة وإدارة المقاولين.", "Staub, Ofensicherheit, enge Räume und Fremdfirmenmanagement."), industryId: "cement", fieldId: "hse", level: "basic", instructorId: "u-inst3", priceCents: 9900, freeUntil: iso(2), hours: 6, topics: [], status: "approved", featured: false, rating: 4.6, students: 980, sales: 300, createdAt: iso(-5), providerIds: [] },
      { id: "c-rcm", kind: "recorded", serviceMode: "recorded", title: L("Reliability-Centered Maintenance", "الصيانة المرتكزة على الموثوقية", "Zuverlässigkeitsorientierte Instandhaltung"), description: L("FMEA, criticality and maintenance strategy selection.", "تحليل أنماط الفشل والأهمية واختيار استراتيجية الصيانة.", "FMEA, Kritikalität und Auswahl der Instandhaltungsstrategie."), industryId: "power", fieldId: "maintenance", level: "advanced", instructorId: "u-inst3", priceCents: 15900, hours: 11, topics: [], status: "approved", featured: false, rating: 4.7, students: 540, sales: 505, createdAt: iso(-60), providerIds: [] },
      { id: "c-pending", kind: "recorded", serviceMode: "recorded", title: L("Incident Investigation Masterclass", "احتراف التحقيق في الحوادث", "Unfalluntersuchung Masterclass"), description: L("TapRooT-style causal analysis for process incidents (awaiting operation review).", "تحليل سببي على طريقة TapRooT لحوادث العمليات (بانتظار مراجعة العمليات).", "Kausalanalyse für Prozessvorfälle (wartet auf Prüfung)."), industryId: "oil-gas", fieldId: "hse", level: "expert", instructorId: "u-inst2", priceCents: 21900, hours: 7, topics: [], status: "pending", featured: false, rating: 0, students: 0, sales: 0, createdAt: iso(-1), providerIds: [] },
      // Live courses are designed by operation/admin: sub-topics with hours. Instructors select which they provide.
      { id: "live-hazop", kind: "live", serviceMode: "small_group", title: L("Live HAZOP Workshop (Small Group)", "ورشة HAZOP مباشرة (مجموعة صغيرة)", "Live-HAZOP-Workshop (Kleingruppe)"), description: L("Facilitated live HAZOP on a real P&ID. Book the full course or single topics — topic price follows its hours.", "جلسة HAZOP مباشرة على مخطط P&ID حقيقي. احجز الدورة كاملة أو مواضيع منفردة — سعر الموضوع حسب ساعاته.", "Moderierter Live-HAZOP an echtem P&ID. Ganzer Kurs oder Einzelthemen — Preis nach Stunden."), industryId: "oil-gas", fieldId: "process-safety", level: "advanced", instructorId: null, priceCents: 40000, hours: 10, status: "approved", featured: true, rating: 4.9, students: 210, sales: 195, createdAt: iso(-30), meetingLink: "https://meet.example.com/ilearna-hazop (managed by operation)", providerIds: ["u-inst1", "u-inst2"], topics: [
        { id: "t-nodes", title: L("Develop HAZOP Nodes", "تطوير عقد HAZOP", "HAZOP-Knoten entwickeln"), hours: 3 },
        { id: "t-guidewords", title: L("Guidewords & Deviations", "الكلمات الإرشادية والانحرافات", "Leitwörter & Abweichungen"), hours: 2 },
        { id: "t-safeguards", title: L("Safeguards & Recommendations", "وسائل الحماية والتوصيات", "Schutzmaßnahmen & Empfehlungen"), hours: 3 },
        { id: "t-report", title: L("HAZOP Report & Action Tracking", "تقرير HAZOP ومتابعة الإجراءات", "HAZOP-Bericht & Maßnahmen"), hours: 2 },
      ] },
      { id: "live-psm", kind: "live", serviceMode: "one_to_one", title: L("Live PSM Coaching (One-to-One)", "تدريب PSM مباشر (فردي)", "Live-PSM-Coaching (1:1)"), description: L("One-to-one process safety management coaching tailored to your plant.", "تدريب فردي على إدارة سلامة العمليات مصمم لمصنعك.", "1:1-Coaching zum Prozesssicherheitsmanagement für Ihre Anlage."), industryId: "petrochemical", fieldId: "process-safety", level: "expert", instructorId: null, priceCents: 60000, hours: 8, status: "approved", featured: false, rating: 4.8, students: 96, sales: 90, createdAt: iso(-12), meetingLink: "https://zoom.example.com/ilearna-psm (managed by operation)", providerIds: ["u-inst1"], topics: [
        { id: "t-psm-audit", title: L("PSM Audit Readiness", "الاستعداد لتدقيق PSM", "PSM-Audit-Bereitschaft"), hours: 4 },
        { id: "t-moc", title: L("Management of Change (MOC)", "إدارة التغيير", "Management of Change (MOC)"), hours: 4 },
      ] },
      { id: "live-kiln", kind: "live", serviceMode: "small_group", title: L("Live Cement Kiln Operations", "تشغيل فرن الأسمنت مباشرة", "Live Zementofen-Betrieb"), description: L("Kiln process, refractory and alternative fuels with plant data.", "عملية الفرن والحراريات والوقود البديل مع بيانات مصنع.", "Ofenprozess, Feuerfest und Ersatzbrennstoffe mit Anlagendaten."), industryId: "cement", fieldId: "operations", level: "basic", instructorId: null, priceCents: 32000, hours: 8, status: "approved", featured: true, rating: 4.7, students: 150, sales: 140, createdAt: iso(-7), meetingLink: "https://meet.example.com/ilearna-kiln (managed by operation)", providerIds: ["u-inst3"], topics: [
        { id: "t-kiln-process", title: L("Kiln Process & Burning Zone", "عملية الفرن ومنطقة الحرق", "Ofenprozess & Brennzone"), hours: 5 },
        { id: "t-alt-fuels", title: L("Alternative Fuels", "الوقود البديل", "Ersatzbrennstoffe"), hours: 3 },
      ] },
      { id: "live-integrity", kind: "live", serviceMode: "small_group", title: L("Live Asset Integrity Clinic", "عيادة سلامة الأصول مباشرة", "Live Anlagenintegrität-Klinik"), description: L("Bring your inspection findings; leave with a risk-ranked plan.", "احضر نتائج التفتيش وغادر بخطة مرتبة حسب المخاطر.", "Bringen Sie Prüfergebnisse mit; gehen Sie mit risikobasiertem Plan."), industryId: "water", fieldId: "asset-integrity", level: "advanced", instructorId: null, priceCents: 36000, hours: 6, status: "approved", featured: false, rating: 4.8, students: 84, sales: 80, createdAt: iso(-3), meetingLink: "https://meet.example.com/ilearna-integrity (managed by operation)", providerIds: ["u-inst2"], topics: [
        { id: "t-corrosion", title: L("Corrosion Circuits", "دوائر التآكل", "Korrosionskreise"), hours: 3 },
        { id: "t-inspection-plan", title: L("Inspection Planning", "تخطيط التفتيش", "Prüfplanung"), hours: 3 },
      ] },
    ],
    tracks: [
      { id: "track-ps", title: L("Process Safety Track", "مسار سلامة العمليات", "Prozesssicherheit-Track"), description: L("Basic → Advanced → Expert: HAZOP, live workshop, LOPA/SIL. Cheaper than booking each course alone.", "أساسي ← متقدم ← خبير: HAZOP وورشة مباشرة وLOPA/SIL. أرخص من حجز كل دورة منفردة.", "Basis → Fortgeschritten → Experte: HAZOP, Live-Workshop, LOPA/SIL. Günstiger als Einzelbuchungen."), industryId: "oil-gas", fieldId: "process-safety", priceCents: 69900, featured: true, rating: 4.9, students: 380, createdAt: iso(-35), instructorIds: ["u-inst1", "u-inst2"], levels: [
        { level: "basic", courseIds: ["c-hazop1"] }, { level: "advanced", courseIds: ["c-hazop2", "live-hazop"] }, { level: "expert", courseIds: ["c-lopa", "live-psm"] },
      ] },
      { id: "track-integrity", title: L("Asset Integrity Track", "مسار سلامة الأصول", "Anlagenintegrität-Track"), description: L("Two levels: RBI essentials, then the live integrity clinic.", "مستويان: أساسيات RBI ثم عيادة سلامة الأصول المباشرة.", "Zwei Stufen: RBI-Grundlagen, dann Live-Klinik."), industryId: "petrochemical", fieldId: "asset-integrity", priceCents: 44900, featured: true, rating: 4.8, students: 190, createdAt: iso(-20), instructorIds: ["u-inst2"], levels: [
        { level: "basic", courseIds: ["c-rbi"] }, { level: "advanced", courseIds: ["live-integrity"] },
      ] },
      { id: "track-cement", title: L("Cement Plant Excellence Track", "مسار تميز مصانع الأسمنت", "Zementwerk-Exzellenz-Track"), description: L("HSE basics, live kiln operations and reliability maintenance.", "أساسيات السلامة وتشغيل الفرن مباشرة وصيانة الموثوقية.", "HSE-Grundlagen, Live-Ofenbetrieb und Instandhaltung."), industryId: "cement", fieldId: "operations", priceCents: 49900, freeUntil: null, featured: false, rating: 4.7, students: 140, createdAt: iso(-8), instructorIds: ["u-inst3", "u-inst2"], levels: [
        { level: "basic", courseIds: ["c-hse-cement"] }, { level: "advanced", courseIds: ["live-kiln"] }, { level: "expert", courseIds: ["c-rcm"] },
      ] },
    ],
    enrollments: [
      { id: "e1", userId: "u-student", itemId: "c-hazop1", itemKind: "recorded", enrolledAt: iso(-20), accessUntil: null, paidCents: 10430, extensions: 0 },
      { id: "e2", userId: "u-student", itemId: "live-hazop", itemKind: "live", enrolledAt: iso(-120), completedAt: iso(-100), accessUntil: iso(-10), paidCents: 40000, extensions: 0 },
      { id: "e3", userId: "u-student2", itemId: "track-integrity", itemKind: "track", enrolledAt: iso(-15), accessUntil: iso(75), paidCents: 44900, extensions: 0 },
    ],
    cart: [], favorites: [{ id: "f1", userId: "u-student", targetId: "c-lopa", targetKind: "course" }],
    reviews: [
      { id: "r1", userId: "u-student2", targetId: "c-hazop1", rating: 5, text: "Node development finally clicks — excellent P&ID examples.", createdAt: iso(-6) },
      { id: "r2", userId: "u-student", targetId: "u-inst1", rating: 5, text: "Clear, plant-realistic teaching.", createdAt: iso(-4) },
    ],
    availability: [
      { id: "a1", userId: "u-inst1", day: "Monday", from: "18:00", to: "21:00", note: "HAZOP live" },
      { id: "a2", userId: "u-inst1", day: "Wednesday", from: "18:00", to: "20:00" },
      { id: "a3", userId: "u-inst2", day: "Tuesday", from: "17:00", to: "20:00", note: "Integrity clinic" },
      { id: "a4", userId: "u-inst3", day: "Saturday", from: "10:00", to: "14:00", note: "Kiln operations" },
      { id: "a5", userId: "u-cons1", day: "Thursday", from: "16:00", to: "19:00", note: "Consultations" },
      { id: "a6", userId: "u-cons2", day: "Sunday", from: "12:00", to: "15:00" },
    ],
    services: [
      { id: "s1", consultantId: "u-cons1", title: L("HAZOP Chairing & PSM Audit", "رئاسة HAZOP وتدقيق PSM", "HAZOP-Leitung & PSM-Audit"), description: L("Independent HAZOP chairing, PSM gap audit, incident investigation.", "رئاسة مستقلة لجلسات HAZOP وتدقيق فجوات PSM والتحقيق في الحوادث.", "Unabhängige HAZOP-Leitung, PSM-Gap-Audit, Unfalluntersuchung."), hourlyRateCents: 12000, status: "approved" },
      { id: "s2", consultantId: "u-cons2", title: L("HSE Management System Review", "مراجعة نظام إدارة السلامة", "HSE-Managementsystem-Review"), description: L("ISO 45001/14001 readiness and environmental compliance.", "جاهزية ISO 45001/14001 والامتثال البيئي.", "ISO 45001/14001-Bereitschaft und Umwelt-Compliance."), hourlyRateCents: 9000, status: "approved" },
    ],
    tickets: [
      { id: "tk1", requesterId: "u-student", consultantId: "u-cons1", serviceId: "s1", subject: "Review our HAZOP action close-out", status: "scheduled", scheduledAt: iso(3), hours: 2, createdAt: iso(-2), messages: [
        { id: "tm1", authorId: "u-student", text: "We have 14 overdue HAZOP actions; can you help prioritize?", createdAt: iso(-2) },
        { id: "tm2", authorId: "u-cons1", text: "Yes — please share the action register before Thursday.", createdAt: iso(-1) },
      ] },
    ],
    blogs: [
      { id: "b1", authorId: "u-inst1", title: L("Why HAZOP nodes fail: 5 field lessons", "لماذا تفشل عقد HAZOP: ٥ دروس ميدانية", "Warum HAZOP-Knoten scheitern: 5 Lektionen"), body: L("Nodes drawn around equipment instead of process intent hide deviations. Start from intent, then equipment…", "العقد المرسومة حول المعدات بدل قصد العملية تخفي الانحرافات. ابدأ من القصد ثم المعدات…", "Knoten um Ausrüstung statt Prozessabsicht verstecken Abweichungen…"), industryId: "oil-gas", fieldId: "process-safety", hidden: false, reactions: { "u-student": "like" }, createdAt: iso(-3), comments: [{ id: "bc1", authorId: "u-student", text: "The intent-first rule changed our last study.", createdAt: iso(-2) }] },
      { id: "b2", authorId: "u-inst2", title: L("RBI in a turnaround year", "التفتيش القائم على المخاطر في سنة إيقاف", "RBI im Stillstandsjahr"), body: L("How to sequence RBI reassessment so the turnaround scope stays honest…", "كيف ترتب إعادة تقييم RBI ليبقى نطاق الإيقاف صادقًا…", "So bleibt der Stillstandsumfang ehrlich…"), industryId: "petrochemical", fieldId: "asset-integrity", hidden: false, reactions: {}, createdAt: iso(-1), comments: [] },
      { id: "b3", authorId: "u-inst3", title: L("Alternative fuels without kiln upsets", "وقود بديل دون اضطراب الفرن", "Ersatzbrennstoffe ohne Ofenstörungen"), body: L("Feed-point discipline and chlorine bypass basics for cement kilns…", "انضباط نقطة التغذية وأساسيات تجاوز الكلور لأفران الأسمنت…", "Aufgabedisziplin und Chlor-Bypass-Grundlagen…"), industryId: "cement", fieldId: "operations", hidden: false, reactions: {}, createdAt: iso(-6), comments: [] },
    ],
    questions: [
      { id: "q1", authorId: "u-student", title: "How do you split a reactor + separator into HAZOP nodes?", body: "Our P&ID has recycle between reactor and separator. One node or two?", industryId: "oil-gas", fieldId: "process-safety", tags: ["hazop", "nodes"], votes: { "u-student2": 1, "u-inst1": 1 }, createdAt: iso(-2), answers: [
        { id: "qa1", authorId: "u-inst1", text: "Split by design intent: reaction node and separation node; treat recycle as its own deviation source.", votes: { "u-student": 1 }, createdAt: iso(-1) },
      ] },
      { id: "q2", authorId: "u-student2", title: "Confined-space rescue plan for a cement raw mill?", body: "What rescue equipment is realistic inside a raw mill during shutdown?", industryId: "cement", fieldId: "hse", tags: ["confined-space", "cement"], votes: { "u-student": 1 }, createdAt: iso(-4), answers: [] },
    ],
    banners: [
      { id: "bn1", title: L("Process Safety Track — enrolment open", "مسار سلامة العمليات — التسجيل مفتوح", "Prozesssicherheit-Track — Anmeldung offen"), targetId: "track-ps", active: true },
      { id: "bn2", title: L("HAZOP 1 — 30% discount this week", "HAZOP 1 — خصم ٣٠٪ هذا الأسبوع", "HAZOP 1 — 30 % Rabatt diese Woche"), targetId: "c-hazop1", active: true },
    ],
    notifications: [
      { id: "n1", userId: "u-student", text: L("Your live HAZOP access expired — a paid 3-month extension is available.", "انتهت صلاحية HAZOP المباشر — يتوفر تمديد مدفوع ٣ أشهر.", "Ihr Live-HAZOP-Zugang ist abgelaufen — 3-Monats-Verlängerung verfügbar."), read: false, createdAt: iso(-1) },
      { id: "n2", userId: "u-operation", text: L("New recorded course pending approval: Incident Investigation.", "دورة مسجلة جديدة بانتظار الاعتماد: التحقيق في الحوادث.", "Neuer Kurs wartet auf Freigabe: Unfalluntersuchung."), read: false, createdAt: iso(-1) },
    ],
    support: [
      { id: "sm1", threadId: "support-u-student", authorId: "u-student", text: "Can I extend my live course access?", createdAt: iso(-1) },
      { id: "sm2", threadId: "support-u-student", authorId: "u-operation", text: "Yes — 3-month paid extension from your dashboard (demo checkout).", createdAt: iso(-1) },
    ],
    campaigns: [{ id: "cmp1", subject: "New: Live Asset Integrity Clinic", segment: "asset-integrity-interested", audience: 128, status: "queued", createdAt: iso(-1) }],
    instructorRequests: [],
  };
}
