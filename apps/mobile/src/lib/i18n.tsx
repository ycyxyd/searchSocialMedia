import { getLocales } from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { storage } from "./storage";

const en = {
  "tabs.search": "Search",
  "tabs.watchlist": "Watchlist",
  "tabs.settings": "Settings",

  "search.title": "Is your name still free?",
  "search.intro":
    "Check where a username, brand or project name is still available. Only availability is checked. No profile content is read or stored.",
  "search.placeholder": "Username",
  "search.button": "Check",
  "search.invalid": "Use 1 to 40 letters, numbers, dots, hyphens or underscores.",
  "search.excluded": "The owner of this name asked us not to check it.",
  "search.checking": "Checking {done} of {total} sites",
  "search.stop": "Stop",
  "search.popular": "Popular platforms",
  "search.all": "All {count} sites",
  "search.summary": "{available} available, {taken} taken, {uncertain} unclear",
  "status.available": "Available",
  "status.taken": "Taken",
  "status.uncertain": "Unclear",
  "status.invalid": "Not allowed",
  "search.uncertainHint":
    "These sites blocked the check or answer the same for every name. Open the site to see for yourself.",
  "search.showUnclear": "Show {count} unclear",
  "search.hideUnclear": "Hide unclear",
  "search.fullCta": "Check all {count} sites",
  "search.watchAd": "Watch a short ad to check all {count} sites for this name",
  "search.adLoading": "Loading ad...",
  "search.fallback": "No ad is available right now. Full scans left today without an ad: {left}.",
  "search.limit": "Today's free full scans are used up. Pro has unlimited full scans.",
  "search.getPro": "Get Pro",
  "search.signUp": "Sign up",
  "search.open": "Open",
  "search.domains": "Domains",
  "search.trademarks": "Trademarks",
  "search.trademarksHint": "Before you build a brand, check the official trademark registers.",
  "search.ideas": "Name ideas",
  "search.ideasHint": "Tap an idea to check it.",
  "search.watch": "Add to watchlist",
  "search.watching": "In watchlist",
  "search.share": "Share",
  "search.copy": "Copy",
  "search.copied": "Copied",
  "search.disclaimer": "Automatic checks can be wrong. Confirm on the site before you rely on a result.",
  "search.filterAll": "All",

  "cat.social": "Social",
  "cat.video": "Video",
  "cat.music": "Music",
  "cat.dev": "Developer",
  "cat.creative": "Creative",
  "cat.gaming": "Gaming",
  "cat.business": "Business",
  "cat.writing": "Writing",
  "cat.other": "Other",

  "watch.title": "Watchlist",
  "watch.empty": "Save names here and recheck them whenever you like.",
  "watch.recheck": "Recheck all",
  "watch.checked": "Checked {date}",
  "watch.never": "Not checked yet",
  "watch.counts": "{available} available, {taken} taken",
  "watch.limit": "Free plan: up to {n} names. Pro: unlimited.",
  "watch.remove": "Remove",

  "pro.title": "Pro",
  "pro.subtitle": "For creators and brands who check names often.",
  "pro.f1": "No ads",
  "pro.f2": "Every check covers all sites",
  "pro.f3": "Unlimited watchlist",
  "pro.f4": "Share and export results",
  "pro.subscribe": "Subscribe",
  "pro.restore": "Restore purchases",
  "pro.manage": "Manage subscription",
  "pro.active": "Pro is active. Thank you!",
  "pro.unavailable": "Purchases are not available in this build.",
  "pro.loading": "Loading plans...",
  "pro.error": "The purchase could not be completed. Please try again.",
  "pro.restored": "Your purchases have been restored.",
  "pro.nothing": "No previous purchase was found.",
  "pro.legal":
    "Payment is charged to your store account. The subscription renews automatically unless you cancel at least 24 hours before the end of the period. Manage or cancel it in your store account settings.",
  "pro.perMonth": "{price} / month",
  "pro.perYear": "{price} / year",

  "settings.title": "Settings",
  "settings.language": "Language",
  "settings.system": "System",
  "settings.privacyChoices": "Privacy choices for ads",
  "settings.privacy": "Privacy policy",
  "settings.terms": "Terms of use",
  "settings.imprint": "Legal notice",
  "settings.licenses": "Open source licenses",
  "settings.optOut": "Exclude my username",
  "settings.optOutBody":
    "Own a username and want it excluded from checks? Send us the name and a link that shows it is yours.",
  "settings.contact": "Contact",
  "settings.deleteData": "Delete data on this device",
  "settings.deleteConfirm": "Your watchlist and settings on this device will be deleted.",
  "settings.deleted": "Deleted.",
  "settings.version": "Version {v}. Site rules {r} ({n} sites).",
  "settings.cancel": "Cancel",
  "settings.delete": "Delete",

  "search.export": "Export CSV",
  "search.proFeature": "Sharing and export are part of Pro.",
  "search.free": "Free",
  "search.registered": "Registered",

  "account.title": "Account",
  "account.intro": "Optional. Use the same account as on the website, so your Pro membership works on both.",
  "account.email": "Email",
  "account.password": "Password",
  "account.passwordHint": "At least 8 characters including a number.",
  "account.login": "Log in",
  "account.signup": "Create account",
  "account.toSignup": "No account yet? Create one",
  "account.toLogin": "Already have an account? Log in",
  "account.signupDone": "Almost done. Open the link in the email we sent you, then log in here.",
  "account.invalid": "Email or password is wrong, or the email address is not confirmed yet.",
  "account.invalidSignup": "Please check the email address and use a password with at least 8 characters including a number.",
  "account.network": "No connection to the server. Please try again.",
  "account.forgot": "Forgot your password? Reset it on the website.",
  "account.signedIn": "Signed in as {email}",
  "account.member": "Pro membership active",
  "account.logout": "Log out",
  "account.delete": "Delete account",
  "account.deleteConfirm": "Your account and the data stored with it will be deleted. A subscription bought in the App Store or Google Play must be cancelled there.",
  "account.deleted": "Your account has been deleted.",
  "settings.account": "Account",
  "settings.notSignedIn": "Not signed in",
  "settings.pro": "Pro",

  "common.error": "Something went wrong. Please try again.",
  "common.ok": "OK",
} as const;

