package __PACKAGE__.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** Bütün Taha widget'larının ortak davranışı; çizim {@link NurPainter}, içerik {@link NurModelReader} içindedir. */
public abstract class NurWidget extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    NurWidgets.draw(context, manager, getClass(), ids);
    // Sistem widget'ı uyandırmışken bildirim kartı da tazelenir (alarmı geciktiren telefonlar için)
    NurTick.refreshNotification(context);
    NurTick.schedule(context);
  }

  @Override
  public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
    NurWidgets.draw(context, manager, getClass(), new int[] {id});
  }
}
