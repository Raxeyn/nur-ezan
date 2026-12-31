package __PACKAGE__.widget;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Bildirim kartını ve widget'ları uygulama kapalıyken günceller: kendi alarmları, telefonun yeniden başlaması,
 * uygulama güncellemesi, saat ya da saat dilimi değişimi.
 */
public class NurNotificationReceiver extends BroadcastReceiver {
  @Override
  public void onReceive(Context context, Intent intent) {
    NurTick.run(context);
  }
}
