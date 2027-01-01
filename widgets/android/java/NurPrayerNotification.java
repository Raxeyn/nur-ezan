package __PACKAGE__.widget;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.os.Build;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Bildirim panelindeki kalıcı namaz vakti kartı (küçük + genişletilmiş görünüm), beş stil:
 * detailed (cam), sky (gökyüzü), ring (halka), spiritual (ayetli), compact (sade).
 *
 * Uygulama kapalıyken de çalışır: vakitleri ana ekranla aynı veriden ("nur.widget", 14 gün) okur, alarmları {@link NurTick}
 * kurar. Geri sayımı sistemin Chronometer'ı yürütür; bildirim saniyede bir yenilenmez.
 */
final class NurPrayerNotification {
  private static final String TAG = "NurBildirim";
  private static final String CHANNEL = "nur-kilit-v1", OLD_CHANNEL = "nur-sabit-vakit-v1";
  private static final int ID = 4701;
  private static final int MUTED = 0xFF9A98A5;
  private static final int SOFT = 0xFFE4E2EA;

  private static final String[] KEYS = {"imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi"};
  private static final String[] LABELS = {"İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"};
  private static final int[] ICONS = {R.drawable.nur_ic_moon, R.drawable.nur_ic_sunrise, R.drawable.nur_ic_sun, R.drawable.nur_ic_sun, R.drawable.nur_ic_sunrise, R.drawable.nur_ic_moon};
  private static final int[] HIGHLIGHTS = {R.id.nur_nb_h0, R.id.nur_nb_h1, R.id.nur_nb_h2, R.id.nur_nb_h3, R.id.nur_nb_h4, R.id.nur_nb_h5};
  private static final int[] NAMES = {R.id.nur_nb_n0, R.id.nur_nb_n1, R.id.nur_nb_n2, R.id.nur_nb_n3, R.id.nur_nb_n4, R.id.nur_nb_n5};
  private static final int[] TIMES = {R.id.nur_nb_t0, R.id.nur_nb_t1, R.id.nur_nb_t2, R.id.nur_nb_t3, R.id.nur_nb_t4, R.id.nur_nb_t5};

  private NurPrayerNotification() {}

  private static JSONObject config(JSONObject data) {
    JSONObject cfg = data == null ? null : data.optJSONObject("sticky");
    return cfg != null && cfg.optBoolean("enabled", false) ? cfg : null;
  }

  static boolean enabled(Context context) {
    return config(WidgetData.read(context)) != null;
  }

  /** Sıradaki vakit (Güneş dahil, ms); kayıtlı gün kalmadıysa 0. */
  static long nextMoment(Context context) {
    JSONObject data = WidgetData.read(context);
    Moment[] around = data == null ? null : around(data, System.currentTimeMillis());
    return around == null ? 0 : around[1].at;
  }

  /** Bildirimi güncel veriyle gösterir ya da (kapalıysa, izin yoksa, veri bittiyse) kaldırır. */
  static void update(Context context) {
    NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;
    JSONObject data = WidgetData.read(context);
    JSONObject cfg = config(data);
    if (cfg == null || !nm.areNotificationsEnabled()) {
      nm.cancel(ID);
      return;
    }
    Moment[] around = around(data, System.currentTimeMillis());
    if (around == null) {
      // Kayıtlı günler bitti: yanlış vakit göstermektense kaldır (uygulama açılınca ya da arka plan yenilemesinde döner)
      Log.w(TAG, "Kayıtlı vakit kalmadı, bildirim kaldırıldı");
      nm.cancel(ID);
      return;
    }
    try {
      ensureChannel(nm);
      nm.notify(ID, build(context, data, cfg, around[0], around[1]));
    } catch (RuntimeException e) {
      Log.e(TAG, "Bildirim gösterilemedi", e);
    }
  }

  private static final class Moment {
    final int index;
    final long at;
    final String hhmm;

    Moment(int index, long at, String hhmm) {
      this.index = index;
      this.at = at;
      this.hhmm = hhmm;
    }
  }

