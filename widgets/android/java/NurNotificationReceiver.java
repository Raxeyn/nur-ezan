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
    // Duvar kâğıdını yazmak bir iki saniye sürebilir: ana iş parçacığını bekletmez, bitene kadar uygulama uyutulmaz
    final Context app = context.getApplicationContext();
    final PendingResult result = goAsync();
    new Thread(() -> {
      try {
        NurPaper.refresh(app, false);
      } finally {
        if (result != null) result.finish();
      }
    }).start();
  }
}