export type MessageKey = keyof typeof en;
type Dict = Record<MessageKey, string>;

const de: Dict = {
  "tabs.search": "Suche",
  "tabs.watchlist": "Merkliste",
  "tabs.settings": "Einstellungen",

  "search.title": "Ist dein Name noch frei?",
  "search.intro":
    "Prüfe, wo ein Benutzername, eine Marke oder ein Projektname noch frei ist. Geprüft wird nur die Verfügbarkeit. Profilinhalte werden weder gelesen noch gespeichert.",
  "search.placeholder": "Benutzername",
  "search.button": "Prüfen",
  "search.invalid": "Erlaubt sind 1 bis 40 Buchstaben, Ziffern, Punkte, Bindestriche oder Unterstriche.",
  "search.excluded": "Der Inhaber dieses Namens hat uns gebeten, ihn nicht zu prüfen.",
  "search.checking": "{done} von {total} Seiten geprüft",
  "search.stop": "Stopp",
  "search.popular": "Beliebte Plattformen",
  "search.all": "Alle {count} Seiten",
  "search.summary": "{available} frei, {taken} vergeben, {uncertain} unklar",
  "status.available": "Frei",
  "status.taken": "Vergeben",
  "status.uncertain": "Unklar",
  "status.invalid": "Nicht erlaubt",
  "search.uncertainHint":
    "Diese Seiten haben die Prüfung blockiert oder antworten bei jedem Namen gleich. Öffne die Seite, um selbst nachzusehen.",
  "search.showUnclear": "{count} unklare anzeigen",
  "search.hideUnclear": "Unklare ausblenden",
  "search.fullCta": "Alle {count} Seiten prüfen",
  "search.watchAd": "Kurze Werbung ansehen und alle {count} Seiten für diesen Namen prüfen",
  "search.adLoading": "Werbung wird geladen...",
  "search.fallback": "Gerade ist keine Werbung verfügbar. Vollständige Prüfungen ohne Werbung heute noch: {left}.",
  "search.limit": "Die kostenlosen vollständigen Prüfungen für heute sind aufgebraucht. Mit Pro sind sie unbegrenzt.",
  "search.getPro": "Pro holen",
  "search.signUp": "Registrieren",
  "search.open": "Öffnen",
  "search.domains": "Domains",
  "search.trademarks": "Marken",
  "search.trademarksHint": "Bevor du eine Marke aufbaust, prüfe die amtlichen Markenregister.",
  "search.ideas": "Namensideen",
  "search.ideasHint": "Tippe auf eine Idee, um sie zu prüfen.",
  "search.watch": "Zur Merkliste",
  "search.watching": "Auf der Merkliste",
  "search.share": "Teilen",
  "search.copy": "Kopieren",
  "search.copied": "Kopiert",
  "search.disclaimer":
    "Automatische Prüfungen können falsch sein. Prüfe das Ergebnis auf der Seite, bevor du dich darauf verlässt.",
  "search.filterAll": "Alle",

  "cat.social": "Social Media",
  "cat.video": "Video",
  "cat.music": "Musik",
  "cat.dev": "Entwickler",
  "cat.creative": "Kreativ",
  "cat.gaming": "Gaming",
  "cat.business": "Business",
  "cat.writing": "Schreiben",
  "cat.other": "Sonstige",

  "watch.title": "Merkliste",
  "watch.empty": "Speichere Namen hier und prüfe sie jederzeit erneut.",
  "watch.recheck": "Alle erneut prüfen",
  "watch.checked": "Geprüft am {date}",
  "watch.never": "Noch nicht geprüft",
  "watch.counts": "{available} frei, {taken} vergeben",
  "watch.limit": "Kostenlos: bis zu {n} Namen. Pro: unbegrenzt.",
  "watch.remove": "Entfernen",

  "pro.title": "Pro",
  "pro.subtitle": "Für Creator und Marken, die oft Namen prüfen.",
  "pro.f1": "Keine Werbung",
  "pro.f2": "Jede Prüfung umfasst alle Seiten",
  "pro.f3": "Unbegrenzte Merkliste",
  "pro.f4": "Ergebnisse teilen und exportieren",
  "pro.subscribe": "Abonnieren",
  "pro.restore": "Käufe wiederherstellen",
  "pro.manage": "Abo verwalten",
  "pro.active": "Pro ist aktiv. Danke!",
  "pro.unavailable": "Käufe sind in dieser Version nicht verfügbar.",
  "pro.loading": "Tarife werden geladen...",
  "pro.error": "Der Kauf konnte nicht abgeschlossen werden. Bitte versuche es erneut.",
  "pro.restored": "Deine Käufe wurden wiederhergestellt.",
  "pro.nothing": "Es wurde kein früherer Kauf gefunden.",
  "pro.legal":
    "Die Zahlung erfolgt über dein Store-Konto. Das Abo verlängert sich automatisch, wenn du es nicht mindestens 24 Stunden vor Ende des Zeitraums kündigst. Verwalten oder kündigen kannst du es in den Einstellungen deines Store-Kontos.",
  "pro.perMonth": "{price} / Monat",
  "pro.perYear": "{price} / Jahr",

  "settings.title": "Einstellungen",
  "settings.language": "Sprache",
  "settings.system": "System",
  "settings.privacyChoices": "Datenschutzoptionen für Werbung",
  "settings.privacy": "Datenschutzerklärung",
  "settings.terms": "Nutzungsbedingungen",
  "settings.imprint": "Impressum",
  "settings.licenses": "Open-Source-Lizenzen",
  "settings.optOut": "Meinen Benutzernamen ausschließen",
  "settings.optOutBody":
    "Dir gehört ein Benutzername und er soll nicht geprüft werden? Schick uns den Namen und einen Link, der zeigt, dass er dir gehört.",
  "settings.contact": "Kontakt",
  "settings.deleteData": "Daten auf diesem Gerät löschen",
  "settings.deleteConfirm": "Deine Merkliste und Einstellungen auf diesem Gerät werden gelöscht.",
  "settings.deleted": "Gelöscht.",
  "settings.version": "Version {v}. Seitenregeln {r} ({n} Seiten).",
  "settings.cancel": "Abbrechen",
  "settings.delete": "Löschen",

  "search.export": "CSV exportieren",
  "search.proFeature": "Teilen und Export sind Teil von Pro.",
  "search.free": "Frei",
  "search.registered": "Registriert",

  "account.title": "Konto",
  "account.intro": "Optional. Nutze dasselbe Konto wie auf der Website, dann gilt deine Pro-Mitgliedschaft überall.",
  "account.email": "E-Mail",
  "account.password": "Passwort",
  "account.passwordHint": "Mindestens 8 Zeichen, darunter eine Ziffer.",
  "account.login": "Anmelden",
  "account.signup": "Konto erstellen",
  "account.toSignup": "Noch kein Konto? Jetzt erstellen",
  "account.toLogin": "Schon ein Konto? Anmelden",
  "account.signupDone": "Fast geschafft. Öffne den Link in der E-Mail, die wir dir geschickt haben, und melde dich dann hier an.",
  "account.invalid": "E-Mail oder Passwort ist falsch, oder die E-Mail-Adresse ist noch nicht bestätigt.",
  "account.invalidSignup": "Bitte prüfe die E-Mail-Adresse und nutze ein Passwort mit mindestens 8 Zeichen und einer Ziffer.",
  "account.network": "Keine Verbindung zum Server. Bitte versuche es erneut.",
  "account.forgot": "Passwort vergessen? Setze es auf der Website zurück.",
  "account.signedIn": "Angemeldet als {email}",
  "account.member": "Pro-Mitgliedschaft aktiv",
  "account.logout": "Abmelden",
  "account.delete": "Konto löschen",
  "account.deleteConfirm": "Dein Konto und die dazu gespeicherten Daten werden gelöscht. Ein im App Store oder bei Google Play gekauftes Abo musst du dort kündigen.",
  "account.deleted": "Dein Konto wurde gelöscht.",
  "settings.account": "Konto",
  "settings.notSignedIn": "Nicht angemeldet",
  "settings.pro": "Pro",

  "common.error": "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
  "common.ok": "OK",
};

