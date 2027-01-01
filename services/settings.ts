import { DEFAULT_HOME_VIEW, HOME_VIEWS, type HomeViewId } from '@/constants/homeViews';
import { PRAYER_ORDER, type PrayerKey } from '@/constants/prayers';
import { ADHAN_SOUNDS, ALERT_SOUNDS, type AdhanSoundId, type AlertSoundId, type UnifiedSoundId } from '@/constants/sounds';
import { ACCENTS, FONT_SCALES, THEME_OPTIONS, type AccentId, type AppThemeId, type FontScaleId } from '@/constants/theme';
import type { Hoca } from '@/data/namaz';
import type { UserLocation } from './locationService';

/** ezan = seçili ezan MP3'ü · sessiz = ses yok (titreşim ayarına uyar) · gorsel = ses ve titreşim yok, sadece bildirim */
export type NotifMode = 'ezan' | 'bildirim' | 'sessiz' | 'gorsel';
export type BundledSoundId = Exclude<AdhanSoundId, 'custom'>;
export type PrayerSoundId = UnifiedSoundId;

/** Tek bir vaktin bildirim ayarı */
export interface PrayerNotif {
  enabled: boolean;
  mode: NotifMode;
  /** 'varsayilan' = "Ezan Sesi" bölümündeki genel seçim */
  sound: PrayerSoundId | 'varsayilan';
  /** @deprecated Eski sürüm ayarlarını taşımak için tutulur; ortak ses alanı kullanılır. */
  notificationSound?: AlertSoundId | 'varsayilan';
  /** Tam vaktinde bildirim / ezan */
  atTime: boolean;
  /** Vakitten önce uyarı */
  preAlert: boolean;
  /** Uyarının vakitten kaç dakika önce geleceği */
  preAlertMin: PreAlertMin;
  vibrate: boolean;
}

/** Vakit öncesi uyarı seçenekleri (dk) */
export const PRE_ALERT_MINUTES = [5, 10, 15, 30] as const;
export type PreAlertMin = (typeof PRE_ALERT_MINUTES)[number];

export type PrayerNotifs = Record<PrayerKey, PrayerNotif>;

export type WidgetLook = 'tema' | 'cam' | 'gece' | 'siyah' | 'zumrut' | 'turkuaz' | 'kehribar' | 'gul' | 'mor' | 'krem' | 'inci';
const WIDGET_LOOK_IDS: WidgetLook[] = ['tema', 'cam', 'gece', 'siyah', 'zumrut', 'turkuaz', 'kehribar', 'gul', 'mor', 'krem', 'inci'];
/** Bildirim kartı stilleri (NurPrayerNotification.java aynı adları okur) */
export const STICKY_STYLES = [
  { id: 'detailed', label: 'Cam', hint: 'Geri sayım ve günün altı vakti' },
  { id: 'sky', label: 'Gökyüzü', hint: 'Vaktin göğü, cami ve altı vakit' },
  { id: 'ring', label: 'Halka', hint: 'Vakit yaklaştıkça dolan halka' },
  { id: 'spiritual', label: 'Ayetli', hint: 'Vakitlerin altında günün ayeti' },
  { id: 'compact', label: 'Sade', hint: 'Yalnızca sıradaki vakit' },
] as const;
export type StickyBarStyle = (typeof STICKY_STYLES)[number]['id'];

/** Ana ekran widget'ı görünümü (ayarlar uygulamada kalıcıdır, widget'a "nur.widget" verisiyle iletilir) */
export interface WidgetSettings {
  /** Zemin; tema = uygulamanın teması */
  look: WidgetLook;
  /** 0 (tam saydam) – 100 (opak) */
  opacity: number;
  textScale: FontScaleId;
  showCountdown: boolean;
}

