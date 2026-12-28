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
    NurWidgetStyle st = NurWidgetStyle.from(data);
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_dua);
      st.applyBackground(views);
      st.applyArt(views, 0.45f);
      st.text(views, R.id.nur_dua_title, dua != null ? dua.optString("title", "Günlük Dua") : null, 11f, st.accent);
      st.text(views, R.id.nur_dua_arabic, dua != null ? dua.optString("arabic") : null, 19f, st.text);
      st.text(views, R.id.nur_dua_meaning, dua != null ? "“" + dua.optString("meaning") + "”" : null, 13f, st.text);
      st.text(views, R.id.nur_dua_ref, dua != null ? dua.optString("ref") : null, 11f, st.textMuted);
      views.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
      manager.updateAppWidget(id, views);
    }
    NurWidgetScheduler.scheduleNext(context, NurDuaWidget.class, 4);
  }
}
