package __PACKAGE__.widget;

import android.accessibilityservice.AccessibilityService;
import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.PixelFormat;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.widget.FrameLayout;
import android.widget.RemoteViews;
import org.json.JSONObject;

/**
 * Sıradaki vakti telefonun gerçek kilit ekranında gösterir (marka ayrımı yok, Android 7+).
 *
 * Çoğu telefon kilit ekranına uygulama widget'ı kabul etmez. Android'de kilit ekranının üstüne çizebilen tek pencere
 * türü erişilebilirlik katmanıdır; bu hizmet yalnızca onu kullanmak için vardır:
 *  - Ekran içeriğini OKUMAZ (res/xml/nur_lock_service.xml → canRetrieveWindowContent=false).
 *  - Dokunuşları ALMAZ (FLAG_NOT_TOUCHABLE): şifre, desen, parmak izi ve bildirimler olduğu gibi çalışır.
 *    Yalnızca ekrana dokunulduğunu öğrenir, yerini değil; o anda çekilir.
 *  - Ekran kapanınca katmanı kaldırır; geri sayımı sistem yürütür, arka planda iş yapmaz.
 * Yöntem için kaynak: github.com/zacharee/LockscreenWidgets (MIT) — kod buradan alınmamıştır.
 */
public class NurLockOverlayService extends AccessibilityService {
  static final String ACTION_REFRESH = "__PACKAGE__.NUR_LOCK_REFRESH";
  static final String ACTION_PREVIEW = "__PACKAGE__.NUR_LOCK_PREVIEW";
  private static final String TAG = "NurKilit";
  private static final long PREVIEW_MS = 5000;
  /** Kilit açılınca sistemin haberi animasyondan sonra gelir; çubuk görünürken bu aralıkla bakılır */
  private static final long WATCH_MS = 100;
  private static final long RECHECK_MS = 900;
  /** Alta sabit kartın alt kenarı: el feneri, kamera ve parmak izi alanının üstünde kalır */
  private static final float BOTTOM_EDGE = 0.82f;

  private final Handler handler = new Handler(Looper.getMainLooper());
  private View overlay;
  private long previewUntil;
  private long shownFor;
  private long screenOnAt;
  private boolean covered;
  /** Kullanıcı kilit ekranına dokundu: şifre ekranı ya da başka bir sayfa açılıyor olabilir; ekran yeniden açılana kadar gizli */
  private boolean dismissed;
  private boolean registered;

  private final Runnable refresh = this::refresh;
  private final Runnable watch = new Runnable() {
    @Override
    public void run() {
      if (overlay == null || System.currentTimeMillis() < previewUntil) return;
      if (onLockScreen()) handler.postDelayed(this, WATCH_MS);
      else hide();
    }
  };

  private final BroadcastReceiver receiver = new BroadcastReceiver() {
    @Override
    public void onReceive(Context context, Intent intent) {
      String action = intent.getAction();
      if (Intent.ACTION_SCREEN_ON.equals(action)) {
        covered = false;
        dismissed = false;
        screenOnAt = System.currentTimeMillis();
        refresh();
        // Bazı telefonlar kilidi ekran açıldıktan biraz sonra bildirir
        handler.postDelayed(refresh, 400);
      } else if (Intent.ACTION_SCREEN_OFF.equals(action)) {
        previewUntil = 0;
        dismissed = false;
        hide();
      } else if (Intent.ACTION_USER_PRESENT.equals(action)) {
        if (System.currentTimeMillis() >= previewUntil) hide();
      } else {
        if (ACTION_PREVIEW.equals(action)) previewUntil = System.currentTimeMillis() + PREVIEW_MS;
        hide();
        refresh();
      }
    }
  };

