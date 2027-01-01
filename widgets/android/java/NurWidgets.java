package __PACKAGE__.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import java.io.ByteArrayOutputStream;

/** Widget listesi, resme çevirme ve ana ekrana gönderme. */
public final class NurWidgets {
  private static final String TAG = "TahaWidget";

  /** Sınıf adı, tür, varsayılan genişlik / yükseklik (dp), dokununca açılan sayfa. plugins/withAndroidWidget.js ile aynı sıra. */
  static final class Def {
    final Class<?> cls;
    final String kind, link;
    final int w, h;

    Def(Class<?> cls, String kind, int w, int h, String link) {
      this.cls = cls;
      this.kind = kind;
      this.w = w;
      this.h = h;
      this.link = link;
    }
  }

  static final Def[] ALL = {
    new Def(NurPrayerWidget.class, "ufuk", 320, 160, ""),
    new Def(NurListWidget.class, "liste", 320, 160, ""),
    new Def(NurSkyWidget.class, "gokyuzu", 320, 160, ""),
    new Def(NurRingWidget.class, "halka", 155, 155, ""),
    new Def(NurPlainWidget.class, "sade", 155, 155, ""),
    new Def(NurDialWidget.class, "kadran", 155, 155, ""),
    new Def(NurLockWidget.class, "cubuk", 320, 70, ""),
    new Def(NurStripWidget.class, "serit", 320, 70, ""),
    new Def(NurHijriWidget.class, "hicri", 155, 155, "dualar-ramazan?bolum=takvim"),
    new Def(NurAyetWidget.class, "ayet", 320, 160, "kuran"),
    new Def(NurDuaWidget.class, "dua", 320, 160, "dualar-ramazan?bolum=dualar"),
    new Def(NurEsmaWidget.class, "esma", 155, 155, "esma"),
    new Def(NurTrackerWidget.class, "takip", 320, 110, "takip"),
  };

  private NurWidgets() {}

  static Def byClass(Class<?> cls) {
    for (Def d : ALL) if (d.cls == cls) return d;
    return ALL[0];
  }

  /** Ana ekrandaki bütün Taha widget'larını yeniden çizer; sayısını döndürür. */
  static int refreshAll(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    int count = 0;
    for (Def d : ALL) {
      int[] ids = manager.getAppWidgetIds(new ComponentName(context, d.cls));
      if (ids.length > 0) draw(context, manager, d.cls, ids);
      count += ids.length;
    }
    return count;
  }

  static int count(Context context) {
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    int count = 0;
    for (Def d : ALL) count += manager.getAppWidgetIds(new ComponentName(context, d.cls)).length;
    return count;
  }

  static void draw(Context context, AppWidgetManager manager, Class<?> cls, int[] ids) {
    Def d = byClass(cls);
    NurModel m = NurModelReader.read(context, "gokyuzu".equals(d.kind));
    for (int id : ids) {
      try {
        Bundle o = manager.getAppWidgetOptions(id);
        // Dikey ekranda genişlik MIN_WIDTH, yükseklik MAX_HEIGHT'tir; bildirilmediyse varsayılan boyut
        int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        manager.updateAppWidget(id, render(context, d, m, w > 0 ? w : d.w, h > 0 ? h : d.h));
      } catch (RuntimeException e) {
        Log.e(TAG, d.kind + " çizilemedi", e);
      }
    }
  }

