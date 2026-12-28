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
    NurWidgetStyle st = NurWidgetStyle.from(data);
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_hijri);
      st.applyBackground(views);
      st.applyArt(views, 0.45f);
      st.text(views, R.id.nur_title, null, 11f, st.accent);
      st.text(views, R.id.nur_hijri_date, hijri != null ? hijri.optString("date", "Hicrî Takvim") : null, 18f, st.text);
      st.text(views, R.id.nur_gregorian_date, hijri != null ? hijri.optString("gregorian", "") : null, 12f, st.textMuted);
      st.text(views, R.id.nur_hijri_event, hijri != null ? hijri.optString("event", "Hayırlı günler") : null, 13f, st.accent);
      views.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
      manager.updateAppWidget(id, views);
    }
    NurWidgetScheduler.scheduleNext(context, NurHijriWidget.class, 3);
  }
}
