package __PACKAGE__.widget;

import android.graphics.Color;
import android.util.TypedValue;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Kilit ekranı görünümünün renk ve yazı ayarları ("nur.widget" verisindeki "style" alanı). */
final class NurWidgetStyle {
  final int accent;
  final float scale;
  final boolean countdown;
  /** Yazı koyu mu (açık zemin)? */
  final boolean light;

  private NurWidgetStyle(JSONObject s) {
    accent = color(s, "accent", 0xFFF5C26B);
    float sc = s == null ? 1f : (float) s.optDouble("scale", 1.0);
    scale = (sc < 0.6f || sc > 2f || Float.isNaN(sc)) ? 1f : sc;
    countdown = s == null || s.optBoolean("countdown", true);
    int text = color(s, "text", 0xFFF7F1E3);
    light = Color.red(text) + Color.green(text) + Color.blue(text) < 384;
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

  /** Metni, ölçeklenmiş boyutu ve rengi tek seferde uygular. */
  void text(RemoteViews v, int id, CharSequence value, float baseSp, int color) {
    if (value != null) v.setTextViewText(id, value);
    v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, baseSp * scale);
    v.setTextColor(id, color);
  }
}
