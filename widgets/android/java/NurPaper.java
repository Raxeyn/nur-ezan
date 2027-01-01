package __PACKAGE__.widget;

import android.app.WallpaperManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Point;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import android.view.WindowManager;
import org.json.JSONObject;

/**
 * Kilit ekranı kartı: vakitler, ayet ya da dua, telefonun yalnızca KİLİT EKRANI duvar kâğıdına çizilir. Özel izin istemez ve
 * her Android telefonda (7.0+) çalışır. Her vakitte ve gün değişince kendiliğinden yenilenir; kapatılınca kilit ekranı,
 * ana ekranın duvar kâğıdına döner.
 */
final class NurPaper {
  private static final String PREFS = "taha_kilit_karti";

  private NurPaper() {}

  static JSONObject config(Context context) {
    JSONObject data = WidgetData.read(context);
    JSONObject c = data == null ? null : data.optJSONObject("paper");
    return c != null && c.optBoolean("enabled") ? c : null;
  }

  static boolean enabled(Context context) {
    return config(context) != null;
  }

  private static SharedPreferences prefs(Context context) {
    return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
  }

  /** Ayar açıksa ve görünen bilgi değiştiyse kâğıdı yeniler; kapatıldıysa eski hâline döndürür. Uzun sürebilir: arka planda çağrılır. */
  static synchronized boolean refresh(Context context, boolean force) {
    if (Build.VERSION.SDK_INT < 24) return false;
    JSONObject config = config(context);
    String last = prefs(context).getString("imza", "");
    try {
      if (config == null) {
        if (last.isEmpty()) return true;
        WallpaperManager.getInstance(context).clear(WallpaperManager.FLAG_LOCK);
        prefs(context).edit().remove("imza").apply();
        return true;
      }
      NurModel m = model(context, config);
      String sign = config + "|" + NurModelReader.ymd(new java.util.Date()) + "|" + m.nextAt + "|" + m.period + "|" + java.util.Arrays.toString(m.times) + "|" + m.location + "|" + m.bg + "|" + m.accent;
      if (!force && sign.equals(last)) return true;
      Point s = screen(context);
      Bitmap b = render(m, s.x, s.y, context.getResources().getDisplayMetrics().density);
      WallpaperManager.getInstance(context).setBitmap(b, null, false, WallpaperManager.FLAG_LOCK);
      b.recycle();
      prefs(context).edit().putString("imza", sign).apply();
      return true;
    } catch (Exception | OutOfMemoryError e) {
      Log.e("TahaWidget", "Kilit ekranı kartı yazılamadı", e);
      return false;
    }
  }

  /** Dikey ekran ölçüsü (piksel); telefon yan dururken de dikey. */
  private static Point screen(Context context) {
    Point p = new Point();
    WindowManager wm = (WindowManager) context.getSystemService(Context.WINDOW_SERVICE);
    if (wm != null) wm.getDefaultDisplay().getRealSize(p);
    if (p.x <= 0 || p.y <= 0) p.set(1080, 2340);
    return p.x > p.y ? new Point(p.y, p.x) : p;
  }

  static NurModel model(Context context, JSONObject config) {
    NurModel m = NurModelReader.read(context, true);
    m.paperContent = config.optString("content", "vakitler");
    m.paperBg = config.optString("bg", "gok");
    m.paperLow = "alt".equals(config.optString("place"));
    String photo = config.optString("photo", "");
    if ("foto".equals(m.paperBg) && !photo.isEmpty()) m.photo = photo(context, photo);
    return m;
  }

  /** Büyük fotoğraflar ekran ölçüsüne yakın boyda açılır (bellek taşmasın). */
  private static Bitmap photo(Context context, String uri) {
    String path = Uri.parse(uri).getPath();
    if (path == null) return null;
    BitmapFactory.Options o = new BitmapFactory.Options();
    o.inJustDecodeBounds = true;
    BitmapFactory.decodeFile(path, o);
    Point s = screen(context);
    o.inSampleSize = 1;
    while (o.outWidth / (o.inSampleSize * 2) >= s.x && o.outHeight / (o.inSampleSize * 2) >= s.y) o.inSampleSize *= 2;
    o.inJustDecodeBounds = false;
    return BitmapFactory.decodeFile(path, o);
  }

  static Bitmap render(NurModel m, int w, int h, float density) {
    Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
    Canvas c = new Canvas(b);
    c.scale(density, density);
    NurPainter.draw(c, "kagit", w / density, h / density, m, false);
    return b;
  }

  /** Uygulama içi önizleme: ekranın küçültülmüş hâli. */
  static Bitmap preview(Context context, JSONObject config) {
    Point s = screen(context);
    float k = Math.min(1f, 420f / s.x);
    return render(model(context, config), Math.round(s.x * k), Math.round(s.y * k), context.getResources().getDisplayMetrics().density * k);
  }
}
