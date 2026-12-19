package __PACKAGE__.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONObject;

/** "Günlük Dua" widget'ı. */
public class NurDuaWidget extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    JSONObject data = WidgetData.read(context);
    JSONObject day = NurWidgetScheduler.today(data);
    JSONObject dua = day != null ? day.optJSONObject("dua") : (data != null ? data.optJSONObject("dua") : null);
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_dua);
      if (dua != null) {
        views.setTextViewText(R.id.nur_dua_title, dua.optString("title", "Günlük Dua"));
        views.setTextViewText(R.id.nur_dua_arabic, dua.optString("arabic"));
        views.setTextViewText(R.id.nur_dua_meaning, "“" + dua.optString("meaning") + "”");
        views.setTextViewText(R.id.nur_dua_ref, dua.optString("ref"));
      }
      views.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
      manager.updateAppWidget(id, views);
    }
    NurWidgetScheduler.scheduleNext(context, NurDuaWidget.class, 4);
  }
}
