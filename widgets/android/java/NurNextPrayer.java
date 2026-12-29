package __PACKAGE__.widget;

import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Sıradaki vakit ve beş vakitlik saat satırı: camili ana ekran ve kilit ekranı widget'larının ortak çizimi. */
final class NurNextPrayer {
  private static final String[] KEYS = {"imsak", "ogle", "ikindi", "aksam", "yatsi"};
  private static final String[] LABELS = {"İmsak", "Öğle", "İkindi", "Akşam", "Yatsı"};
  private static final int[] HIGHLIGHTS = {R.id.nur_h0, R.id.nur_h1, R.id.nur_h2, R.id.nur_h3, R.id.nur_h4};
  private static final int[] NAMES = {R.id.nur_n0, R.id.nur_n1, R.id.nur_n2, R.id.nur_n3, R.id.nur_n4};
  private static final int[] TIMES = {R.id.nur_t0, R.id.nur_t1, R.id.nur_t2, R.id.nur_t3, R.id.nur_t4};

  final long at;
  final String key;
  final String label;
  final String hhmm;
  private final JSONObject day;

  private NurNextPrayer(long at, String key, String label, JSONObject day) {
    this.at = at;
    this.key = key;
    this.label = label;
    this.day = day;
    this.hhmm = at > 0 ? new SimpleDateFormat("HH:mm", Locale.US).format(new Date(at)) : "";
  }

  static NurNextPrayer from(JSONObject data) {
    JSONObject day = NurWidgetScheduler.today(data);
    JSONArray moments = data == null ? null : data.optJSONArray("moments");
    long now = System.currentTimeMillis();
    for (int i = 0; moments != null && i < moments.length(); i++) {
      JSONObject m = moments.optJSONObject(i);
      if (m != null && m.optLong("at") > now) return new NurNextPrayer(m.optLong("at"), m.optString("key"), m.optString("label"), day);
    }
    return new NurNextPrayer(0, "", "", day);
  }

  boolean known() {
    return at > 0;
  }

  boolean hasTimes() {
    return day != null && day.optJSONObject("times") != null;
  }

  /** Canlı geri sayım ("1:14:05 kaldı"); sistem sayar, pil harcamaz. */
  void countdown(RemoteViews v, boolean show) {
    countdown(v, show, "%s kaldı");
  }

  void countdown(RemoteViews v, boolean show, String format) {
    boolean on = show && known();
    v.setViewVisibility(R.id.nur_countdown, on ? View.VISIBLE : View.GONE);
    long base = SystemClock.elapsedRealtime() + (on ? at - System.currentTimeMillis() : 0);
    v.setChronometerCountDown(R.id.nur_countdown, true);
    v.setChronometer(R.id.nur_countdown, base, format, on);
  }

  /** Beş vaktin saatleri; sıradaki vakit vurgulanır, geçen vakitler soluklaşır. */
  void times(RemoteViews v, NurWidgetStyle st, int text, int muted, int accent, boolean show) {
    boolean on = show && hasTimes();
    v.setViewVisibility(R.id.nur_all, on ? View.VISIBLE : View.GONE);
    if (!on) return;
    JSONObject times = day.optJSONObject("times");
    Calendar c = Calendar.getInstance();
    int nowMin = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE);
    // Yatsıdan sonra sıradaki vakit yarının imsağıdır: bugünün satırında vurgulanmaz
    boolean nextIsToday = known() && new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(at)).equals(day.optString("date"));
    for (int i = 0; i < KEYS.length; i++) {
      String t = times.optString(KEYS[i], "--:--");
      boolean isNext = nextIsToday && KEYS[i].equals(key);
      int min = NurPrayerWidget.minutes(t);
      int color = isNext ? accent : (min >= 0 && min <= nowMin ? muted : text);
      st.text(v, NAMES[i], LABELS[i], 12f, color);
      st.text(v, TIMES[i], t, 14f, color);
      v.setViewVisibility(HIGHLIGHTS[i], isNext ? View.VISIBLE : View.INVISIBLE);
      v.setInt(HIGHLIGHTS[i], "setColorFilter", accent | 0xFF000000);
      v.setInt(HIGHLIGHTS[i], "setImageAlpha", 60);
    }
  }
}
