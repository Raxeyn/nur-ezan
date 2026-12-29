package __PACKAGE__.widget;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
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
 * Bildirim panelindeki kalıcı namaz vakti kartı (küçük + genişletilmiş görünüm).
 *
 * Uygulama kapalıyken de çalışır: vakitleri ana ekranla aynı veriden ("nur.widget", 14 gün) okur ve bir sonraki
 * güncelleme için kendine tek bir alarm kurar. Geri sayımı sistemin Chronometer'ı yürütür; bildirim saniyede bir
 * yenilenmez. İlerleme çubuğu için telefon uyanıkken en fazla 15 dakikada bir tazelenir (telefonu uyandırmaz).
 */
final class NurPrayerNotification {
  static final String ACTION_REFRESH = "__PACKAGE__.NUR_NOTIFICATION_REFRESH";
  private static final String TAG = "NurBildirim";
  private static final String CHANNEL = "nur-sabit-vakit-v1";
  private static final int ID = 4701;
  private static final long STEP_MS = 15L * 60L * 1000L;
  private static final int MUTED = 0xFF7F7D89;
  private static final int SOFT = 0xFFE4E2EA;

  private static final String[] KEYS = {"imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi"};
  private static final String[] LABELS = {"İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"};
  private static final int[] ICONS = {R.drawable.nur_ic_moon, R.drawable.nur_ic_sunrise, R.drawable.nur_ic_sun, R.drawable.nur_ic_sun, R.drawable.nur_ic_sunrise, R.drawable.nur_ic_moon};
  private static final int[] HIGHLIGHTS = {R.id.nur_nb_h0, R.id.nur_nb_h1, R.id.nur_nb_h2, R.id.nur_nb_h3, R.id.nur_nb_h4, R.id.nur_nb_h5};
  private static final int[] NAMES = {R.id.nur_nb_n0, R.id.nur_nb_n1, R.id.nur_nb_n2, R.id.nur_nb_n3, R.id.nur_nb_n4, R.id.nur_nb_n5};
  private static final int[] TIMES = {R.id.nur_nb_t0, R.id.nur_nb_t1, R.id.nur_nb_t2, R.id.nur_nb_t3, R.id.nur_nb_t4, R.id.nur_nb_t5};

  private NurPrayerNotification() {}

