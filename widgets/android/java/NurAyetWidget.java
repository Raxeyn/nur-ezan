package __PACKAGE__.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONObject;

/** "Günün Ayeti" widget'ı. */
public class NurAyetWidget extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    JSONObject data = WidgetData.read(context);
    JSONObject day = NurWidgetScheduler.today(data);
    JSONObject ayet = day != null ? day.optJSONObject("ayet") : (data != null ? data.optJSONObject("ayet") : null);
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_ayet);
      if (ayet != null) {
        views.setTextViewText(R.id.nur_ayet_arabic, ayet.optString("arabic"));
        views.setTextViewText(R.id.nur_ayet_meaning, "“" + ayet.optString("meaning") + "”");
        views.setTextViewText(R.id.nur_ayet_ref, ayet.optString("ref"));
      }
      views.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
      manager.updateAppWidget(id, views);
    }
    NurWidgetScheduler.scheduleNext(context, NurAyetWidget.class, 2);
  }
}
