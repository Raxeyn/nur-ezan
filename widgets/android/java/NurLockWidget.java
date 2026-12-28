package __PACKAGE__.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONObject;

/**
 * Kilit ekranı widget'ı: duvar kâğıdının üstünde okunan saydam görünüm. Samsung'da Good Lock → LockStar ile,
 * Android'in kilit ekranı widget'larını destekleyen cihazlarda doğrudan eklenir; ana ekranda da kullanılabilir.
 * LockStar bazı sürümlerde widget'ı kaybettiği için vakit geçişlerine ek olarak 30 dakikada bir yeniden gönderilir.
 */
public class NurLockWidget extends AppWidgetProvider {
  private static final int WHITE = 0xFFFFFFFF;
  private static final int MUTED = 0xB3FFFFFF;

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    JSONObject data = WidgetData.read(context);
    for (int id : ids) manager.updateAppWidget(id, build(context, data, manager.getAppWidgetOptions(id)));
    NurWidgetScheduler.scheduleNext(context, NurLockWidget.class, 5);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
    manager.updateAppWidget(id, build(context, WidgetData.read(context), options));
  }

  private static RemoteViews build(Context context, JSONObject data, Bundle options) {
    NurWidgetStyle st = NurWidgetStyle.from(data);
    NurNextPrayer next = NurNextPrayer.from(data);
    // Koyu yarı saydam zeminde açık temanın koyu vurgusu okunmaz
    int accent = st.light ? 0xFFF5C26B : st.accent;
    RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.nur_widget_lock);
    v.setInt(R.id.nur_lock_logo, "setColorFilter", accent | 0xFF000000);
    st.text(v, R.id.nur_name, next.known() ? next.label : "NÛR", 17f, WHITE);
    st.text(v, R.id.nur_time, next.known() ? next.hhmm : "uygulamayı açın", next.known() ? 17f : 13f, accent);
    st.text(v, R.id.nur_countdown, null, 14f, 0xE6FFFFFF);
    int w = NurPrayerWidget.width(options);
    int h = NurPrayerWidget.height(options);
    next.countdown(v, st.countdown && (w == 0 || w >= 200));
    next.times(v, st, WHITE, MUTED, accent, w >= 230 && h >= 96);
    v.setViewVisibility(R.id.nur_lock_pill, View.VISIBLE);
    v.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
    return v;
  }
}