/** Ana ekranda gösterilebilen bölümler, ekrandaki sırayla */
export const HOME_SECTIONS = [
  { id: 'kisayol', label: 'Kısayollar', hint: 'Kıble, abdest, zikir, takvim, ezan, bildirim ve daha fazlası' },
  { id: 'bugun', label: 'Bugün', hint: 'Namaz takibi ve günlük ilerleme' },
  { id: 'gunun', label: 'Günün köşesi', hint: 'Ayet, dua, hadis ve günün ismi' },
  { id: 'taha', label: 'Vaktin ışığı', hint: 'Tâhâ suresinden vaktin durağı' },
  { id: 'hedef', label: 'Küçük hedef', hint: 'Namaza yeni başlayanlar için' },
  { id: 'kart', label: 'Kart tasarla', hint: 'Cuma ve kandil kartı hazırlama' },
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number]['id'];
/** cizgi: yalnız çizgi · ikiton: içi hafif dolu · dolu: içi tam dolu */
export type IconStyle = 'cizgi' | 'ikiton' | 'dolu';
/** Düğme ve kartların cam etkisi */
export type GlassStyle = 'cam' | 'sade';

/** Gerçek kilit ekranında vakit çubuğu (yerel erişilebilirlik katmanı) */
export type LockPlace = 'alt' | 'elle';
/** Alta sabit kartın alt kenarı, ekran yüksekliğinin yüzdesi (NurLockOverlayService.java ile aynı) */
export const LOCK_BOTTOM_EDGE = 82;
export type LockStyle = 'sade' | 'kutu';
export interface LockScreenSettings {
  enabled: boolean;
  /** alt: müzik çalar ve bildirimlerin altına sabit; elle: position kadar yukarıdan */
  place: LockPlace;
  /** Ekranın üstünden uzaklık, yüzde (yalnızca elle) */
  position: number;
  /** Beş vaktin saatlerini de göster */
  times: boolean;
  /** sade: zeminsiz ayet + büyük geri sayım; kutu: koyu çubuk */
  style: LockStyle;
  /** Sade görünümün arkasında hafif koyu zemin */
  backdrop: boolean;
}

/** Kilit ekranı kartı (NurPaper.java aynı adları okur) */
export const PAPER_CONTENTS = [
  { id: 'vakitler', label: 'Vakitler' },
  { id: 'ayet', label: 'Günün ayeti' },
  { id: 'dua', label: 'Günün duası' },
  { id: 'esma', label: 'Günün ismi' },
  { id: 'sade', label: 'Sıradaki vakit' },
] as const;
export const PAPER_BACKGROUNDS = [
  { id: 'gok', label: 'Vaktin göğü' },
  { id: 'gece', label: 'Yıldızlı gece' },
  { id: 'tema', label: 'Temam' },
  { id: 'zumrut', label: 'Zümrüt' },
  { id: 'siyah', label: 'Siyah' },
  { id: 'foto', label: 'Kendi resmim' },
] as const;
export interface PaperSettings {
  enabled: boolean;
  content: (typeof PAPER_CONTENTS)[number]['id'];
  bg: (typeof PAPER_BACKGROUNDS)[number]['id'];
  /** Kartın üst kenarı, ekran yüksekliğinin yüzdesi */
  top: number;
  /** Kendi fotoğrafı (uygulamanın klasöründeki kopya) */
  photo?: string;
}

export const PAPER_TOP = { min: 26, max: 64, step: 2 };
export const LOCK_POSITION = { min: 10, max: 85, step: 5 };