  @Override
  protected void onServiceConnected() {
    if (!registered) {
      IntentFilter f = new IntentFilter();
      f.addAction(Intent.ACTION_SCREEN_ON);
      f.addAction(Intent.ACTION_SCREEN_OFF);
      f.addAction(Intent.ACTION_USER_PRESENT);
      f.addAction(Intent.ACTION_CONFIGURATION_CHANGED);
      f.addAction(ACTION_REFRESH);
      f.addAction(ACTION_PREVIEW);
      if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, f, Context.RECEIVER_NOT_EXPORTED);
      else registerReceiver(receiver, f);
      registered = true;
    }
    refresh();
  }

  @Override
  public void onAccessibilityEvent(AccessibilityEvent event) {
    // Yalnızca "hangi uygulamanın penceresi açıldı" bilgisi: kilit ekranı önde değilse çubuk çekilir
    if (event.getEventType() != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return;
    KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
    if (km == null || !km.isKeyguardLocked()) {
      covered = false;
      if (System.currentTimeMillis() >= previewUntil) hide();
      return;
    }
    switch (NurLockRules.decide(getPackageName(), event.getPackageName(), event.getClassName(), System.currentTimeMillis() - screenOnAt)) {
      case NurLockRules.SHOW:
        covered = false;
        refresh();
        break;
      case NurLockRules.HIDE:
        covered = true;
        hide();
        break;
      case NurLockRules.HIDE_AND_RECHECK:
        hide();
        handler.postDelayed(refresh, RECHECK_MS);
        break;
      default:
    }
  }

  @Override
  public void onInterrupt() {}

  @Override
  public boolean onUnbind(Intent intent) {
    stop();
    return super.onUnbind(intent);
  }

  @Override
  public void onDestroy() {
    stop();
    super.onDestroy();
  }

  private void stop() {
    hide();
    if (registered) unregisterReceiver(receiver);
    registered = false;
  }

  private boolean onLockScreen() {
    PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
    KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
    AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
    boolean call = am != null && am.getMode() != AudioManager.MODE_NORMAL && am.getMode() != AudioManager.MODE_CALL_SCREENING;
    return pm != null && pm.isInteractive() && km != null && km.isKeyguardLocked() && !covered && !dismissed && !call;
  }

  /** Durumu baştan değerlendirir: göster, güncelle ya da kaldır. */
  private void refresh() {
    handler.removeCallbacks(refresh);
    long now = System.currentTimeMillis();
    boolean preview = now < previewUntil;
    // Kilit açıkken (telefon kullanılırken) veri okunmadan çıkılır
    if (!preview && !onLockScreen()) {
      hide();
      return;
    }
    JSONObject data = WidgetData.read(this);
    JSONObject cfg = data == null ? null : data.optJSONObject("lock");
    NurNextPrayer next = NurNextPrayer.from(data);
    if (cfg == null || !next.known() || !(preview || cfg.optBoolean("enabled", false))) {
      hide();
      return;
    }
    if (overlay == null || shownFor != next.at) show(data, cfg);
    shownFor = next.at;
    handler.removeCallbacks(watch);
    handler.post(watch);
    // Ekran açık kaldıysa vakit girince sıradakine geç; önizleme süresi dolunca kaldır
    long wait = next.at - now + 500;
    handler.postDelayed(refresh, preview ? Math.min(wait, previewUntil - now + 50) : wait);
  }

  private void show(JSONObject data, JSONObject cfg) {
    WindowManager wm = (WindowManager) getSystemService(WINDOW_SERVICE);
    if (wm == null) return;
    hide();
    try {
      DisplayMetrics dm = new DisplayMetrics();
      wm.getDefaultDisplay().getRealMetrics(dm);
      int width = Math.min(dm.widthPixels - Math.round(24 * dm.density), Math.round(420 * dm.density));
      FrameLayout root = new FrameLayout(this);
      boolean times = cfg.optBoolean("times", false);
      RemoteViews views = "kutu".equals(cfg.optString("style"))
          ? NurLockWidget.build(this, data, Math.round(width / dm.density), times ? 120 : 48)
          : NurLockWidget.buildPlain(this, data, times, cfg.optBoolean("backdrop", true));
      View content = views.apply(this, root);
      // Şifre ekranı uygulamalara haber verilmez. Katman dokunuşu almaz, yalnızca "dışarıya dokunuldu" bilgisini alır
      // (nereye dokunulduğu gelmez): ilk dokunuşta çekilir, böylece şifrenin ve diğer sayfaların üstünde kalmaz.
      root.setOnTouchListener((view, event) -> {
        if (event.getActionMasked() == MotionEvent.ACTION_OUTSIDE && System.currentTimeMillis() >= previewUntil) {
          dismissed = true;
          handler.post(this::hide);
        }
        return false;
      });
      root.addView(content, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

      WindowManager.LayoutParams p = new WindowManager.LayoutParams(
          width,
          ViewGroup.LayoutParams.WRAP_CONTENT,
          WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
          WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
              | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
              | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH
              | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
              | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
              | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED,
          PixelFormat.TRANSLUCENT);
      p.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
      if ("elle".equals(cfg.optString("place"))) {
        p.y = Math.round(dm.heightPixels * Math.max(5, Math.min(90, cfg.optInt("position", 45))) / 100f);
      } else {
        // Müzik çalar ve bildirimler saatin altından aşağı dizilir: kart onların altındaki boş alana oturur
        root.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        p.y = Math.max(0, Math.round(dm.heightPixels * BOTTOM_EDGE) - root.getMeasuredHeight());
      }
      p.setTitle("NurKilitEkrani");
      wm.addView(root, p);
      overlay = root;
    } catch (RuntimeException e) {
      Log.e(TAG, "Kilit ekranı katmanı gösterilemedi", e);
    }
  }

  private void hide() {
    handler.removeCallbacks(refresh);
    handler.removeCallbacks(watch);
    View old = overlay;
    overlay = null;
    if (old == null) return;
    try {
      ((WindowManager) getSystemService(WINDOW_SERVICE)).removeViewImmediate(old);
    } catch (RuntimeException e) {
      Log.w(TAG, "Katman zaten kaldırılmış", e);
    }
  }
}
