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
    NurWidgetStyle st = NurWidgetStyle.from(data);
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nur_widget_ayet);
      st.applyBackground(views);
      st.applyArt(views, 0.45f);
      st.text(views, R.id.nur_title, null, 11f, st.accent);
      st.text(views, R.id.nur_ayet_arabic, ayet != null ? ayet.optString("arabic") : null, 20f, st.text);
      st.text(views, R.id.nur_ayet_meaning, ayet != null ? "“" + ayet.optString("meaning") + "”" : null, 13f, st.text);
      st.text(views, R.id.nur_ayet_ref, ayet != null ? ayet.optString("ref") : null, 11f, st.textMuted);
      views.setOnClickPendingIntent(R.id.nur_root, NurPrayerWidget.launchIntent(context));
      manager.updateAppWidget(id, views);
    }
    NurWidgetScheduler.scheduleNext(context, NurAyetWidget.class, 2);
  }
}
