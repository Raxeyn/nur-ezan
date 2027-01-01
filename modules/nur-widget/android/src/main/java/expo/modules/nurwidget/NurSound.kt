package expo.modules.nurwidget

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.PowerManager
import android.provider.MediaStore
import java.io.File
import java.io.FileInputStream

/** Ezan sesinin durumu ve kullanıcının kendi ezan dosyası. */
internal object NurSound {
  private const val CUSTOM_PREFIX = "ezan-ozel-"

  private fun notifications(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun audio(context: Context) = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

  fun health(context: Context, channelId: String): Map<String, Any?> {
    val nm = notifications(context)
    val am = audio(context)
    val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    val channel = if (Build.VERSION.SDK_INT >= 26) nm.getNotificationChannel(channelId) else null
    val next = alarms.nextAlarmClock
    return mapOf(
      "notifications" to nm.areNotificationsEnabled(),
      "exact" to (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()),
      "alarmVolume" to am.getStreamVolume(AudioManager.STREAM_ALARM),
      "alarmMax" to am.getStreamMaxVolume(AudioManager.STREAM_ALARM),
      // 3: tam sessizlik, alarmlar da susar
      "totalSilence" to (nm.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_NONE),
      "battery" to power.isIgnoringBatteryOptimizations(context.packageName),
      "channelOn" to if (Build.VERSION.SDK_INT >= 26 && channel != null) channel.importance >= NotificationManager.IMPORTANCE_DEFAULT else null,
      "channelSound" to if (Build.VERSION.SDK_INT >= 26 && channel != null) channel.sound != null else null,
      // Telefonda kurulu en yakın alarm Taha'nınsa anı
      "nextAlarm" to next?.takeIf { it.showIntent?.creatorPackage == context.packageName }?.triggerTime?.toDouble()
    )
  }

  fun raiseAlarmVolume(context: Context): Boolean = try {
    val am = audio(context)
    val max = am.getStreamMaxVolume(AudioManager.STREAM_ALARM)
    am.setStreamVolume(AudioManager.STREAM_ALARM, Math.round(max * 0.8f), AudioManager.FLAG_SHOW_UI)
    am.getStreamVolume(AudioManager.STREAM_ALARM) > 0
  } catch (e: SecurityException) {
    false // Rahatsız Etmeyin açıkken telefon izin vermeyebilir
  }

  /**
   * Bildirim sesini uygulama değil sistem çalar ve uygulamanın özel klasörünü okuyamaz. Bu yüzden dosya telefonun
   * ortak "Alarms" klasörüne kopyalanır (Android 10+ izin istemez) ve kanal o kopyaya bağlanır.
   */
  fun customChannel(context: Context, source: String, name: String): String? {
    if (Build.VERSION.SDK_INT < 29) return null
    val file = File(Uri.parse(source).path ?: return null)
    if (!file.exists() || file.length() == 0L) return null
    val resolver = context.contentResolver
    val mime = when (file.extension.lowercase()) {
      "m4a", "mp4", "aac" -> "audio/mp4"
      "ogg", "oga", "opus" -> "audio/ogg"
      "wav" -> "audio/x-wav"
      "flac" -> "audio/flac"
      else -> "audio/mpeg"
    }
    val stamp = System.currentTimeMillis()
    val values = ContentValues().apply {
      put(MediaStore.MediaColumns.DISPLAY_NAME, "taha_ezan_$stamp.${file.extension.ifEmpty { "mp3" }}")
      put(MediaStore.MediaColumns.MIME_TYPE, mime)
      put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_ALARMS + "/Taha")
      put(MediaStore.Audio.AudioColumns.IS_ALARM, 1)
      put(MediaStore.Audio.AudioColumns.IS_MUSIC, 0)
      put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), values) ?: return null
    try {
      val out = resolver.openOutputStream(uri) ?: throw java.io.IOException("Dosya açılamadı")
      out.use { o -> FileInputStream(file).use { it.copyTo(o) } }
      resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
    } catch (e: Exception) {
      resolver.delete(uri, null, null)
      throw e
    }

    val nm = notifications(context)
    val attributes = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    val id = CUSTOM_PREFIX + stamp
    for (vibrate in listOf(true, false)) {
      nm.createNotificationChannel(
        NotificationChannel(if (vibrate) id else "$id-nv", "Ezan – $name" + if (vibrate) "" else " (titreşimsiz)", NotificationManager.IMPORTANCE_HIGH).apply {
          description = "Vakit girdiğinde kendi seçtiğin ses çalar"
          setSound(uri, attributes)
          enableVibration(vibrate)
          if (vibrate) vibrationPattern = longArrayOf(0, 400, 250, 400)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
      )
    }
    // Önceki seçimlerin kanalları ve kopyaları silinir
    for (old in nm.notificationChannels) {
      if (!old.id.startsWith(CUSTOM_PREFIX) || old.id.startsWith(id)) continue
      old.sound?.let {
        try {
          resolver.delete(it, null, null)
        } catch (e: Exception) {
          // kullanıcı kopyayı zaten silmiş olabilir
        }
      }
      nm.deleteNotificationChannel(old.id)
    }
    return id
  }
}
