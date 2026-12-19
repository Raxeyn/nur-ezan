package __PACKAGE__.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Widget'ların güncelleme zamanlaması: sistem periyodik güncellemesi kapalı (updatePeriodMillis=0);
 * widget'lar yalnızca bir sonraki VAKİT GEÇİŞİNDE yeniden çizilir (pil dostu, tam zamanlı alarm gerektirmez).
 * Vakit verisi yoksa (uygulama henüz açılmadı) 30 dakikada bir tekrar bakılır.
 */
final class NurWidgetScheduler {
  private static final long RETRY_MS = 30L * 60L * 1000L;

  private NurWidgetScheduler() {}

  /** Sıradaki vakit anı (ms) ya da yoksa 0. */
  static long nextMomentAt(JSONObject data) {
    if (data == null) return 0;
    JSONArray moments = data.optJSONArray("moments");
    if (moments == null) return 0;
    long now = System.currentTimeMillis();
    for (int i = 0; i < moments.length(); i++) {
      JSONObject m = moments.optJSONObject(i);
      if (m != null && m.optLong("at") > now) return m.optLong("at");
    }
    return 0;
  }

  /** Bugünün (yerel tarih) günlük içeriği; yoksa null (üst düzey alanlara düşülür). */
  static JSONObject today(JSONObject data) {
    if (data == null) return null;
    JSONArray daily = data.optJSONArray("daily");
    if (daily == null) return null;
    String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    for (int i = 0; i < daily.length(); i++) {
      JSONObject e = daily.optJSONObject(i);
      if (e != null && today.equals(e.optString("date"))) return e;
    }
    return null;
  }

  /** Bu sağlayıcı için bir sonraki vakit geçişine tek bir alarm kurar (varsa öncekinin yerine geçer). */
  static void scheduleNext(Context context, Class<?> provider, int requestCode) {
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    int[] ids = manager.getAppWidgetIds(new ComponentName(context, provider));
    Intent intent = new Intent(context, provider);
    intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
    intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
    PendingIntent pi = PendingIntent.getBroadcast(context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (ids.length == 0) {
      am.cancel(pi);
      return;
    }
    long next = nextMomentAt(WidgetData.read(context));
    long at = next > 0 ? next + 1000 : System.currentTimeMillis() + RETRY_MS;
    am.setAndAllowWhileIdle(AlarmManager.RTC, at, pi);
  }
}
