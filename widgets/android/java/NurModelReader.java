package __PACKAGE__.widget;

import android.content.Context;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.util.Log;
import __PACKAGE__.R;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Uygulamanın kaydettiği vakit, içerik ve takip verisinden widget modelini kurar. Uygulama kapalıyken de çalışır. */
final class NurModelReader {
  static final String[] KEYS = {"imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi"};
  private static final String[] TRACKED = {"imsak", "ogle", "ikindi", "aksam", "yatsi"};
  private static final int[] PERIOD = {0, 1, 1, 2, 3, 4};

  private NurModelReader() {}

  /** Bugünün (yerel tarih) günlük içeriği; yoksa null. */
  static JSONObject today(JSONObject data) {
    JSONArray daily = data == null ? null : data.optJSONArray("daily");
    String today = ymd(new Date());
    for (int i = 0; daily != null && i < daily.length(); i++) {
      JSONObject e = daily.optJSONObject(i);
      if (e != null && today.equals(e.optString("date"))) return e;
    }
    return null;
  }

  static String ymd(Date d) {
    return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d);
  }

  /** "13:11" → 791; okunamazsa -1 */
  static int minutes(String hhmm) {
    try {
      String[] p = hhmm.split(":");
      return Integer.parseInt(p[0].trim()) * 60 + Integer.parseInt(p[1].trim());
    } catch (Exception e) {
      return -1;
    }
  }

  static NurModel read(Context context, boolean art) {
    NurModel m = new NurModel();
    JSONObject data = WidgetData.read(context);
    try {
      if (data != null) fill(m, data);
      marks(m, WidgetData.read(context, "nur.tracker.v1"));
    } catch (RuntimeException e) {
      Log.e("TahaWidget", "Widget verisi okunamadı", e);
    }
    if (Build.VERSION.SDK_INT >= 26) {
      try {
        m.arabic = context.getResources().getFont(R.font.nur_amiri);
      } catch (RuntimeException e) {
        m.arabic = Typeface.SERIF;
      }
    }
    if (art) {
      m.mosque = BitmapFactory.decodeResource(context.getResources(), R.drawable.nur_art_mosque);
      m.windows = BitmapFactory.decodeResource(context.getResources(), R.drawable.nur_art_glow);
    }
    return m;
  }

  private static void fill(NurModel m, JSONObject data) {
    style(m, data.optJSONObject("style"));
    m.location = data.optString("location", "");
    Calendar c = Calendar.getInstance();
    m.nowMin = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE);
    JSONObject day = today(data);
    if (day == null) day = new JSONObject();
    JSONObject times = day.optJSONObject("times");
    boolean all = times != null;
    for (int i = 0; times != null && i < 6; i++) {
      m.times[i] = times.optString(KEYS[i], "--:--");
      m.minutes[i] = minutes(m.times[i]);
      all &= m.minutes[i] >= 0;
    }
    moments(m, data);
    m.ready = all && m.nextAt > 0;

    JSONObject h = day.optJSONObject("hijri");
    if (h != null) {
      m.hijriDay = h.optString("day");
      m.hijriMonth = h.optString("month");
      m.hijriYear = h.optString("year");
      m.gregorian = h.optString("gregorian");
      m.weekday = h.optString("weekday");
      m.event = h.optString("holy", "");
      m.eventDays = h.optInt("holyDays", 0);
    }
    // Uygulama iki haftadır açılmadıysa son kaydedilen içerik gösterilir
    JSONObject a = pick(day, data, "ayet"), d = pick(day, data, "dua"), e = pick(day, data, "esma");
    if (a != null) {
      m.ayetArabic = a.optString("arabic");
      m.ayetMeaning = a.optString("meaning");
      m.ayetRef = a.optString("ref");
    }
    if (d != null) {
      m.duaTitle = d.optString("title");
      m.duaArabic = d.optString("arabic");
      m.duaMeaning = d.optString("meaning");
      m.duaRef = d.optString("ref");
    }
    if (e != null) {
      m.esmaArabic = e.optString("arabic");
      m.esmaName = e.optString("name");
      m.esmaMeaning = e.optString("meaning");
    }
  }

  private static JSONObject pick(JSONObject day, JSONObject data, String key) {
    JSONObject o = day.optJSONObject(key);
    return o != null ? o : data.optJSONObject(key);
  }

  /** Önceki ve sıradaki vakit: yerel saat dilimine göre, kayıtlı günlerden. */
  private static void moments(NurModel m, JSONObject data) {
    JSONArray daily = data.optJSONArray("daily");
    if (daily == null) return;
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US);
    long now = System.currentTimeMillis(), prev = 0;
    for (int d = 0; d < daily.length(); d++) {
      JSONObject day = daily.optJSONObject(d);
      JSONObject times = day == null ? null : day.optJSONObject("times");
      if (times == null) continue;
      for (int i = 0; i < 6; i++) {
        long at;
        try {
          at = f.parse(day.optString("date") + " " + times.optString(KEYS[i])).getTime();
        } catch (Exception e) {
          continue;
        }
        if (at <= now) {
          m.period = PERIOD[i];
          if (i != 1) prev = at;
          continue;
        }
        if (i == 1) continue;
        m.nextIndex = i;
        m.nextAt = at;
        m.remaining = at - now;
        m.nextLabel = NurPainter.LABELS[i];
        m.nextTime = times.optString(KEYS[i]);
        m.nextToday = ymd(new Date(at)).equals(ymd(new Date(now)));
        long from = prev > 0 ? prev : at - 6L * 3600000L;
        m.progress = Math.max(0f, Math.min(1f, (now - from) / (float) Math.max(1, at - from)));
        return;
      }
    }
  }

  private static void style(NurModel m, JSONObject s) {
    if (s == null) return;
    m.bg = color(s, "bg", m.bg);
    m.bg2 = color(s, "bg2", m.bg);
    m.bgAlpha = Math.max(0, Math.min(255, s.optInt("bgAlpha", 255)));
    m.text = color(s, "text", m.text);
    m.muted = color(s, "textMuted", m.muted);
    m.accent = color(s, "accent", m.accent);
    float sc = (float) s.optDouble("scale", 1.0);
    m.scale = sc < 0.6f || sc > 2f || Float.isNaN(sc) ? 1f : sc;
    m.countdown = s.optBoolean("countdown", true);
    m.light = Color.red(m.text) + Color.green(m.text) + Color.blue(m.text) < 384;
    m.onAccent = m.light ? 0xFFFFFFFF : 0xFF1A1206;
  }

  private static int color(JSONObject s, String key, int fallback) {
    try {
      return Color.parseColor(s.optString(key));
    } catch (Exception e) {
      return fallback;
    }
  }

  /** Bugünün kılınan vakitleri ve aralıksız gün sayısı (services/prayerTracker.ts ile aynı kural). */
  private static void marks(NurModel m, JSONObject tracker) {
    JSONObject days = tracker == null ? null : tracker.optJSONObject("days");
    if (days == null) return;
    Calendar c = Calendar.getInstance();
    c.set(Calendar.HOUR_OF_DAY, 12);
    JSONObject today = days.optJSONObject(ymd(c.getTime()));
    for (int i = 0; i < 5; i++) m.prayed[i] = today != null && prayed(today.optString(TRACKED[i]));
    if (status(today) == 0) c.add(Calendar.DAY_OF_MONTH, -1);
    for (int i = 0; i < 400; i++) {
      int st = status(days.optJSONObject(ymd(c.getTime())));
      if (st == 0) break;
      if (st == 2) m.streak++;
      c.add(Calendar.DAY_OF_MONTH, -1);
    }
  }

  private static boolean prayed(String mark) {
    return "kilindi".equals(mark) || "cemaat".equals(mark) || "kaza".equals(mark);
  }

  /** 0 eksik, 1 tamamı muaf, 2 tam */
  private static int status(JSONObject day) {
    if (day == null) return 0;
    int exempt = 0;
    for (String k : TRACKED) {
      String mark = day.optString(k);
      if ("muaf".equals(mark)) exempt++;
      else if (!prayed(mark)) return 0;
    }
    return exempt == 5 ? 1 : 2;
  }

  /** Ekran okuyucu metni */
  static String describe(String kind, NurModel m) {
    switch (kind) {
      case "ayet": return "Günün ayeti: " + m.ayetMeaning + " " + m.ayetRef;
      case "dua": return m.duaTitle + ": " + m.duaMeaning;
      case "esma": return "Günün ismi " + m.esmaName + ": " + m.esmaMeaning;
      case "hicri": return m.hijriDay + " " + m.hijriMonth + " " + m.hijriYear + (m.event.isEmpty() ? "" : ". " + m.event + ", " + m.eventDays + " gün");
      case "takip": {
        int n = 0;
        for (boolean b : m.prayed) if (b) n++;
        return "Bugün beş vaktin " + n + " tanesi kılındı";
      }
      default: return m.ready ? "Sıradaki vakit " + m.nextLabel + ", saat " + m.nextTime : "Taha: vakitler için uygulamayı aç";
    }
  }
}