  /** Bildirimi güncel veriyle gösterir ya da (kapalıysa, izin yoksa, veri bittiyse) kaldırır. */
  static void update(Context context) {
    NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;
    JSONObject data = WidgetData.read(context);
    JSONObject cfg = data == null ? null : data.optJSONObject("sticky");
    if (cfg == null || !cfg.optBoolean("enabled", false) || !nm.areNotificationsEnabled()) {
      nm.cancel(ID);
      schedule(context, 0);
      return;
    }
    Moment[] around = around(data, System.currentTimeMillis());
    if (around == null) {
      // Kayıtlı günler bitti: yanlış vakit göstermektense kaldır (uygulama açılınca ya da arka plan yenilemesinde döner)
      Log.w(TAG, "Kayıtlı vakit kalmadı, bildirim kaldırıldı");
      nm.cancel(ID);
      schedule(context, 0);
      return;
    }
    try {
      ensureChannel(nm);
      nm.notify(ID, build(context, data, cfg, around[0], around[1]));
    } catch (RuntimeException e) {
      Log.e(TAG, "Bildirim gösterilemedi", e);
    }
    schedule(context, around[1].at);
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

    RemoteViews small = new RemoteViews(context.getPackageName(), R.layout.nur_notification_small);
    small.setImageViewResource(R.id.nur_ns_icon, ICONS[next.index]);
    small.setInt(R.id.nur_ns_icon, "setColorFilter", accent);
    small.setTextViewText(R.id.nur_ns_title, "Sıradaki: " + name);
    small.setTextViewText(R.id.nur_ns_time, next.hhmm);
    small.setTextColor(R.id.nur_ns_time, accent);
    countdown(small, R.id.nur_ns_left, base, "%s kaldı");

    RemoteViews big = new RemoteViews(context.getPackageName(), R.layout.nur_notification);
    JSONObject today = NurWidgetScheduler.today(data);
    String hijri = "";
    if (cfg.optBoolean("showHijri", true) && today != null && today.optJSONObject("hijri") != null) {
      hijri = today.optJSONObject("hijri").optString("date", "");
    }
    String location = data.optString("location", "");
    big.setInt(R.id.nur_nb_logo, "setColorFilter", accent);
    big.setTextViewText(R.id.nur_nb_brand, data.optString("appName", "Taha"));
    big.setTextViewText(R.id.nur_nb_meta, hijri.isEmpty() || location.isEmpty() ? hijri + location : hijri + " · " + location);
    big.setTextViewText(R.id.nur_nb_title, name + " " + next.hhmm);
    big.setTextViewText(R.id.nur_nb_sub, next.index == 1 ? "Güneşin doğuşuna kalan" : "Sıradaki vakte kalan");
    countdown(big, R.id.nur_nb_left, base, null);
    big.setTextColor(R.id.nur_nb_left, accent);
    long from = prev != null ? prev.at : next.at - 6L * 3600000L;
    big.setProgressBar(R.id.nur_nb_progress, 1000, (int) Math.max(0, Math.min(1000, (now - from) * 1000 / Math.max(1, next.at - from))), false);

    String style = cfg.optString("style", "detailed");
    JSONObject times = today == null ? null : today.optJSONObject("times");
    boolean all = times != null && !"compact".equals(style);
    big.setViewVisibility(R.id.nur_nb_all, all ? View.VISIBLE : View.GONE);
    if (all) {
      boolean nextToday = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(next.at)).equals(today.optString("date"));
      for (int i = 0; i < KEYS.length; i++) {
        boolean isNext = nextToday && i == next.index;
        boolean passed = !nextToday || i < next.index;
        big.setTextViewText(NAMES[i], LABELS[i]);
        big.setTextViewText(TIMES[i], times.optString(KEYS[i], "--:--"));
        // Vurgulu hücre dolu lila: yazısı koyu
        big.setTextColor(NAMES[i], isNext ? 0xFF140D26 : passed ? MUTED : SOFT);
        big.setTextColor(TIMES[i], isNext ? 0xFF140D26 : passed ? MUTED : SOFT);
        big.setViewVisibility(HIGHLIGHTS[i], isNext ? View.VISIBLE : View.INVISIBLE);
        big.setInt(HIGHLIGHTS[i], "setColorFilter", accent);
      }
    }
    JSONObject ayet = today == null ? null : today.optJSONObject("ayet");
    boolean showAyet = "spiritual".equals(style) && ayet != null;
    big.setViewVisibility(R.id.nur_nb_ayet, showAyet ? View.VISIBLE : View.GONE);
    if (showAyet) big.setTextViewText(R.id.nur_nb_ayet, "“" + ayet.optString("meaning") + "” " + ayet.optString("ref"));

    Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context).setPriority(Notification.PRIORITY_LOW);
    return b.setSmallIcon(R.drawable.nur_notification_logo)
        .setColor(accent)
        .setSubText("Namaz Vakitleri")
        .setContentTitle("Sıradaki: " + name + " — " + next.hhmm)
        .setContentText(location)
        .setShowWhen(false)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setCategory(Notification.CATEGORY_STATUS)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setStyle(new Notification.DecoratedCustomViewStyle())
        .setCustomContentView(small)
        .setCustomBigContentView(big)
        .setContentIntent(openHome(context))
        .build();
  }

  private static void countdown(RemoteViews v, int id, long base, String format) {
    v.setChronometerCountDown(id, true);
    v.setChronometer(id, base, format, true);
  }

  /** Dokununca uygulamanın ana ekranı (vakitler) açılır. */
  private static PendingIntent openHome(Context context) {
    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("nur:///")).setPackage(context.getPackageName());
    if (intent.resolveActivity(context.getPackageManager()) == null) return NurPrayerWidget.launchIntent(context);
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    return PendingIntent.getActivity(context, 47, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  private static void ensureChannel(NotificationManager nm) {
    if (Build.VERSION.SDK_INT < 26 || nm.getNotificationChannel(CHANNEL) != null) return;
    NotificationChannel c = new NotificationChannel(CHANNEL, "Sabit Vakit Çubuğu", NotificationManager.IMPORTANCE_LOW);
    c.setDescription("Bildirim panelinde günün tüm namaz vakitlerini sabit gösterir");
    c.setSound(null, null);
    c.enableVibration(false);
    nm.createNotificationChannel(c);
  }

  /** Bir sonraki güncelleme: vakit girince ya da en geç 15 dk sonra. nextAt = 0 → alarmı iptal et. */
  private static void schedule(Context context, long nextAt) {
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    Intent intent = new Intent(context, NurNotificationReceiver.class).setAction(ACTION_REFRESH);
    PendingIntent pi = PendingIntent.getBroadcast(context, 48, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (nextAt <= 0) {
      am.cancel(pi);
      return;
    }
    long step = System.currentTimeMillis() + STEP_MS;
    // RTC (WAKEUP değil): ekran kapalıyken telefon uyandırılmaz; uyanınca kaçırılan güncelleme hemen yapılır
    if (step < nextAt) {
      am.set(AlarmManager.RTC, step, pi);
      return;
    }
    long at = nextAt + 500;
    try {
      if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
        am.setExact(AlarmManager.RTC, at, pi);
        return;
      }
    } catch (SecurityException e) {
      Log.w(TAG, "Tam zamanlı alarm izni yok", e);
    }
    am.set(AlarmManager.RTC, at, pi);
  }
}