const zh: Dict = {
  "tabs.search": "查询",
  "tabs.watchlist": "收藏",
  "tabs.settings": "设置",

  "search.title": "你的名字还能注册吗？",
  "search.intro": "查一查用户名、品牌名或项目名在哪些网站还能注册。只检查是否可用，不读取也不保存任何主页内容。",
  "search.placeholder": "用户名",
  "search.button": "查询",
  "search.invalid": "请输入 1 到 40 个字母、数字、点、连字符或下划线。",
  "search.excluded": "该名称的所有者已要求不对其进行查询。",
  "search.checking": "已查询 {done} / {total} 个网站",
  "search.stop": "停止",
  "search.popular": "热门平台",
  "search.all": "全部 {count} 个网站",
  "search.summary": "{available} 个可用，{taken} 个已占用，{uncertain} 个不确定",
  "status.available": "可用",
  "status.taken": "已占用",
  "status.uncertain": "不确定",
  "status.invalid": "格式不符",
  "search.uncertainHint": "这些网站拦截了查询，或对任何名称都返回相同结果。可以打开网站自行确认。",
  "search.showUnclear": "显示 {count} 个不确定结果",
  "search.hideUnclear": "隐藏不确定结果",
  "search.fullCta": "查询全部 {count} 个网站",
  "search.watchAd": "观看一段短广告，为这个名称查询全部 {count} 个网站",
  "search.adLoading": "广告加载中...",
  "search.fallback": "暂时没有可播放的广告。今天还可免广告完整查询 {left} 次。",
  "search.limit": "今天的免费完整查询已用完。Pro 会员可无限次完整查询。",
  "search.getPro": "开通 Pro",
  "search.signUp": "去注册",
  "search.open": "打开",
  "search.domains": "域名",
  "search.trademarks": "商标",
  "search.trademarksHint": "打造品牌前，请先在官方商标数据库中查询。",
  "search.ideas": "名称灵感",
  "search.ideasHint": "点击一个灵感即可查询。",
  "search.watch": "加入收藏",
  "search.watching": "已收藏",
  "search.share": "分享",
  "search.copy": "复制",
  "search.copied": "已复制",
  "search.disclaimer": "自动查询可能出错。请在相应网站上确认后再依赖结果。",
  "search.filterAll": "全部",

  "cat.social": "社交",
  "cat.video": "视频",
  "cat.music": "音乐",
  "cat.dev": "开发者",
  "cat.creative": "创意",
  "cat.gaming": "游戏",
  "cat.business": "商业",
  "cat.writing": "写作",
  "cat.other": "其他",

  "watch.title": "收藏",
  "watch.empty": "把名称收藏在这里，随时可以重新查询。",
  "watch.recheck": "全部重新查询",
  "watch.checked": "查询于 {date}",
  "watch.never": "尚未查询",
  "watch.counts": "{available} 个可用，{taken} 个已占用",
  "watch.limit": "免费版最多 {n} 个名称，Pro 不限数量。",
  "watch.remove": "移除",

  "pro.title": "Pro",
  "pro.subtitle": "适合经常查询名称的创作者和品牌。",
  "pro.f1": "无广告",
  "pro.f2": "每次查询覆盖全部网站",
  "pro.f3": "收藏不限数量",
  "pro.f4": "分享和导出结果",
  "pro.subscribe": "订阅",
  "pro.restore": "恢复购买",
  "pro.manage": "管理订阅",
  "pro.active": "Pro 已开通，谢谢支持！",
  "pro.unavailable": "此版本暂不支持购买。",
  "pro.loading": "正在加载套餐...",
  "pro.error": "购买未能完成，请重试。",
  "pro.restored": "已恢复你的购买。",
  "pro.nothing": "没有找到以前的购买记录。",
  "pro.legal":
    "费用从你的商店账户扣除。订阅会自动续期，除非在当期结束前至少 24 小时取消。可在商店账户设置中管理或取消订阅。",
  "pro.perMonth": "{price} / 月",
  "pro.perYear": "{price} / 年",

  "settings.title": "设置",
  "settings.language": "语言",
  "settings.system": "跟随系统",
  "settings.privacyChoices": "广告隐私选项",
  "settings.privacy": "隐私政策",
  "settings.terms": "使用条款",
  "settings.imprint": "法律信息（Impressum）",
  "settings.licenses": "开源许可",
  "settings.optOut": "排除我的用户名",
  "settings.optOutBody": "你拥有某个用户名并希望它不被查询？请把名称和能证明归你所有的链接发给我们。",
  "settings.contact": "联系我们",
  "settings.deleteData": "删除本机数据",
  "settings.deleteConfirm": "将删除本机上的收藏和设置。",
  "settings.deleted": "已删除。",
  "settings.version": "版本 {v}。网站规则 {r}（{n} 个网站）。",
  "settings.cancel": "取消",
  "settings.delete": "删除",

  "search.export": "导出 CSV",
  "search.proFeature": "分享和导出是 Pro 功能。",
  "search.free": "未注册",
  "search.registered": "已注册",

  "account.title": "账号",
  "account.intro": "可选。使用与网站相同的账号，Pro 会员在网站和 App 中同时有效。",
  "account.email": "邮箱",
  "account.password": "密码",
  "account.passwordHint": "至少 8 个字符，并包含数字。",
  "account.login": "登录",
  "account.signup": "注册账号",
  "account.toSignup": "还没有账号？立即注册",
  "account.toLogin": "已有账号？登录",
  "account.signupDone": "还差一步。请打开我们发送到你邮箱的链接，然后回到这里登录。",
  "account.invalid": "邮箱或密码错误，或邮箱尚未验证。",
  "account.invalidSignup": "请检查邮箱地址，并使用至少 8 个字符且包含数字的密码。",
  "account.network": "无法连接服务器，请重试。",
  "account.forgot": "忘记密码？请在网站上重置。",
  "account.signedIn": "已登录：{email}",
  "account.member": "Pro 会员已生效",
  "account.logout": "退出登录",
  "account.delete": "删除账号",
  "account.deleteConfirm": "你的账号及相关数据将被删除。在 App Store 或 Google Play 购买的订阅需要在对应商店中取消。",
  "account.deleted": "账号已删除。",
  "settings.account": "账号",
  "settings.notSignedIn": "未登录",
  "settings.pro": "Pro",

  "common.error": "出了点问题，请重试。",
  "common.ok": "好",
};

export const LANGUAGES = { en, de, zh } as const;
export type Language = keyof typeof LANGUAGES;

export function systemLanguage(): Language {
  for (const loc of getLocales()) {
    const code = loc.languageCode ?? "";
    if (code === "zh") return "zh";
    if (code === "de") return "de";
    if (code === "en") return "en";
  }
  return "en";
}

export function translate(lang: Language, key: MessageKey, vars?: Record<string, string | number>): string {
  let s: string = LANGUAGES[lang][key] ?? en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

interface I18nValue {
  lang: Language;
  /** null = follow the system language */
  override: Language | null;
  setOverride: (lang: Language | null) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [override, setOverrideState] = useState<Language | null>(null);
  useEffect(() => {
    storage.getLanguage().then((l) => {
      if (l === "en" || l === "de" || l === "zh") setOverrideState(l);
    });
  }, []);
  const lang = override ?? systemLanguage();
  const setOverride = useCallback((l: Language | null) => {
    setOverrideState(l);
    void storage.setLanguage(l);
  }, []);
  const t = useCallback((key: MessageKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  const value = useMemo(() => ({ lang, override, setOverride, t }), [lang, override, setOverride, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside I18nProvider");
  return ctx;
}
