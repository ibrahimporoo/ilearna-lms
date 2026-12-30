import type { Lang, Localized } from "./types";
export const pick = (l: Localized, lang: Lang) => l[lang] ?? l.en;
export const detectLang = (): Lang => {
  if (typeof window === "undefined") return "en";
  const saved = window.localStorage.getItem("ilearna-lang");
  if (saved === "ar" || saved === "en" || saved === "de") return saved;
  const nav = (navigator.language || "en").slice(0, 2);
  return nav === "ar" || nav === "de" ? nav : "en";
};
const dict = {
  tagline: { en: "Optimize Your Learning & Lead Your Industry", ar: "طوّر تعلّمك وقُد صناعتك", de: "Optimieren Sie Ihr Lernen & führen Sie Ihre Branche" },
  sub: { en: "Recorded courses, live one-to-one & small-group sessions, and Basic→Expert tracks for Oil & Gas, Cement, Petrochemicals and more.", ar: "دورات مسجلة وجلسات مباشرة فردية وجماعية صغيرة ومسارات من الأساسي إلى الخبير للنفط والغاز والأسمنت والبتروكيماويات وغيرها.", de: "Aufgezeichnete Kurse, Live-1:1- & Kleingruppen-Sessions und Basis→Experte-Tracks für Öl & Gas, Zement, Petrochemie u. v. m." },
  home: { en: "Home", ar: "الرئيسية", de: "Start" }, catalog: { en: "Courses", ar: "الدورات", de: "Kurse" },
  tracks: { en: "Tracks", ar: "المسارات", de: "Tracks" }, live: { en: "Live Courses", ar: "دورات مباشرة", de: "Live-Kurse" },
  instructors: { en: "Instructors", ar: "المحاضرون", de: "Dozenten" }, blogs: { en: "Blogs", ar: "المدونة", de: "Blogs" },
  community: { en: "Community", ar: "المجتمع", de: "Community" }, dashboard: { en: "Dashboard", ar: "لوحة التحكم", de: "Dashboard" },
  cart: { en: "Cart", ar: "السلة", de: "Warenkorb" }, services: { en: "Our Services", ar: "خدماتنا", de: "Unsere Leistungen" },
  topInstructors: { en: "Top Instructors", ar: "أفضل المحاضرين", de: "Top-Dozenten" },
  topCourses: { en: "Top Courses", ar: "أفضل الدورات", de: "Top-Kurse" },
  newest: { en: "Newest Courses", ar: "أحدث الدورات", de: "Neueste Kurse" },
  popular: { en: "Popular Courses", ar: "الدورات الشائعة", de: "Beliebte Kurse" },
  newestBlogs: { en: "Newest Blogs", ar: "أحدث المقالات", de: "Neueste Blogs" },
  mainTracks: { en: "Main Tracks", ar: "المسارات الرئيسية", de: "Haupt-Tracks" },
  search: { en: "Search courses…", ar: "ابحث عن دورة…", de: "Kurse suchen…" },
  all: { en: "All", ar: "الكل", de: "Alle" }, industry: { en: "Industry", ar: "الصناعة", de: "Branche" },
  field: { en: "Field", ar: "المجال", de: "Fachgebiet" }, type: { en: "Type", ar: "النوع", de: "Typ" },
  cost: { en: "Cost", ar: "التكلفة", de: "Kosten" }, level: { en: "Level", ar: "المستوى", de: "Stufe" },
  free: { en: "Free", ar: "مجاني", de: "Kostenlos" }, paid: { en: "Paid", ar: "مدفوع", de: "Kostenpflichtig" },
  recorded: { en: "Recorded", ar: "مسجل", de: "Aufgezeichnet" }, liveLabel: { en: "Live", ar: "مباشر", de: "Live" },
  basic: { en: "Basic", ar: "أساسي", de: "Basis" }, advanced: { en: "Advanced", ar: "متقدم", de: "Fortgeschritten" }, expert: { en: "Expert", ar: "خبير", de: "Experte" },
  addCart: { en: "Add to cart", ar: "أضف للسلة", de: "In den Warenkorb" }, details: { en: "Details", ar: "التفاصيل", de: "Details" },
  hours: { en: "hours", ar: "ساعة", de: "Std." }, students: { en: "students", ar: "طالب", de: "Teilnehmer" },
  lifetime: { en: "Lifetime access", ar: "وصول مدى الحياة", de: "Lebenslanger Zugang" },
  threeMonths: { en: "Access: 3 months after completion (+ paid extension)", ar: "الوصول: ٣ أشهر بعد الإتمام (+ تمديد مدفوع)", de: "Zugang: 3 Monate nach Abschluss (+ kostenpflichtige Verlängerung)" },
  bookTopics: { en: "Book selected topics (price by hours)", ar: "احجز مواضيع مختارة (السعر حسب الساعات)", de: "Ausgewählte Themen buchen (Preis nach Stunden)" },
  demoCheckout: { en: "Demo checkout — no real payment. Production: Stripe Checkout (see README).", ar: "دفع تجريبي — لا دفع حقيقي. الإنتاج: Stripe Checkout (انظر README).", de: "Demo-Checkout — keine echte Zahlung. Produktion: Stripe Checkout (siehe README)." },
  checkout: { en: "Checkout (demo)", ar: "إتمام الشراء (تجريبي)", de: "Checkout (Demo)" },
  roleSwitcher: { en: "Demo role (API-enforced)", ar: "دور تجريبي (يُفرض عبر API)", de: "Demo-Rolle (API-erzwungen)" },
  about: { en: "About us", ar: "من نحن", de: "Über uns" }, contact: { en: "Contact us", ar: "اتصل بنا", de: "Kontakt" },
  privacy: { en: "Privacy policy", ar: "سياسة الخصوصية", de: "Datenschutz" }, terms: { en: "Terms & conditions", ar: "الشروط والأحكام", de: "AGB" },
  refund: { en: "Refund & cancellation", ar: "الاسترداد والإلغاء", de: "Rückerstattung & Storno" },
  becomeInstructor: { en: "Become an Instructor", ar: "كن محاضرًا", de: "Dozent werden" },
  favorites: { en: "Favorites", ar: "المفضلة", de: "Favoriten" }, reviews: { en: "Reviews", ar: "التقييمات", de: "Bewertungen" },
  notifications: { en: "Notifications", ar: "الإشعارات", de: "Benachrichtigungen" },
  support: { en: "Support chat", ar: "محادثة الدعم", de: "Support-Chat" },
  consultants: { en: "Consultants", ar: "الاستشاريون", de: "Berater" },
  askQuestion: { en: "Ask a question", ar: "اطرح سؤالًا", de: "Frage stellen" },
  writeBlog: { en: "Write a blog post", ar: "اكتب مقالًا", de: "Blogbeitrag schreiben" },
  loginToReact: { en: "Registered users can post, comment and react. Pick a demo role above to continue.", ar: "المسجلون فقط يمكنهم النشر والتعليق والتفاعل. اختر دورًا تجريبيًا بالأعلى للمتابعة.", de: "Registrierte Nutzer können posten, kommentieren und reagieren. Demo-Rolle oben wählen." },
} as const;
export type I18nKey = keyof typeof dict;
export const t = (key: I18nKey, lang: Lang) => dict[key][lang];
