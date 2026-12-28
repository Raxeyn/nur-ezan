package __PACKAGE__.widget;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Vakit bildirimini uygulama kapalıyken günceller: kendi alarmı, telefonun yeniden başlaması, uygulama güncellemesi,
 * saat ya da saat dilimi değişimi.
 */
public class NurNotificationReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    NurPrayerNotification.update(context);
  }
}
