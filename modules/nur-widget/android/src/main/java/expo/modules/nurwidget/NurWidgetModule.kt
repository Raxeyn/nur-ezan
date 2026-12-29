package expo.modules.nurwidget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Taha ana ekran widget'larını anında yeniler (widget ayarları değişince).
 * Widget sınıfları plugins/withAndroidWidget.js ile `<paket>.widget` altına eklenir; bu modül onlara
 * sistemin kendi APPWIDGET_UPDATE yayınını gönderir, böylece widget en güncel "nur.widget" verisini yeniden okur.
 */
class NurWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NurWidget")

    // Yerleştirilmiş widget sayısını döndürür (0 = ana ekranda Taha widget'ı yok).
    Function("refresh") {
      val context = appContext.reactContext ?: return@Function 0
      val manager = AppWidgetManager.getInstance(context)
      var count = 0
      for (name in PROVIDERS) {
        val cls = try {
          Class.forName("${context.packageName}.widget.$name")
        } catch (e: ClassNotFoundException) {
          continue
        }
        val ids = manager.getAppWidgetIds(ComponentName(context, cls))
        if (ids.isEmpty()) continue
        val intent = Intent(context, cls)
          .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
          .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
        context.sendBroadcast(intent)
        count += ids.size
      }
      count
    }

    // Bildirim panelindeki vakit kartını "nur.widget" verisiyle yeniden çizdirir (açık/kapalı bilgisi de verinin içinde).
    Function("refreshPrayerNotification") {
      val context = appContext.reactContext ?: return@Function false
      val cls = try {
        Class.forName("${context.packageName}.widget.NurNotificationReceiver")
      } catch (e: ClassNotFoundException) {
        return@Function false
      }
      context.sendBroadcast(Intent(context, cls).setAction("${context.packageName}.NUR_NOTIFICATION_REFRESH"))
      true
    }

    // Kullanıcı erişilebilirlik ayarından Taha kilit ekranı hizmetini açtı mı?
    Function("isLockServiceEnabled") {
      val context = appContext.reactContext ?: return@Function false
      val list = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
      list.split(':').mapNotNull { ComponentName.unflattenFromString(it) }
        .any { it.packageName == context.packageName && it.className.endsWith(".NurLockOverlayService") }
    }

    // Çalışan hizmete haber verir: ayar değişti ya da birkaç saniyelik önizleme göster.
    Function("refreshLockOverlay") { preview: Boolean ->
      val context = appContext.reactContext ?: return@Function false
      val action = if (preview) "NUR_LOCK_PREVIEW" else "NUR_LOCK_REFRESH"
      context.sendBroadcast(Intent("${context.packageName}.$action").setPackage(context.packageName))
      true
    }
  }

  companion object {
    private val PROVIDERS = listOf("NurPrayerWidget", "NurAyetWidget", "NurHijriWidget", "NurDuaWidget", "NurLockWidget")
  }
}