  /** {önceki, sonraki} vakit; Güneş dahil altı vakit. Sonraki yoksa null; önceki bilinmiyorsa null olabilir. */
  private static Moment[] around(JSONObject data, long now) {
    JSONArray daily = data.optJSONArray("daily");
    if (daily == null) return null;
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US);
    Moment prev = null;
    for (int d = 0; d < daily.length(); d++) {
      JSONObject day = daily.optJSONObject(d);
      JSONObject times = day == null ? null : day.optJSONObject("times");
      if (times == null) continue;
      for (int i = 0; i < KEYS.length; i++) {
        String t = times.optString(KEYS[i], "");
        long at;
        try {
          // Yerel saat dilimine göre: saat dilimi değişince bir sonraki yenilemede kendiliğinden doğru olur
          at = f.parse(day.optString("date") + " " + t).getTime();
        } catch (Exception e) {
          continue;
        }
        Moment m = new Moment(i, at, t);
        if (at > now) return new Moment[] {prev, m};
        prev = m;
      }
    }
    return null;
  }

  private static Notification build(Context context, JSONObject data, JSONObject cfg, Moment prev, Moment next) {
    long now = System.currentTimeMillis();
    long base = SystemClock.elapsedRealtime() + (next.at - now);
    int accent;
    try {
      accent = Color.parseColor(cfg.optString("accent", "#BFA8FF"));
    } catch (IllegalArgumentException e) {
      accent = 0xFFBFA8FF;
    }
    String name = LABELS[next.index];

    JSONObject today = NurModelReader.today(data);
    JSONObject hijriData = today == null ? null : today.optJSONObject("hijri");
    String hijri = cfg.optBoolean("showHijri", true) && hijriData != null ? hijriData.optString("date", "") : "";
    // "Fevzi Çakmak, Yalova" → "Yalova": dar satırda kesilmesin
    String location = data.optString("location", "");
    String city = location.substring(location.lastIndexOf(',') + 1).trim();
    String meta = hijri.isEmpty() || city.isEmpty() ? hijri + city : hijri + " · " + city;

    String style = cfg.optString("style", "detailed");
    boolean sky = "sky".equals(style), ring = "ring".equals(style);
    // Gökyüzü resminin üstünde temanın vurgusu okunmayabilir: sabit açık altın
    if (sky) accent = 0xFFFFE3AE;
    long from = prev != null ? prev.at : next.at - 6L * 3600000L;
    float ratio = Math.max(0f, Math.min(1f, (now - from) / (float) Math.max(1, next.at - from)));
    NurModel m = null;
    if (sky || ring) {
      m = NurModelReader.read(context, sky);
      m.nextIndex = next.index;
      m.progress = ratio;
      m.accent = accent;
    }

    RemoteViews small = new RemoteViews(context.getPackageName(), R.layout.nur_notification_small);
    small.setViewVisibility(R.id.nur_ns_art, sky ? View.VISIBLE : View.GONE);
    if (sky) small.setImageViewBitmap(R.id.nur_ns_art, art("gok", 340, 48, m));
    small.setInt(R.id.nur_ns_glow, "setColorFilter", accent);
    if (ring) {
      small.setImageViewBitmap(R.id.nur_ns_disc, art("yuzuk", 30, 30, m));
      small.setViewVisibility(R.id.nur_ns_icon, View.GONE);
    } else {
      small.setInt(R.id.nur_ns_disc, "setColorFilter", accent);
      small.setInt(R.id.nur_ns_disc, "setImageAlpha", 52);
      small.setImageViewResource(R.id.nur_ns_icon, ICONS[next.index]);
      small.setInt(R.id.nur_ns_icon, "setColorFilter", accent);
    }
    small.setTextViewText(R.id.nur_ns_title, name + " " + next.hhmm);
    small.setTextViewText(R.id.nur_ns_sub, next.index == 1 ? "Güneşin doğuşuna" : "Vakte kalan");
    countdown(small, R.id.nur_ns_left, base);
    small.setTextColor(R.id.nur_ns_left, sky ? 0xFFFFFFFF : accent);

    RemoteViews big = new RemoteViews(context.getPackageName(), sky ? R.layout.nur_notification_sky : ring ? R.layout.nur_notification_ring : R.layout.nur_notification);
    big.setTextViewText(R.id.nur_nb_title, name + " " + next.hhmm);
    big.setTextViewText(R.id.nur_nb_meta, meta);
    big.setViewVisibility(R.id.nur_nb_meta, meta.isEmpty() ? View.GONE : View.VISIBLE);
    countdown(big, R.id.nur_nb_left, base);
    big.setTextColor(R.id.nur_nb_left, sky ? 0xFFFFFFFF : accent);
    if (sky) big.setImageViewBitmap(R.id.nur_nb_art, art("gok", 340, 158, m));
    else big.setInt(R.id.nur_nb_glow, "setColorFilter", accent);
    if (ring) big.setImageViewBitmap(R.id.nur_nb_ring, art("yuzuk", 84, 84, m));
    if (!sky && !ring) {
      big.setInt(R.id.nur_nb_disc, "setColorFilter", accent);
      big.setInt(R.id.nur_nb_disc, "setImageAlpha", 52);
      big.setImageViewResource(R.id.nur_nb_icon, ICONS[next.index]);
      big.setInt(R.id.nur_nb_icon, "setColorFilter", accent);
      big.setProgressBar(R.id.nur_nb_progress, 1000, Math.round(ratio * 1000), false);
      if (Build.VERSION.SDK_INT >= 31) big.setColorStateList(R.id.nur_nb_progress, "setProgressTintList", ColorStateList.valueOf(accent));
    }

    JSONObject times = today == null ? null : today.optJSONObject("times");
    boolean all = times != null && !ring && !"compact".equals(style);
    if (!ring) big.setViewVisibility(R.id.nur_nb_all, all ? View.VISIBLE : View.GONE);
    if (all) {
      boolean nextToday = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(next.at)).equals(today.optString("date"));
      for (int i = 0; i < KEYS.length; i++) {
        boolean isNext = nextToday && i == next.index;
        boolean passed = !nextToday || i < next.index;
        big.setTextViewText(NAMES[i], LABELS[i]);
        big.setTextViewText(TIMES[i], times.optString(KEYS[i], "--:--"));
        // Vurgulu hücre vurgu renginde cam: yazısı da vurgu renginde
        big.setTextColor(NAMES[i], isNext ? accent : passed ? (sky ? 0xB3FFFFFF : MUTED) : sky ? 0xFFFFFFFF : SOFT);
        big.setTextColor(TIMES[i], isNext ? accent : passed ? (sky ? 0xB3FFFFFF : MUTED) : sky ? 0xFFFFFFFF : SOFT);
        big.setViewVisibility(HIGHLIGHTS[i], isNext ? View.VISIBLE : View.INVISIBLE);
        big.setInt(HIGHLIGHTS[i], "setColorFilter", accent);
        big.setInt(HIGHLIGHTS[i], "setImageAlpha", 62);
      }
    }
    JSONObject ayet = today == null ? null : today.optJSONObject("ayet");
    boolean showAyet = "spiritual".equals(style) && ayet != null;
    if (!sky && !ring) big.setViewVisibility(R.id.nur_nb_ayet, showAyet ? View.VISIBLE : View.GONE);
    if (showAyet) big.setTextViewText(R.id.nur_nb_ayet, "“" + ayet.optString("meaning") + "” " + ayet.optString("ref"));

    Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context).setPriority(Notification.PRIORITY_DEFAULT);
    if (Build.VERSION.SDK_INT >= 26) {
      // Telefon alarmı geciktirirse sayaç eksiye saymasın: vakit geçince sistem kartı kaldırır, güncelleme gelince döner
      b.setTimeoutAfter(Math.max(1000, next.at - now) + (NurTick.exact(context) ? 60000L : 8L * 60000L));
    }
    return b.setSmallIcon(R.drawable.nur_notification_logo)
        .setColor(accent)
        .setSubText("Namaz Vakitleri")
        .setContentTitle(name + " " + next.hhmm)
        .setContentText(meta)
        .setShowWhen(false)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setCategory(Notification.CATEGORY_STATUS)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setStyle(new Notification.DecoratedCustomViewStyle())
        .setCustomContentView(small)
        .setCustomBigContentView(big)
        .setContentIntent(NurWidgets.open(context, "", 47))
        .build();
  }

  /** Kartın resimli parçaları; en çok ~0,9 MB */
  private static Bitmap art(String kind, int w, int h, NurModel m) {
    float k = 2f;
    Bitmap b = Bitmap.createBitmap(Math.round(w * k), Math.round(h * k), Bitmap.Config.ARGB_8888);
    Canvas c = new Canvas(b);
    c.scale(k, k);
    NurPainter.draw(c, kind, w, h, m, false);
    return b;
  }

  private static void countdown(RemoteViews v, int id, long base) {
    v.setChronometerCountDown(id, true);
    v.setChronometer(id, base, null, true);
  }

  private static void ensureChannel(NotificationManager nm) {
    if (Build.VERSION.SDK_INT < 26 || nm.getNotificationChannel(CHANNEL) != null) return;
    // Birçok telefon "sessiz" kanalları kilit ekranında gizler: kanal normal önemde ama sessizdir.
    // Eski kanalı kapatmış olanın seçimi korunur.
    NotificationChannel old = nm.getNotificationChannel(OLD_CHANNEL);
    boolean off = old != null && old.getImportance() == NotificationManager.IMPORTANCE_NONE;
    NotificationChannel c = new NotificationChannel(CHANNEL, "Kilit ekranı vakit kartı", off ? NotificationManager.IMPORTANCE_NONE : NotificationManager.IMPORTANCE_DEFAULT);
    c.setDescription("Kilit ekranında ve bildirim panelinde sıradaki vakti ve kalan süreyi sessizce gösterir");
    c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
    c.setShowBadge(false);
    c.setSound(null, null);
    c.enableVibration(false);
    nm.createNotificationChannel(c);
    if (old != null) nm.deleteNotificationChannel(OLD_CHANNEL);
  }
}
