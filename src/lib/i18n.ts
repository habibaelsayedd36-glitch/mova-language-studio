export type UiLocale = "en" | "ar" | "es" | "fr";

type Dict = Record<string, string>;

const en: Dict = {
  "nav.learn": "Learn",
  "nav.practice": "Practice",
  "nav.progress": "Progress",
  "nav.home": "Home",
  "nav.programs": "Programs",
  "nav.tutor": "AI Tutor",
  "nav.conversation": "Conversation",
  "nav.pronunciation": "Pronunciation",
  "nav.listening": "Listening",
  "nav.vocabulary": "Vocabulary",
  "nav.grammar": "Grammar",
  "nav.challenges": "Challenges",
  "nav.achievements": "Achievements",
  "nav.leaderboard": "Leaderboard",
  "nav.stats": "Statistics",
  "nav.characters": "Character Studio",
  "nav.profile": "Profile",
  "nav.settings": "Settings",
  "nav.help": "Help Center",
  "nav.notifications": "Notifications",
  "nav.plan": "Plan & access",
  "nav.admin": "Admin",
  "home.greeting": "Welcome back",
  "home.continue": "Continue learning",
  "home.goal": "Daily goal",
  "home.streak": "day streak",
  "home.xp": "XP",
  "home.weekly": "This week",
  "home.recommended": "Recommended for you",
  "home.challenge": "Daily challenge",
  "common.start": "Start",
  "common.continue": "Continue",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.loading": "Loading",
  "common.minutes": "min",
  "common.level": "Level",
  "common.all": "All",
  "common.free": "Free",
  "common.logout": "Log out",
};

const ar: Dict = {
  "nav.learn": "تعلّم",
  "nav.practice": "تدرّب",
  "nav.progress": "تقدّمك",
  "nav.home": "الرئيسية",
  "nav.programs": "البرامج",
  "nav.tutor": "المعلّم الذكي",
  "nav.conversation": "المحادثة",
  "nav.pronunciation": "النطق",
  "nav.listening": "الاستماع",
  "nav.vocabulary": "المفردات",
  "nav.grammar": "القواعد",
  "nav.challenges": "التحديات",
  "nav.achievements": "الإنجازات",
  "nav.leaderboard": "المتصدرون",
  "nav.stats": "الإحصاءات",
  "nav.characters": "استوديو الشخصيات",
  "nav.profile": "الملف الشخصي",
  "nav.settings": "الإعدادات",
  "nav.help": "مركز المساعدة",
  "nav.notifications": "الإشعارات",
  "nav.plan": "الخطة والوصول",
  "nav.admin": "الإدارة",
  "home.greeting": "مرحباً بعودتك",
  "home.continue": "تابع التعلّم",
  "home.goal": "هدفك اليومي",
  "home.streak": "يوم متتالي",
  "home.xp": "نقطة",
  "home.weekly": "هذا الأسبوع",
  "home.recommended": "مقترح لك",
  "home.challenge": "تحدي اليوم",
  "common.start": "ابدأ",
  "common.continue": "متابعة",
  "common.save": "حفظ",
  "common.cancel": "إلغاء",
  "common.loading": "جار التحميل",
  "common.minutes": "دقيقة",
  "common.level": "المستوى",
  "common.all": "الكل",
  "common.free": "مجاني",
  "common.logout": "تسجيل الخروج",
};

const es: Dict = {
  "nav.learn": "Aprender",
  "nav.practice": "Practicar",
  "nav.progress": "Progreso",
  "nav.home": "Inicio",
  "nav.programs": "Programas",
  "nav.tutor": "Tutor IA",
  "nav.conversation": "Conversación",
  "nav.pronunciation": "Pronunciación",
  "nav.listening": "Comprensión",
  "nav.vocabulary": "Vocabulario",
  "nav.grammar": "Gramática",
  "nav.challenges": "Retos",
  "nav.achievements": "Logros",
  "nav.leaderboard": "Clasificación",
  "nav.stats": "Estadísticas",
  "nav.characters": "Estudio de personajes",
  "nav.profile": "Perfil",
  "nav.settings": "Ajustes",
  "nav.help": "Ayuda",
  "nav.notifications": "Notificaciones",
  "nav.plan": "Plan y acceso",
  "nav.admin": "Admin",
  "home.greeting": "Bienvenido de nuevo",
  "home.continue": "Seguir aprendiendo",
  "home.goal": "Meta diaria",
  "home.streak": "días seguidos",
  "home.xp": "XP",
  "home.weekly": "Esta semana",
  "home.recommended": "Recomendado",
  "home.challenge": "Reto diario",
  "common.start": "Empezar",
  "common.continue": "Continuar",
  "common.save": "Guardar",
  "common.cancel": "Cancelar",
  "common.loading": "Cargando",
  "common.minutes": "min",
  "common.level": "Nivel",
  "common.all": "Todo",
  "common.free": "Gratis",
  "common.logout": "Salir",
};

const fr: Dict = {
  "nav.learn": "Apprendre",
  "nav.practice": "Pratiquer",
  "nav.progress": "Progrès",
  "nav.home": "Accueil",
  "nav.programs": "Programmes",
  "nav.tutor": "Tuteur IA",
  "nav.conversation": "Conversation",
  "nav.pronunciation": "Prononciation",
  "nav.listening": "Écoute",
  "nav.vocabulary": "Vocabulaire",
  "nav.grammar": "Grammaire",
  "nav.challenges": "Défis",
  "nav.achievements": "Réussites",
  "nav.leaderboard": "Classement",
  "nav.stats": "Statistiques",
  "nav.characters": "Studio des personnages",
  "nav.profile": "Profil",
  "nav.settings": "Paramètres",
  "nav.help": "Aide",
  "nav.notifications": "Notifications",
  "nav.plan": "Offre & accès",
  "nav.admin": "Admin",
  "home.greeting": "Bon retour",
  "home.continue": "Continuer",
  "home.goal": "Objectif du jour",
  "home.streak": "jours d'affilée",
  "home.xp": "XP",
  "home.weekly": "Cette semaine",
  "home.recommended": "Recommandé",
  "home.challenge": "Défi du jour",
  "common.start": "Commencer",
  "common.continue": "Continuer",
  "common.save": "Enregistrer",
  "common.cancel": "Annuler",
  "common.loading": "Chargement",
  "common.minutes": "min",
  "common.level": "Niveau",
  "common.all": "Tout",
  "common.free": "Gratuit",
  "common.logout": "Déconnexion",
};

const dictionaries: Record<UiLocale, Dict> = { en, ar, es, fr };

export const uiLocales: { code: UiLocale; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "es", label: "Español", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
];

export function normalizeLocale(locale: string | null | undefined): UiLocale {
  if (locale && locale in dictionaries) return locale as UiLocale;
  return "en";
}

export function dirFor(locale: UiLocale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function translator(locale: string | null | undefined) {
  const normalized = normalizeLocale(locale);
  const dict = dictionaries[normalized];
  return (key: string): string => dict[key] ?? en[key] ?? key;
}

export function formatNumber(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return String(value);
  }
}

export function formatDate(value: Date | string, locale: string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
