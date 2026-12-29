package __PACKAGE__.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONObject;

/**
 * Küçük vakit çubuğu: ana ekran widget'ı. Aynı görünümü kilit ekranında {@link NurLockOverlayService} kullanır.
 * Kilit ekranına widget kabul eden telefonlarda (Samsung LockStar vb.) oraya da eklenebilir.
 */
public class NurLockWidget extends AppWidgetProvider {
  private static final int WHITE = 0xFFFFFFFF;
  private static final int MUTED = 0xB3FFFFFF;

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    JSONObject data = WidgetData.read(context);
    for (int id : ids) manager.updateAppWidget(id, forHost(context, data, manager.getAppWidgetOptions(id)));
    NurWidgetScheduler.scheduleNext(context, NurLockWidget.class, 5);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
    manager.updateAppWidget(id, forHost(context, WidgetData.read(context), options));
  }

  /** Kilit ekranına widget kabul eden telefonlarda sade görünüm, ana ekranda çubuk */
  private static RemoteViews forHost(Context context, JSONObject data, Bundle options) {
    boolean keyguard = options != null
        && options.getInt(AppWidgetManager.OPTION_APPWIDGET_HOST_CATEGORY, -1) == AppWidgetProviderInfo.WIDGET_CATEGORY_KEYGUARD;
    if (keyguard && NurNextPrayer.from(data).known()) return buildPlain(context, data, false, true);
    return build(context, data, NurPrayerWidget.width(options), NurPrayerWidget.height(options));
  }

  /** Sade görünüm: solda günün ayeti, sağda sıradaki vakit ve büyük geri sayım. Duvar kâğıdı olduğu gibi görünür. */
  static RemoteViews buildPlain(Context context, JSONObject data, boolean times, boolean backdrop) {
    NurWidgetStyle st = NurWidgetStyle.from(data);
    NurNextPrayer next = NurNextPrayer.from(data);
    JSONObject day = NurWidgetScheduler.today(data);
    JSONObject ayet = day != null ? day.optJSONObject("ayet") : (data != null ? data.optJSONObject("ayet") : null);
    RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.nur_lock_screen);
    v.setInt(R.id.nur_root, "setBackgroundResource", backdrop ? R.drawable.nur_lock_backdrop : 0);
    boolean sun = next.key.equals("ogle") || next.key.equals("ikindi");
    v.setImageViewResource(R.id.nur_lock_logo, sun ? R.drawable.nur_ic_sun : R.drawable.nur_ic_moon);
    v.setInt(R.id.nur_lock_logo, "setColorFilter", WHITE);
    v.setTextViewText(R.id.nur_name, next.label + " vaktine");
    v.setTextViewText(R.id.nur_time, "Vakit " + next.hhmm);
    next.countdown(v, true, "%s");
    v.setViewVisibility(R.id.nur_ayet_box, ayet != null ? View.VISIBLE : View.INVISIBLE);
    if (ayet != null) {
      v.setTextViewText(R.id.nur_ayet_meaning, "“" + ayet.optString("meaning") + "”");
      v.setTextViewText(R.id.nur_ayet_ref, ayet.optString("ref"));
    }
    next.times(v, st, WHITE, MUTED, WHITE, times);
    v.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
    return v;
  }

  /** w / h: kullanılabilir alan (dp); 0 = bilinmiyor. */
  static RemoteViews build(Context context, JSONObject data, int w, int h) {
    NurWidgetStyle st = NurWidgetStyle.from(data);
    NurNextPrayer next = NurNextPrayer.from(data);
    // Koyu yarı saydam zeminde açık temanın koyu vurgusu okunmaz
    int accent = st.light ? 0xFFF5C26B : st.accent;
    RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.nur_widget_lock);
    v.setInt(R.id.nur_lock_logo, "setColorFilter", accent | 0xFF000000);
    st.text(v, R.id.nur_name, next.known() ? next.label : "Taha", 17f, WHITE);
    st.text(v, R.id.nur_time, next.known() ? next.hhmm : "uygulamayı açın", next.known() ? 17f : 13f, accent);
    st.text(v, R.id.nur_countdown, null, 14f, 0xE6FFFFFF);
    next.countdown(v, st.countdown && (w == 0 || w >= 200));
    next.times(v, st, WHITE, MUTED, accent, w >= 230 && h >= 96);
    v.setViewVisibility(R.id.nur_lock_pill, View.VISIBLE);
    v.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
    return v;
  }
}