export interface Settings {
  appTheme: AppThemeId;
  /** Kur'an sayfası: meal gizli mi */
  quranHideMeal: boolean;
  /** Kur'an sayfası: ayetler birleşik ve sureler peş peşe mi */
  quranJoined: boolean;
  /** Ana ekranın üst bölümünün görünümü */
  homeView: HomeViewId;
  /** Ana ekranda gösterilen bölümler */
  homeSections: HomeSectionId[];
  iconStyle: IconStyle;
  glass: GlassStyle;
  /** Vurgu rengi ('otomatik' = tema/vakit rengi) */
  accent: AccentId;
  /** Uygulama genelinde yazı boyutu ölçeği */
  fontScale: FontScaleId;
  liteMode: boolean;
  /** Tüm vakit bildirimleri için ana şalter */
  adhanEnabled: boolean;
  /** Her vakit için ayrı bildirim ayarı */
  prayerNotifs: PrayerNotifs;
  widget: WidgetSettings;
  lockScreen: LockScreenSettings;
  /** Kilit ekranı duvar kâğıdındaki kart */
  paper: PaperSettings;
  /** Bildirimlerde ayet ve hadis göster */
  showHadithInNotifications: boolean;
  /** Bildirim çubuğunda sabit vakit kartı */
  stickyBarEnabled: boolean;
  /** Sabit bildirim çubuğu görünüm stili */
  stickyBarStyle: StickyBarStyle;
  /** Sabit bildirimde Hicrî tarih göster */
  stickyShowHijri: boolean;
  /** İlk açılış / hoş geldiniz ekranı tamamlandı mı */
  onboardingDone: boolean;
  /** Hicrî gün değişince (akşam ezanıyla) sessiz bildirim */
  hijriDayNotif: boolean;
  /** Namaz sonrası "Kıldım" düğmeli sessiz hatırlatma */
  prayedReminder: boolean;
  /** Cuma, kandil, bayram ve Ramazan sessiz tebrikleri */
  specialNotifs: boolean;
  /** Tek seferlik geçişler için görünüm sürümü (2 = siyah-lila marka teması, 3 = sade ana ekran) */
  uiVersion: number;
  adhanSound: UnifiedSoundId;
  /** Vakitten 5 dk önce ön uyarı sesi ('sistem' veya uyarı sesi) */
  preAlertSound: AlertSoundId;
  /** channelId: dosyanın bağlandığı Android bildirim kanalı (uygulama kapalıyken de çalar) */
  customSound?: { uri: string; name: string; channelId?: string };
  /** Vakitlere kullanıcının eklediği dakika farkı (yakın caminin ezanına uydurmak için) */
  timeOffsets: TimeOffsets;
  hoca: Hoca;
  voiceGuide: boolean;
  haptics: boolean;
  autoUpdateCheck: boolean;
  /** Ana ekranda saate göre karşılama */
  greetingEnabled: boolean;
  /** Karşılamada kullanılacak isim / hitap (ör. "Ahmet", "Kardeşim") */
  userName: string;
  /** Cuma, Kandil, Ramazan, Arefe ve Bayramlarda özel karşılama */
  specialDayMessages: boolean;
  manualLocation?: UserLocation;
  /** Mikro-hedef kartında tamamlanan gün sayısı */
  microGoalDone: string[];
}

export type TimeOffsets = Record<PrayerKey, number>;

export const DEFAULT_PRAYER_NOTIF: PrayerNotif = {
  enabled: true,
  mode: 'ezan',
  sound: 'varsayilan',
  notificationSound: 'varsayilan',
  atTime: true,
  preAlert: false,
  preAlertMin: 15,
  vibrate: true,
};

export const DEFAULT_PRAYER_NOTIFS: PrayerNotifs = {
  imsak: { ...DEFAULT_PRAYER_NOTIF },
  // Güneş vaktinde ezan okunmaz; istenirse sessiz hatırlatma olarak açılabilir.
  gunes: { ...DEFAULT_PRAYER_NOTIF, enabled: false, mode: 'sessiz' },
  ogle: { ...DEFAULT_PRAYER_NOTIF },
  ikindi: { ...DEFAULT_PRAYER_NOTIF },
  aksam: { ...DEFAULT_PRAYER_NOTIF },
  yatsi: { ...DEFAULT_PRAYER_NOTIF },
};

export const OFFSET_LIMIT = 30;
export const NO_OFFSETS: TimeOffsets = { imsak: 0, gunes: 0, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0 };

export const DEFAULT_WIDGET: WidgetSettings = { look: 'tema', opacity: 100, textScale: 'normal', showCountdown: true };

