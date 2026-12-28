package expo.modules.nurwidget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.app.Notification
import android.app.NotificationManager
import android.os.SystemClock
import android.widget.RemoteViews
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * NÛR ana ekran widget'larını anında yeniler (widget ayarları değişince).
 * Widget sınıfları plugins/withAndroidWidget.js ile `<paket>.widget` altına eklenir; bu modül onlara
 * sistemin kendi APPWIDGET_UPDATE yayınını gönderir, böylece widget en güncel "nur.widget" verisini yeniden okur.
 */
class NurWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NurWidget")

    // Yerleştirilmiş widget sayısını döndürür (0 = ana ekranda NÛR widget'ı yok).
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

    Function<Boolean, String>("showPrayerNotification") { payload ->
      val context = appContext.reactContext ?: return@Function false
      val data = org.json.JSONObject(payload)
      val prayer = data.optString("prayer", "Vakit")
      val time = data.optString("time", "--:--")
      val remainingMs = data.optLong("remainingMs", 0)
      val location = data.optString("location", "")
      val hijri = data.optString("hijri", "")
      val timesCsv = data.optString("times", "")
      val nextIndex = data.optInt("nextIndex", -1)
      val progress = data.optInt("progress", 0)
      val accent = data.optString("accent", "#F5C26B")
      val manager = context.getSystemService(android.content.Context.NOTIFICATION_SERVICE) as NotificationManager
      val views = RemoteViews(context.packageName, resource(context, "nur_notification", "layout"))
      views.setTextViewText(resource(context, "nur_notif_prayer", "id"), "$prayer  $time")
      views.setChronometer(resource(context, "nur_notif_remaining", "id"), SystemClock.elapsedRealtime() + remainingMs, null, true)
      views.setTextViewText(resource(context, "nur_notif_location", "id"), "NÛR · $hijri · $location")
      views.setProgressBar(resource(context, "nur_notif_progress", "id"), 1000, progress.coerceIn(0, 1000), false)
      val labels = listOf("İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı")
      val ids = (0..5).map { resource(context, "nur_notif_cell$it", "id") }
      val values = timesCsv.split(",")
      for (i in ids.indices) {
        val selected = i == nextIndex
        views.setTextViewText(ids[i], "${labels[i]}\n${values.getOrNull(i) ?: "--:--"}")
        views.setTextColor(ids[i], if (selected) android.graphics.Color.parseColor(accent) else 0xFFE9E9E5.toInt())
        views.setInt(ids[i], "setBackgroundResource", resource(context, if (selected) "nur_notification_chip_active" else "nur_notification_chip", "drawable"))
      }
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      val builder = Notification.Builder(context, "nur-sabit-vakit-v1")
        .setSmallIcon(resource(context, "nur_notification_logo", "drawable").takeIf { it != 0 } ?: resource(context, "ic_notification", "drawable").takeIf { it != 0 } ?: resource(context, "ic_launcher", "mipmap"))
        .setContentTitle("$prayer · $time")
        .setContentText(remainingText(remainingMs))
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setColor(android.graphics.Color.parseColor("#B9A6FF"))
        .setCategory(Notification.CATEGORY_STATUS)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setCustomContentView(views)
        .setCustomBigContentView(views)
      if (launch != null) builder.setContentIntent(android.app.PendingIntent.getActivity(context, 47, launch, android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE))
      manager.notify(4701, builder.build())
      true
    }

    Function("hidePrayerNotification") {
      val context = appContext.reactContext ?: return@Function false
      (context.getSystemService(android.content.Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(4701)
      true
    }
  }

  companion object {
    private val PROVIDERS = listOf("NurPrayerWidget", "NurAyetWidget", "NurHijriWidget", "NurDuaWidget", "NurLockWidget")
  }

  private fun remainingText(ms: Long): String {
    val total = (ms.coerceAtLeast(0) / 60000).toInt()
    val hours = total / 60
    val minutes = total % 60
    return if (hours > 0) "$hours sa $minutes dk kaldı" else "$minutes dk kaldı"
  }

  private fun resource(context: android.content.Context, name: String, type: String): Int =
    context.resources.getIdentifier(name, type, context.packageName)
}
