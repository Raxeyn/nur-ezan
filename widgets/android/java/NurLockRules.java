package __PACKAGE__.widget;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Kilit ekranındayken açılan bir pencere vakit çubuğunu gizlemeli mi? Yalnızca paket ve sınıf adına bakar.
 * Uygulama listesi tutmaz: kilit ekranının kendisi (SystemUI) dışındaki her tam ekran uygulama çubuğu gizler.
 */
final class NurLockRules {
  /** Bildirim, klavye, ses paneli gibi: durumu değiştirmez */
  static final int IGNORE = 0;
  /** Kilit ekranı yeniden önde */
  static final int SHOW = 1;
  /** Kilit ekranının üstünde uygulama var: kilit ekranı dönene kadar gizli */
  static final int HIDE = 2;
  /** Büyük olasılıkla kilit açılıyor: hemen gizle, az sonra yeniden bak */
  static final int HIDE_AND_RECHECK = 3;

  private static final long WAKE_MS = 1500;
  private static final Pattern OVER_LOCK = Pattern.compile("incall|dialer|telecom|camera|deskclock|alarm|whatsapp|\\.phone$");
  private static final Pattern HOME = Pattern.compile("launcher|\\.home$|\\.home\\.");
  /** Kilit ekranı / duvar kâğıdı düzenleyicileri (bazı markalarda SystemUI içinde çalışır) */
  private static final Pattern EDITOR = Pattern.compile("edit|wallpaper|custom|template");

  /** Kilit ekranından açılan duvar kâğıdı / haber sayfaları (Xiaomi, Glance…) */
  private static final Pattern CAROUSEL = Pattern.compile("fashiongallery|glance|carousel|magazine|lockscreen");

  private NurLockRules() {}

  static int decide(String ownPackage, CharSequence packageName, CharSequence className, long sinceScreenOn) {
    if (packageName == null) return IGNORE;
    String pkg = packageName.toString().toLowerCase(Locale.ROOT);
    String cls = className == null ? "" : className.toString().toLowerCase(Locale.ROOT);
    // Etkinlikler kendi sınıf adını, diğer pencereler android.* görünüm adını bildirir
    boolean activity = !cls.isEmpty() && !cls.startsWith("android.");
    if (pkg.equals("com.android.systemui")) {
      if (cls.contains("dialog") || cls.contains("toast")) return IGNORE;
      return activity && EDITOR.matcher(cls).find() ? HIDE : SHOW;
    }
    if (!activity && pkg.equals(ownPackage.toLowerCase(Locale.ROOT))) return IGNORE;
    if (OVER_LOCK.matcher(pkg).find()) return HIDE;
    if (!activity) return IGNORE;
    if (CAROUSEL.matcher(pkg).find()) return HIDE;
    // Ekran yeni açıldıysa ya da ana ekran geldiyse bu, kilidin altındaki uygulamadır
    if (HOME.matcher(pkg).find() || sinceScreenOn < WAKE_MS) return HIDE_AND_RECHECK;
    return HIDE;
  }
}