export const DEFAULT_SETTINGS: Settings = {
  appTheme: 'nur',
  quranHideMeal: false,
  quranJoined: false,
  homeView: DEFAULT_HOME_VIEW,
  homeSections: ['kisayol', 'bugun', 'gunun'],
  iconStyle: 'ikiton',
  glass: 'cam',
  accent: 'otomatik',
  fontScale: 'normal',
  liteMode: false,
  adhanEnabled: true,
  prayerNotifs: DEFAULT_PRAYER_NOTIFS,
  widget: DEFAULT_WIDGET,
  lockScreen: { enabled: false, place: 'alt', position: 45, times: false, style: 'sade', backdrop: true },
  paper: { enabled: false, content: 'vakitler', bg: 'gok', top: 60 },
  showHadithInNotifications: true,
  stickyBarEnabled: true,
  stickyBarStyle: 'detailed',
  stickyShowHijri: true,
  onboardingDone: false,
  hijriDayNotif: false,
  prayedReminder: true,
  specialNotifs: true,
  uiVersion: 4,
  adhanSound: 'istanbul',
  preAlertSound: 'sistem',
  timeOffsets: NO_OFFSETS,
  hoca: 'erkek',
  voiceGuide: true,
  haptics: true,
  autoUpdateCheck: true,
  greetingEnabled: true,
  userName: '',
  specialDayMessages: true,
  microGoalDone: [],
};

function normalizePrayerNotif(raw: Partial<PrayerNotif> | undefined, base: PrayerNotif, key: PrayerKey): PrayerNotif {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out: PrayerNotif = {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : base.enabled,
    mode: r.mode === 'sessiz' || r.mode === 'gorsel' ? r.mode : 'ezan',
    sound: r.sound === 'varsayilan' || r.sound === 'custom' || ADHAN_SOUNDS.some((s) => s.id === r.sound) || r.sound === 'sistem' || ALERT_SOUNDS.some((a) => a.id === r.sound) ? (r.sound as PrayerNotif['sound']) : (r.mode === 'bildirim' && r.notificationSound && r.notificationSound !== 'varsayilan' ? r.notificationSound : base.sound),
    atTime: typeof r.atTime === 'boolean' ? r.atTime : base.atTime,
    preAlert: typeof r.preAlert === 'boolean' ? r.preAlert : base.preAlert,
    // Süre seçimi gelmeden önce uyarıyı açanlar 5 dk ile kullanıyordu: aynen korunur
    preAlertMin: PRE_ALERT_MINUTES.includes(r.preAlertMin as PreAlertMin) ? (r.preAlertMin as PreAlertMin) : r.preAlert === true ? 5 : base.preAlertMin,
    vibrate: typeof r.vibrate === 'boolean' ? r.vibrate : base.vibrate,
  };
  // Güneş vaktinde ezan okunmaz
  if (key === 'gunes' && out.mode === 'ezan') out.mode = 'sessiz';
  return out;
}

/** Yeni widget'lardan önceki zemin renkleri → en yakın yeni görünüm */
const OLD_WIDGET_COLORS: Record<string, WidgetLook> = { '#0B1026': 'gece', '#000000': 'siyah', '#0A3A47': 'turkuaz', '#3B2212': 'kehribar', '#3A0F1E': 'gul', '#241338': 'mor', '#F7F1E3': 'krem' };

function normalizeWidget(raw: (Partial<WidgetSettings> & { bgColor?: string; bgOpacity?: number }) | undefined): WidgetSettings {
  const r = raw && typeof raw === 'object' ? raw : {};
  const opacity = typeof r.opacity === 'number' ? r.opacity : r.bgOpacity;
  return {
    look: WIDGET_LOOK_IDS.includes(r.look as WidgetLook) ? (r.look as WidgetLook) : (OLD_WIDGET_COLORS[String(r.bgColor).toUpperCase()] ?? DEFAULT_WIDGET.look),
    opacity: typeof opacity === 'number' && Number.isFinite(opacity) ? Math.round(Math.min(100, Math.max(0, opacity))) : DEFAULT_WIDGET.opacity,
    textScale: FONT_SCALES.some((f) => f.id === r.textScale) ? (r.textScale as FontScaleId) : DEFAULT_WIDGET.textScale,
    showCountdown: typeof r.showCountdown === 'boolean' ? r.showCountdown : DEFAULT_WIDGET.showCountdown,
  };
}

