package expo.modules.nurwidget

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.util.Base64
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Taha ana ekran widget'larını anında yeniler (widget ayarları değişince).
 * Widget sınıfları plugins/withAndroidWidget.js ile `<paket>.widget` altına eklenir.
 */
class NurWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NurWidget")

    // Widget'ın gerçek çizimi, uygulama içi galeri için ("data:image/png;base64,…").
    AsyncFunction("preview") { kind: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      val png = widgets("preview", arrayOf(Context::class.java, String::class.java), arrayOf(context, kind)) as? ByteArray
      png?.let { "data:image/png;base64," + Base64.encodeToString(it, Base64.NO_WRAP) }
    }

    // Sistemin "ana ekrana ekle" penceresi; ana ekran desteklemiyorsa false.
    Function("pin") { kind: String ->
      val context = appContext.reactContext ?: return@Function false
      widgets("pin", arrayOf(Context::class.java, String::class.java), arrayOf(context, kind)) as? Boolean ?: false
    }

    // Kilit ekranı kartının önizlemesi ("data:image/jpeg;base64,…"); config: seçimler, JSON
    AsyncFunction("paperPreview") { config: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      val jpg = widgets("paperPreview", arrayOf(Context::class.java, String::class.java), arrayOf(context, config)) as? ByteArray
      jpg?.let { "data:image/jpeg;base64," + Base64.encodeToString(it, Base64.NO_WRAP) }
    }

    // Kayıtlı ayara göre kilit ekranı kartını yazar ya da kaldırır; telefon izin vermezse false.
    AsyncFunction("applyPaper") {
      val context = appContext.reactContext ?: return@AsyncFunction false
      widgets("applyPaper", arrayOf(Context::class.java), arrayOf(context)) as? Boolean ?: false
    }

    // Widget'ları ve bildirim panelindeki vakit kartını "nur.widget" verisiyle yeniden çizdirir (açık/kapalı bilgisi de verinin içinde).
    Function("refresh") {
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

    // Ezanın duyulmasını ve vaktinde çalmasını etkileyen telefon ayarları (Ezan kontrolü sayfası)
    Function("health") { channelId: String ->
      appContext.reactContext?.let { NurSound.health(it, channelId) }
    }

    Function("raiseAlarmVolume") {
      appContext.reactContext?.let { NurSound.raiseAlarmVolume(it) } ?: false
    }

    // Kullanıcının kendi MP3'ü: uygulama kapalıyken de çalan bir bildirim kanalına bağlanır; olmazsa null
    AsyncFunction("customSoundChannel") { uri: String, name: String ->
      val context = appContext.reactContext ?: return@AsyncFunction null
      try {
        NurSound.customChannel(context, uri, name)
      } catch (e: Exception) {
        Log.e("TahaWidget", "Özel ezan sesi hazırlanamadı", e)
        null
      }
    }
  }

  /** Widget sınıfları uygulamaya prebuild sırasında eklenir; bu modül onları derlemede göremediği için adıyla çağırır. */
  private fun widgets(method: String, types: Array<Class<*>>, args: Array<Any>): Any? = try {
    Class.forName("${appContext.reactContext?.packageName}.widget.NurWidgets").getMethod(method, *types).invoke(null, *args)
  } catch (e: Exception) {
    Log.e("TahaWidget", "$method çağrılamadı", e)
    null
  }
}
