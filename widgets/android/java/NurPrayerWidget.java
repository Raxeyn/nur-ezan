package __PACKAGE__.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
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

/**
 * "Vakte Kalan Süre" widget'ı: sıradaki vakit + canlı geri sayım (Chronometer, pil dostu).
 * Görünüm Widget Düzenleme ekranından gelir (NurWidgetStyle): kompakt/geniş, yalnızca sıradaki/tüm vakitler, sayaç aç/kapat.
 */
public class NurPrayerWidget extends AppWidgetProvider {
  private static final String[] KEYS = {"imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi"};
  private static final String[] LABELS = {"İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"};
  private static final int[] ROWS = {R.id.nur_row0, R.id.nur_row1, R.id.nur_row2, R.id.nur_row3, R.id.nur_row4, R.id.nur_row5};
  private static final int[] NAMES = {R.id.nur_n0, R.id.nur_n1, R.id.nur_n2, R.id.nur_n3, R.id.nur_n4, R.id.nur_n5};
  private static final int[] TIMES = {R.id.nur_t0, R.id.nur_t1, R.id.nur_t2, R.id.nur_t3, R.id.nur_t4, R.id.nur_t5};

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    JSONObject data = WidgetData.read(context);
    for (int id : ids) manager.updateAppWidget(id, render(context, data, manager.getAppWidgetOptions(id)));
    NurWidgetScheduler.scheduleNext(context, NurPrayerWidget.class, 1);
  }

  /** Widget yeniden boyutlandırıldı: düzen yeni alana göre seçilir. */
  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
    manager.updateAppWidget(id, render(context, WidgetData.read(context), options));
  }

  private static RemoteViews render(Context context, JSONObject data, Bundle options) {
    return NurWidgetStyle.from(data).camii ? buildCamii(context, data, options) : build(context, data);
  }

  /** Dikey ekrandaki genişlik / yükseklik (dp); launcher bildirmediyse 0. */
  static int width(Bundle o) {
    return o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
  }

  static int height(Bundle o) {
    return o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
  }

  /** Camili görünüm: dar alanda kısa, geniş alanda beş vakit satırıyla. */
  private static RemoteViews buildCamii(Context context, JSONObject data, Bundle options) {
    NurWidgetStyle st = NurWidgetStyle.from(data);
    NurNextPrayer next = NurNextPrayer.from(data);
    int w = width(options);
    int h = height(options);
    boolean small = w > 0 && w < 230;
    RemoteViews v = new RemoteViews(context.getPackageName(), small ? R.layout.nur_widget_camii_small : R.layout.nur_widget_camii);
    st.applyBackground(v);
    v.setInt(R.id.nur_shade, "setImageAlpha", st.bgAlpha);
    // Küçük alanda cami yazının arkasında kalır: silikleştir
    st.applyArt(v, small ? 0.5f : 0.9f);
    st.text(v, R.id.nur_label, next.known() ? "SIRADAKİ VAKİT" : "VAKİTLERİ YÜKLEMEK İÇİN", small ? 10f : 12f, st.accent);
    st.text(v, R.id.nur_name, next.known() ? next.label : "Taha'yı açın", small ? 20f : 23f, st.text);
    st.text(v, R.id.nur_time, next.hhmm, small ? 22f : 23f, st.accent);
    st.text(v, R.id.nur_countdown, null, small ? 12f : 14f, st.text);
    v.setInt(R.id.nur_countdown, "setBackgroundResource", st.pill());
    // Kısa ve dar kutuda sayaç sığmaz
    next.countdown(v, st.countdown && !(small && h > 0 && h < 120));
    if (!small) {
      String location = data == null ? "" : data.optString("location", "");
      st.text(v, R.id.nur_location, location, 12f, st.text);
      v.setInt(R.id.nur_location, "setBackgroundResource", st.pill());
      v.setViewVisibility(R.id.nur_location, location.isEmpty() ? View.GONE : View.VISIBLE);
      v.setInt(R.id.nur_all, "setBackgroundResource", st.pill());
      next.times(v, st, st.text, st.textMuted, st.accent, h == 0 || h >= 124 * st.scale);
    }
    v.setOnClickPendingIntent(R.id.nur_root, launchIntent(context));
    return v;
  }

  static RemoteViews build(Context context, JSONObject data) {
    NurWidgetStyle st = NurWidgetStyle.from(data);
    RemoteViews views = new RemoteViews(context.getPackageName(), st.wide ? R.layout.nur_widget_prayer_wide : R.layout.nur_widget_prayer);
    st.applyBackground(views);

    long now = System.currentTimeMillis();
    long nextAt = 0;
    String nextKey = "";
    String label = "Taha";
    String location = "";
    if (data != null) {
      location = data.optString("location", "");
      JSONArray moments = data.optJSONArray("moments");
      if (moments != null) {
        for (int i = 0; i < moments.length(); i++) {
          JSONObject m = moments.optJSONObject(i);
          if (m != null && m.optLong("at") > now) {
            nextAt = m.optLong("at");
            label = m.optString("label");
            nextKey = m.optString("key");
            break;
          }
        }
      }
    }

    // Tüm vakitler: bugünün saatleri (eski veride yoksa yalnızca sıradaki vakit gösterilir)
    JSONObject day = NurWidgetScheduler.today(data);
    JSONObject times = day != null ? day.optJSONObject("times") : null;
    boolean showAll = st.all && times != null;

    if (nextAt > 0) {
      st.text(views, R.id.nur_label, label + " vaktine", showAll && !st.wide ? 12f : 13f, st.textMuted);
      String hhmm = new SimpleDateFormat("HH:mm", new Locale("tr")).format(new Date(nextAt));
      // Sayaç kapalıysa vakit saati öne çıkar
      st.text(views, R.id.nur_time, hhmm, st.countdown ? (st.wide ? 18f : 14f) : (st.wide ? 28f : 26f), st.accent);
      if (st.countdown) {
        views.setViewVisibility(R.id.nur_countdown, View.VISIBLE);
        st.text(views, R.id.nur_countdown, null, showAll && !st.wide ? 18f : (st.wide ? 32f : 30f), st.text);
        views.setChronometer(R.id.nur_countdown, SystemClock.elapsedRealtime() + (nextAt - now), null, true);
        views.setChronometerCountDown(R.id.nur_countdown, true);
      } else {
        views.setViewVisibility(R.id.nur_countdown, View.GONE);
        views.setChronometer(R.id.nur_countdown, SystemClock.elapsedRealtime(), null, false);
      }
    } else {
      st.text(views, R.id.nur_label, "Vakitleri yüklemek için", 13f, st.textMuted);
      st.text(views, R.id.nur_time, "uygulamayı açın", 14f, st.accent);
      views.setViewVisibility(R.id.nur_countdown, View.GONE);
      views.setChronometer(R.id.nur_countdown, SystemClock.elapsedRealtime(), null, false);
    }
    st.text(views, R.id.nur_location, location, 11f, st.textMuted);
    // Kompakt + tüm vakitler: yer kalsın diye konumu gizle
    views.setViewVisibility(R.id.nur_location, (showAll && !st.wide) || location.isEmpty() ? View.GONE : View.VISIBLE);

    if (showAll) {
      views.setViewVisibility(R.id.nur_all, View.VISIBLE);
      Calendar c = Calendar.getInstance();
      int nowMin = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE);
      // Sıradaki vakit bugüne aitse vurgulanır (gece yarısından önce yatsıdan sonra imsak yarının olabilir)
      boolean nextIsToday = nextAt > 0 && new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(nextAt)).equals(day.optString("date"));
      for (int i = 0; i < KEYS.length; i++) {
        String t = times.optString(KEYS[i], "--:--");
        boolean isNext = nextIsToday && KEYS[i].equals(nextKey);
        boolean passed = !isNext && minutes(t) >= 0 && minutes(t) <= nowMin;
        int color = isNext ? st.accent : (passed ? st.textMuted : st.text);
        float base = st.wide ? 10f : 11f;
        st.text(views, NAMES[i], isNext ? "▸ " + LABELS[i] : LABELS[i], base, color);
        st.text(views, TIMES[i], t, st.wide ? 12f : 11f, color);
        views.setViewVisibility(ROWS[i], View.VISIBLE);
      }
    } else {
      views.setViewVisibility(R.id.nur_all, View.GONE);
    }

    views.setOnClickPendingIntent(R.id.nur_root, launchIntent(context));
    return views;
  }

  static int minutes(String hhmm) {
    try {
      String[] p = hhmm.split(":");
      return Integer.parseInt(p[0].trim()) * 60 + Integer.parseInt(p[1].trim());
    } catch (Exception e) {
      return -1;
    }
  }

  static PendingIntent launchIntent(Context context) {
    Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    if (launch == null) launch = new Intent();
    return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }
}
