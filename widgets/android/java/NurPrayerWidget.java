package __PACKAGE__.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** "Vakte Kalan Süre" widget'ı: sıradaki vakit + canlı geri sayım (Chronometer, pil dostu). */
public class NurPrayerWidget extends AppWidgetProvider {

  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    long nextAt = 0;
    for (int id : ids) nextAt = render(context, manager, id);
    scheduleRefresh(context, nextAt);
  }

  static long render(Context context, AppWidgetManager manager, int id) {
    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_prayer);
    long now = System.currentTimeMillis();
    long nextAt = 0;
    String label = "NÛR";
    String location = "";
    JSONObject data = WidgetData.read(context);
    if (data != null) {
      location = data.optString("location", "");
      JSONArray moments = data.optJSONArray("moments");
      if (moments != null) {
        for (int i = 0; i < moments.length(); i++) {
          JSONObject m = moments.optJSONObject(i);
          if (m != null && m.optLong("at") > now) {
            nextAt = m.optLong("at");
            label = m.optString("label");
            break;
          }
        }
      }
    }
    if (nextAt > 0) {
      views.setTextViewText(R.id.nur_label, label + " vaktine");
      views.setTextViewText(R.id.nur_time, new SimpleDateFormat("HH:mm", new Locale("tr")).format(new Date(nextAt)));
      views.setChronometer(R.id.nur_countdown, SystemClock.elapsedRealtime() + (nextAt - now), null, true);
      views.setChronometerCountDown(R.id.nur_countdown, true);
    } else {
      views.setTextViewText(R.id.nur_label, "Vakitleri yüklemek için");
      views.setTextViewText(R.id.nur_time, "uygulamayı açın");
      views.setChronometer(R.id.nur_countdown, SystemClock.elapsedRealtime(), null, false);
    }
    views.setTextViewText(R.id.nur_location, location);
    views.setOnClickPendingIntent(R.id.nur_root, launchIntent(context));
    manager.updateAppWidget(id, views);
    return nextAt;
  }

  static PendingIntent launchIntent(Context context) {
    Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    if (launch == null) launch = new Intent();
    return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Vakit girince widget'ı bir sonraki vakte geçirmek için (tam zamanlı izin gerektirmez). */
  static void scheduleRefresh(Context context, long at) {
    if (at <= 0) return;
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    Intent intent = new Intent(context, NurPrayerWidget.class);
    intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
    int[] ids = AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, NurPrayerWidget.class));
    intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
    PendingIntent pi = PendingIntent.getBroadcast(context, 1, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    am.setAndAllowWhileIdle(AlarmManager.RTC, at + 1000, pi);
  }
}
