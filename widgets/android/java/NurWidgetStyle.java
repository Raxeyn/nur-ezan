package __PACKAGE__.widget;

import android.graphics.Color;
import android.util.TypedValue;
import android.widget.RemoteViews;
import __PACKAGE__.R;
import org.json.JSONObject;

/**
 * Widget Düzenleme ekranındaki görünüm ayarları ("nur.widget" verisindeki "style" alanı):
 * arka plan rengi/saydamlığı, yazı rengi ve boyutu, sayaç, kompakt/geniş görünüm, gösterilecek vakitler.
 * Veri yoksa ya da bozuksa uygulamanın varsayılan koyu görünümü kullanılır.
 */
final class NurWidgetStyle {
  final int bg;
  final int bgAlpha;
  final int text;
  final int textMuted;
  final int accent;
  final float scale;
  final boolean countdown;
  final boolean wide;
  final boolean all;

  private NurWidgetStyle(JSONObject s) {
    bg = color(s, "bg", 0xFF0B1026);
    bgAlpha = clamp(s == null ? 242 : s.optInt("bgAlpha", 242), 0, 255);
    text = color(s, "text", 0xFFF7F1E3);
    textMuted = color(s, "textMuted", 0xB3F7F1E3);
    accent = color(s, "accent", 0xFFF5C26B);
    float sc = s == null ? 1f : (float) s.optDouble("scale", 1.0);
    scale = (sc < 0.6f || sc > 2f || Float.isNaN(sc)) ? 1f : sc;
    countdown = s == null || s.optBoolean("countdown", true);
    wide = s != null && "wide".equals(s.optString("layout"));
    all = s != null && "all".equals(s.optString("show"));
  }

  static NurWidgetStyle from(JSONObject data) {
    return new NurWidgetStyle(data == null ? null : data.optJSONObject("style"));
  }

  private static int color(JSONObject s, String key, int fallback) {
    if (s == null) return fallback;
    try {
      return Color.parseColor(s.optString(key));
    } catch (Exception e) {
      return fallback;
    }
  }

  private static int clamp(int v, int lo, int hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /** Renk ve saydamlık: beyaz yuvarlatılmış zemini boyar (köşeler korunur). */
  void applyBackground(RemoteViews v) {
    v.setInt(R.id.nur_bg, "setColorFilter", bg | 0xFF000000);
    v.setInt(R.id.nur_bg, "setImageAlpha", bgAlpha);
    v.setInt(R.id.nur_border, "setColorFilter", accent | 0xFF000000);
    // Kenarlık, zemin tamamen saydamken de hafifçe görünsün
    v.setInt(R.id.nur_border, "setImageAlpha", 110);
  }

  /** Metni, ölçeklenmiş boyutu ve rengi tek seferde uygular. */
  void text(RemoteViews v, int id, CharSequence value, float baseSp, int color) {
    if (value != null) v.setTextViewText(id, value);
    size(v, id, baseSp);
    v.setTextColor(id, color);
  }

  void size(RemoteViews v, int id, float baseSp) {
    v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, baseSp * scale);
  }
}
