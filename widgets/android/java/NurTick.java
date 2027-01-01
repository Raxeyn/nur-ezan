package __PACKAGE__.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;

/**
 * Bildirim kartını ve widget'ları uygulama kapalıyken taze tutan iki alarm:
 *  - vakit geçişi: telefon uykudayken de çalışır (günde 6 kez); izin varsa saniyesinde, yoksa en erken uygun anda.
 *    Yalnızca ekran açıkken çalışan tek bir alarm, bazı telefonlarda bir saate kadar gecikip sayacı eksiye düşürüyordu.
 *  - ara tazeleme: ilerleme çubukları için 15 dakikada bir, telefonu uyandırmadan.
 */
final class NurTick {
  static final String ACTION_REFRESH = "__PACKAGE__.NUR_NOTIFICATION_REFRESH";
  private static final long STEP_MS = 15L * 60L * 1000L;
  private static final long RETRY_MS = 30L * 60L * 1000L;

  private NurTick() {}

  static void run(Context context) {
    refreshNotification(context);
    NurWidgets.refreshAll(context);
    schedule(context);
  }

  static void refreshNotification(Context context) {
    try {
      NurPrayerNotification.update(context);
    } catch (RuntimeException e) {
      Log.e("TahaWidget", "Bildirim güncellenemedi", e);
    }
  }

  static boolean exact(Context context) {
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    return am != null && (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms());
  }

  private static PendingIntent intent(Context context, int code) {
    Intent i = new Intent(context, NurNotificationReceiver.class).setAction(ACTION_REFRESH);
    return PendingIntent.getBroadcast(context, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  static void schedule(Context context) {
    AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    if (am == null) return;
    PendingIntent moment = intent(context, 48), step = intent(context, 49);
    if (!NurPrayerNotification.enabled(context) && NurWidgets.count(context) == 0 && !NurPaper.enabled(context)) {
      am.cancel(moment);
      am.cancel(step);
      return;
    }
    long now = System.currentTimeMillis();
    long next = NurPrayerNotification.nextMoment(context);
    if (next <= 0) {
      // Veri yok ya da bitti: uygulama açılınca yeniden kurulur
      am.cancel(moment);
      am.set(AlarmManager.RTC, now + RETRY_MS, step);
      return;
    }
    am.set(AlarmManager.RTC, now + STEP_MS, step);
    try {
      if (exact(context)) {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next + 500, moment);
        return;
      }
    } catch (SecurityException e) {
      Log.w("TahaWidget", "Tam zamanlı alarm izni yok", e);
    }
    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next + 500, moment);
  }
}