/** Eski sürümlerde ayrı saklanan alanlar (prayerNotifs'e taşınır) */
type StoredSettings = Partial<Omit<Settings, 'prayerNotifs' | 'widget'>> & {
  prayerNotifs?: Partial<Record<PrayerKey, Partial<PrayerNotif>>>;
  widget?: Partial<WidgetSettings>;
  prayerToggles?: Partial<Record<PrayerKey, boolean>>;
  preAlert5?: boolean;
};

/**
 * Depodan okunan (eski sürümden kalma, eksik ya da bozuk olabilen) ayarları güvenli bir Settings'e çevirir.
 * Böylece geçersiz bir değer (ör. kaldırılmış tema veya ezan sesi) uygulamayı çökertmez.
 */
export function normalizeSettings(saved?: unknown): Settings {
  const stored = (saved && typeof saved === 'object' ? saved : {}) as StoredSettings;
  const { prayerToggles: legacyToggles, preAlert5: legacyPre, prayerNotifs: savedNotifs, widget: savedWidget, ...s } = stored;

  const merged: Settings = {
    ...DEFAULT_SETTINGS,
    ...s,
    prayerNotifs: { ...DEFAULT_PRAYER_NOTIFS },
    widget: normalizeWidget(savedWidget),
  };

  // Her vakit için bildirim ayarı: kayıtlı ayar > eski prayerToggles/preAlert5 > varsayılan
  for (const key of PRAYER_ORDER) {
    const base = DEFAULT_PRAYER_NOTIFS[key];
    const migrated: Partial<PrayerNotif> = {};
    if (legacyToggles && typeof legacyToggles[key] === 'boolean') migrated.enabled = legacyToggles[key];
    if (typeof legacyPre === 'boolean' && key !== 'gunes') migrated.preAlert = legacyPre;
    merged.prayerNotifs[key] = normalizePrayerNotif({ ...migrated, ...(savedNotifs?.[key] ?? {}) }, base, key);
  }

  // Eski sürümlerde uygulama başlığı değiştirilebiliyordu; ad artık sabit (constants/app.ts)
  delete (merged as { appName?: string }).appName;
  merged.userName = typeof merged.userName === 'string' ? merged.userName.trim().slice(0, 24) : '';
  if (merged.hoca !== 'erkek' && merged.hoca !== 'kadin') merged.hoca = DEFAULT_SETTINGS.hoca;
  if (!HOME_VIEWS.some((v) => v.id === merged.homeView)) merged.homeView = DEFAULT_HOME_VIEW;
  const sections: unknown[] = Array.isArray(merged.homeSections) ? merged.homeSections : DEFAULT_SETTINGS.homeSections;
  merged.homeSections = HOME_SECTIONS.map((x) => x.id).filter((id) => sections.includes(id));
  if (!['cizgi', 'ikiton', 'dolu'].includes(merged.iconStyle)) merged.iconStyle = DEFAULT_SETTINGS.iconStyle;
  if (merged.glass !== 'sade') merged.glass = 'cam';
  if (!THEME_OPTIONS.some((t) => t.id === merged.appTheme)) merged.appTheme = DEFAULT_SETTINGS.appTheme;
  if (merged.accent !== 'otomatik' && !(merged.accent in ACCENTS)) merged.accent = DEFAULT_SETTINGS.accent;
  if (!FONT_SCALES.some((f) => f.id === merged.fontScale)) merged.fontScale = DEFAULT_SETTINGS.fontScale;
  if (merged.adhanSound !== 'custom' && merged.adhanSound !== 'sistem' && !ADHAN_SOUNDS.some((a) => a.id === merged.adhanSound) && !ALERT_SOUNDS.some((a) => a.id === merged.adhanSound)) merged.adhanSound = DEFAULT_SETTINGS.adhanSound;
  if (merged.preAlertSound !== 'sistem' && !ALERT_SOUNDS.some((a) => a.id === merged.preAlertSound)) merged.preAlertSound = DEFAULT_SETTINGS.preAlertSound;
  const offsets = (stored.timeOffsets ?? {}) as Partial<TimeOffsets>;
  merged.timeOffsets = { ...NO_OFFSETS };
  for (const key of Object.keys(NO_OFFSETS) as PrayerKey[]) {
    const v = offsets[key];
    if (typeof v === 'number' && Number.isFinite(v)) merged.timeOffsets[key] = Math.round(Math.min(OFFSET_LIMIT, Math.max(-OFFSET_LIMIT, v)));
  }
  if (merged.adhanSound === 'custom' && !merged.customSound?.uri) merged.adhanSound = DEFAULT_SETTINGS.adhanSound;
  if (!Array.isArray(merged.microGoalDone)) merged.microGoalDone = [];
  if (!STICKY_STYLES.some((x) => x.id === merged.stickyBarStyle)) {
    merged.stickyBarStyle = DEFAULT_SETTINGS.stickyBarStyle;
  }
  for (const k of ['hijriDayNotif', 'prayedReminder', 'specialNotifs', 'quranHideMeal', 'quranJoined'] as const) {
    if (typeof merged[k] !== 'boolean') merged[k] = DEFAULT_SETTINGS[k];
  }
  // Siyah-lila marka temasına tek seferlik geçiş: yalnızca tema seçmemiş (otomatik) kullanıcılar; seçilmiş tema korunur
  if (Object.keys(stored).length > 0 && (stored.uiVersion ?? 0) < 2 && merged.appTheme === 'vakit') merged.appTheme = 'nur';
  // 3. sürüm "Bugün" kartını kaldırmıştı; kullanıcılar geri istedi
  if (stored.uiVersion === 3 && merged.homeSections.join() === 'kisayol,gunun') merged.homeSections = [...DEFAULT_SETTINGS.homeSections];
  merged.uiVersion = DEFAULT_SETTINGS.uiVersion;
  const lock = (merged.lockScreen ?? {}) as Partial<LockScreenSettings>;
  merged.lockScreen = {
    enabled: lock.enabled === true,
    place: lock.place === 'elle' ? 'elle' : 'alt',
    position: typeof lock.position === 'number' && Number.isFinite(lock.position) ? Math.min(LOCK_POSITION.max, Math.max(LOCK_POSITION.min, Math.round(lock.position))) : DEFAULT_SETTINGS.lockScreen.position,
    // Sade görünüm öncesindeki kayıtlar yeni görünüme geçer; vakit satırı istenirse yeniden açılır
    times: lock.style !== undefined && lock.times === true,
    style: lock.style === 'kutu' ? 'kutu' : 'sade',
    backdrop: lock.backdrop !== false,
  };
  const paper = (merged.paper ?? {}) as Partial<PaperSettings> & { place?: string };
  const photo = typeof paper.photo === 'string' && paper.photo ? paper.photo : undefined;
  merged.paper = {
    enabled: paper.enabled === true,
    content: PAPER_CONTENTS.some((x) => x.id === paper.content) ? paper.content! : 'vakitler',
    bg: PAPER_BACKGROUNDS.some((x) => x.id === paper.bg) && (paper.bg !== 'foto' || photo) ? paper.bg! : 'gok',
    // Eski kayıtta iki yer vardı: orta (%44) ve alt
    top: typeof paper.top === 'number' && Number.isFinite(paper.top) ? Math.min(PAPER_TOP.max, Math.max(PAPER_TOP.min, Math.round(paper.top))) : paper.enabled ? (paper.place === 'alt' ? 60 : 44) : DEFAULT_SETTINGS.paper.top,
    ...(photo ? { photo } : {}),
  };
  if (typeof merged.stickyShowHijri !== 'boolean') merged.stickyShowHijri = DEFAULT_SETTINGS.stickyShowHijri;
  return merged;
}