  private static RemoteViews render(Context context, Def d, NurModel m, float w, float h) {
    float density = context.getResources().getDisplayMetrics().density;
    // Çok büyütülmüş widget'larda resim sistemin bellek sınırını aşmasın
    float k = (float) Math.min(density, Math.sqrt(1600000.0 / (w * h)));
    Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), Bitmap.Config.ARGB_8888);
    Canvas c = new Canvas(b);
    c.scale(k, k);
    NurPainter.Slot s = NurPainter.draw(c, d.kind, w, h, m, false);
    int layout = s == null || s.align == 0 ? R.layout.nur_w_start : s.align == 1 ? R.layout.nur_w_center : R.layout.nur_w_end;
    RemoteViews v = new RemoteViews(context.getPackageName(), layout);
    v.setImageViewBitmap(R.id.nur_img, b);
    v.setContentDescription(R.id.nur_img, NurModelReader.describe(d.kind, m));
    v.setViewVisibility(R.id.nur_box, s == null ? View.GONE : View.VISIBLE);
    if (s != null) {
      // Chronometer'ın üst kenarı = taban çizgisi - Roboto'nun üst boşluğu (includeFontPadding kapalı)
      int top = Math.round((s.baseline - s.size * 0.928f) * density);
      int left = s.align == 0 ? Math.round(s.x * density) : s.align == 1 ? Math.round(Math.max(0, 2 * s.x - w) * density) : 0;
      int right = s.align == 2 ? Math.round((w - s.x) * density) : s.align == 1 ? Math.round(Math.max(0, w - 2 * s.x) * density) : 0;
      v.setViewPadding(R.id.nur_box, left, Math.max(0, top), right, 0);
      v.setTextViewTextSize(R.id.nur_countdown, TypedValue.COMPLEX_UNIT_PX, s.size * density);
      v.setTextColor(R.id.nur_countdown, s.color);
      v.setChronometerCountDown(R.id.nur_countdown, true);
      v.setChronometer(R.id.nur_countdown, SystemClock.elapsedRealtime() + m.nextAt - System.currentTimeMillis(), null, true);
    }
    v.setOnClickPendingIntent(R.id.nur_root, open(context, d.link, 100 + index(d)));
    return v;
  }

  private static int index(Def d) {
    for (int i = 0; i < ALL.length; i++) if (ALL[i] == d) return i;
    return 0;
  }

  /** Uygulamayı ilgili sayfada açar. */
  static PendingIntent open(Context context, String path, int code) {
    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("nur:///" + path)).setPackage(context.getPackageName());
    if (intent.resolveActivity(context.getPackageManager()) == null) return launchIntent(context);
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  static PendingIntent launchIntent(Context context) {
    Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
    if (launch == null) launch = new Intent();
    return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  /** Uygulama içi galeri: widget'ın gerçek çizimi (PNG). Tür bilinmiyorsa null. */
  public static byte[] preview(Context context, String kind) {
    for (Def d : ALL) {
      if (!d.kind.equals(kind)) continue;
      NurModel m = NurModelReader.read(context, "gokyuzu".equals(kind));
      float k = 2.5f;
      Bitmap b = Bitmap.createBitmap(Math.round(d.w * k), Math.round(d.h * k), Bitmap.Config.ARGB_8888);
      Canvas c = new Canvas(b);
      c.scale(k, k);
      NurPainter.draw(c, kind, d.w, d.h, m, true);
      ByteArrayOutputStream out = new ByteArrayOutputStream();
      b.compress(Bitmap.CompressFormat.PNG, 100, out);
      b.recycle();
      return out.toByteArray();
    }
    return null;
  }

  /** Kilit ekranı kartının önizlemesi (JPEG). config: uygulamadaki seçim, JSON */
  public static byte[] paperPreview(Context context, String config) throws org.json.JSONException {
    Bitmap b = NurPaper.preview(context, new org.json.JSONObject(config));
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    b.compress(Bitmap.CompressFormat.JPEG, 88, out);
    b.recycle();
    return out.toByteArray();
  }

  /** Kayıtlı ayara göre kilit ekranı kartını hemen yazar ya da kaldırır. */
  public static boolean applyPaper(Context context) {
    boolean ok = NurPaper.refresh(context, true);
    NurTick.schedule(context);
    return ok;
  }

  /** Sistemin "ana ekrana ekle" penceresini açar. Telefonun ana ekranı desteklemiyorsa false. */
  public static boolean pin(Context context, String kind) {
    if (android.os.Build.VERSION.SDK_INT < 26) return false;
    AppWidgetManager manager = AppWidgetManager.getInstance(context);
    if (!manager.isRequestPinAppWidgetSupported()) return false;
    for (Def d : ALL) if (d.kind.equals(kind)) return manager.requestPinAppWidget(new ComponentName(context, d.cls), null, null);
    return false;
  }
}
