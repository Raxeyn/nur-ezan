package __PACKAGE__.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONObject;

/** "Günlük Hicrî Takvim" widget'ı. */
public class NurHijriWidget extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    JSONObject data = WidgetData.read(context);
    JSONObject day = NurWidgetScheduler.today(data);
    JSONObject hijri = day != null ? day.optJSONObject("hijri") : (data != null ? data.optJSONObject("hijri") : null);
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_hijri);
      if (hijri != null) {
        views.setTextViewText(R.id.nur_hijri_date, hijri.optString("date", "Hicrî Takvim"));
        views.setTextViewText(R.id.nur_gregorian_date, hijri.optString("gregorian", ""));
        views.setTextViewText(R.id.nur_hijri_event, hijri.optString("event", "Hayırlı günler"));
      }
      views.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
      manager.updateAppWidget(id, views);
    }
    NurWidgetScheduler.scheduleNext(context, NurHijriWidget.class, 3);
  }
}
