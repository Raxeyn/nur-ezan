package __PACKAGE__.widget;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import java.util.ArrayList;
import java.util.List;

/**
 * Bütün ana ekran widget'larının çizimi. Ölçüler dp'dir; tuval çağıran tarafından yoğunluğa ölçeklenir.
 * Canlı geri sayım resme basılmaz: yeri {@link Slot} olarak döner, üstüne sistemin Chronometer'ı oturur
 * (pil harcamaz). Uygulama içi önizlemede sayaç da çizilir.
 */
final class NurPainter {
  static final String[] LABELS = {"İmsak", "Güneş", "Öğle", "İkindi", "Akşam", "Yatsı"};
  private static final String[] NAMAZ = {"Sabah", "Öğle", "İkindi", "Akşam", "Yatsı"};

  /** Geri sayımın yeri. align: 0 sol, 1 orta, 2 sağ */
  static final class Slot {
    final float x, baseline, size;
    final int align, color;

    Slot(float x, float baseline, float size, int align, int color) {
      this.x = x;
      this.baseline = baseline;
      this.size = size;
      this.align = align;
      this.color = color;
    }
  }

  private final Canvas c;
  private final float w, h;
  private final NurModel m;
  private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
  private Slot slot;

  private NurPainter(Canvas c, float w, float h, NurModel m) {
    this.c = c;
    this.w = w;
    this.h = h;
    this.m = m;
  }

  /** Widget'ı çizer; canlı sayaç varsa yerini döndürür. */
  static Slot draw(Canvas c, String kind, float w, float h, NurModel m, boolean preview) {
    NurPainter n = new NurPainter(c, w, h, m);
    n.paint(kind);
    if (n.slot != null && preview) {
      n.text(n.m.countdownText(), n.slot.x, n.slot.baseline, n.slot.size, n.slot.color, n.slot.align, 2);
      return null;
    }
    return n.slot;
  }

  private void paint(String kind) {
    if ("gokyuzu".equals(kind) || "gok".equals(kind)) {
      sky("gokyuzu".equals(kind));
      return;
    }
    if ("kagit".equals(kind)) {
      paper();
      return;
    }
    if ("yuzuk".equals(kind)) {
      ring();
      return;
    }
    background();
    if (!m.ready && !"ayet".equals(kind) && !"dua".equals(kind) && !"esma".equals(kind)) {
      text("Taha", w / 2, h / 2 - 2, 18, m.text, 1, 2);
      text("Vakitler için uygulamayı aç", w / 2, h / 2 + 15, 12, m.muted, 1, 0);
      return;
    }
    switch (kind) {
      case "liste": liste(); break;
      case "halka": halka(); break;
      case "sade": sade(); break;
      case "kadran": kadran(); break;
      case "cubuk": cubuk(); break;
      case "serit": serit(); break;
      case "hicri": hicri(); break;
      case "ayet": passage("Günün ayeti", m.ayetArabic, m.ayetMeaning, m.ayetRef); break;
      case "dua": passage(m.duaTitle.isEmpty() ? "Günün duası" : m.duaTitle, m.duaArabic, m.duaMeaning, m.duaRef); break;
      case "esma": esma(); break;
      case "takip": takip(); break;
      default: ufuk();
    }
  }

  // ---- Ortak parçalar -------------------------------------------------------------------------------------------

  /** Cam zemin: renk geçişi, üstten süzülen ışık ve ince kenar çizgisi. */
  private void background() {
    RectF r = new RectF(0, 0, w, h);
    p.setShader(new LinearGradient(0, 0, w * 0.8f, h, alpha(m.bg, m.bgAlpha), alpha(m.bg2, m.bgAlpha), Shader.TileMode.CLAMP));
    c.drawRoundRect(r, R, R, p);
    float g = Math.max(w, h) * 0.75f;
    p.setShader(new RadialGradient(w * 0.88f, -h * 0.1f, g, alpha(m.accent, m.light ? 34 : 46), alpha(m.accent, 0), Shader.TileMode.CLAMP));
    c.drawRoundRect(r, R, R, p);
    p.setShader(new LinearGradient(0, 0, 0, h * 0.5f, alpha(0xFFFFFFFF, m.light ? 110 : 26), alpha(0xFFFFFFFF, 0), Shader.TileMode.CLAMP));
    c.drawRoundRect(r, R, R, p);
    p.setShader(new LinearGradient(0, 0, 0, h, alpha(0xFFFFFFFF, m.light ? 200 : 74), alpha(0xFFFFFFFF, m.light ? 60 : 16), Shader.TileMode.CLAMP));
    p.setStyle(Paint.Style.STROKE);
    p.setStrokeWidth(1f);
    c.drawRoundRect(new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f), R - 0.5f, R - 0.5f, p);
    reset();
  }

  private static final float R = 26f;

  private void reset() {
    p.reset();
    p.setFlags(Paint.ANTI_ALIAS_FLAG);
  }

  static int alpha(int color, int a) {
    return (Math.max(0, Math.min(255, a)) << 24) | (color & 0xFFFFFF);
  }

  /** weight: 0 normal, 1 orta, 2 kalın; align: 0 sol, 1 orta, 2 sağ */
  private float text(String s, float x, float y, float size, int color, int align, int weight) {
    font(size, weight);
    p.setColor(color);
    float tw = p.measureText(s);
    c.drawText(s, align == 0 ? x : align == 1 ? x - tw / 2 : x - tw, y, p);
    return tw;
  }

  private void font(float size, int weight) {
    reset();
    p.setTextSize(size);
    p.setTypeface(weight == 2 ? Typeface.create("sans-serif", Typeface.BOLD) : weight == 1 ? Typeface.create("sans-serif-medium", Typeface.NORMAL) : Typeface.create("sans-serif", Typeface.NORMAL));
  }

  private float measure(String s, float size, int weight) {
    font(size, weight);
    return p.measureText(s);
  }

  /** Yazıyı alana sığana kadar küçültür; en küçük boyda da sığmazsa sonunu kısaltır. */
  private float fitText(String s, float x, float y, float size, float min, float max, int color, int align, int weight) {
    while (size > min && measure(s, size, weight) > max) size -= 0.5f;
    if (measure(s, size, weight) > max) {
      while (s.length() > 1 && measure(s + "…", size, weight) > max) s = s.substring(0, s.length() - 1);
      s = s.trim() + "…";
    }
    text(s, x, y, size, color, align, weight);
    return size;
  }

  private void rr(float l, float t, float r, float b, float rad, int color) {
    reset();
    p.setColor(color);
    c.drawRoundRect(new RectF(l, t, r, b), rad, rad, p);
  }

  private void circle(float x, float y, float r, int color) {
    reset();
    p.setColor(color);
    c.drawCircle(x, y, r, p);
  }

  private void glow(float x, float y, float r, int color, int a) {
    reset();
    p.setShader(new RadialGradient(x, y, r, alpha(color, a), alpha(color, 0), Shader.TileMode.CLAMP));
    c.drawCircle(x, y, r, p);
    reset();
  }

  private void stroke(int color, float width) {
    reset();
    p.setStyle(Paint.Style.STROKE);
    p.setStrokeCap(Paint.Cap.ROUND);
    p.setStrokeJoin(Paint.Join.ROUND);
    p.setStrokeWidth(width);
    p.setColor(color);
  }

  private void arc(float cx, float cy, float r, float start, float sweep, int color, float width) {
    stroke(color, width);
    c.drawArc(new RectF(cx - r, cy - r, cx + r, cy + r), start, sweep, false, p);
  }

  /** Vaktin simgesi: hilal (imsak, yatsı), ufuktaki güneş (güneş, akşam), güneş (öğle, ikindi). s: çap */
  private void icon(int prayer, float x, float y, float s, int color) {
    float r = s / 2;
    if (prayer == 0 || prayer == 5) {
      reset();
      p.setColor(color);
      Path a = new Path();
      // Hilal: dış yay ile daha düz iç yay
      a.moveTo(x + r * 0.28f, y - r * 0.92f);
      a.cubicTo(x - r * 1.05f, y - r * 0.85f, x - r * 1.2f, y + r * 0.95f, x + r * 0.1f, y + r * 0.95f);
      a.cubicTo(x + r * 0.5f, y + r * 0.95f, x + r * 0.82f, y + r * 0.72f, x + r * 0.96f, y + r * 0.4f);
      a.cubicTo(x - r * 0.1f, y + r * 0.72f, x - r * 0.55f, y - r * 0.38f, x + r * 0.28f, y - r * 0.92f);
      a.close();
      c.drawPath(a, p);
      circle(x + r * 0.62f, y - r * 0.38f, r * 0.13f, color);
      return;
    }
    boolean horizon = prayer == 1 || prayer == 4;
    float cy = horizon ? y + r * 0.35f : y;
    if (horizon) {
      reset();
      p.setColor(color);
      c.drawArc(new RectF(x - r * 0.48f, cy - r * 0.48f, x + r * 0.48f, cy + r * 0.48f), 180, 180, true, p);
      stroke(color, s * 0.085f);
      c.drawLine(x - r * 0.95f, cy + r * 0.3f, x + r * 0.95f, cy + r * 0.3f, p);
    } else circle(x, cy, r * 0.46f, color);
    stroke(color, s * 0.085f);
    int from = horizon ? 4 : 0;
    for (int i = from; i < 8; i++) {
      double an = Math.PI * i / 4;
      if (horizon && i == 4) an = Math.PI * 1.04;
      float co = (float) Math.cos(an), si = (float) Math.sin(an);
      if (horizon && i == 4) continue;
      c.drawLine(x + co * r * 0.7f, cy + si * r * 0.7f, x + co * r * 0.95f, cy + si * r * 0.95f, p);
    }
  }

  private void countdown(float x, float baseline, float size, int align, int color) {
    if (!m.countdown) {
      text(m.nextTime, x, baseline, size, color, align, 2);
      return;
    }
    slot = new Slot(x, baseline, size, align, color);
  }

  /** "1:14:05" biçimindeki sayacın sığacağı en büyük yazı boyu */
  private float countdownSize(float max, float width) {
    float size = max;
    while (size > 10 && measure("00:00:00", size, 2) > width) size -= 0.5f;
    return size;
  }

  private void bar(float l, float y, float r, float t, float ratio) {
    rr(l, y, r, y + t, t / 2, alpha(m.text, 34));
    float e = l + Math.max(t, (r - l) * ratio);
    reset();
    p.setShader(new LinearGradient(l, y, r, y, alpha(m.accent, 150), alpha(m.accent, 255), Shader.TileMode.CLAMP));
    c.drawRoundRect(new RectF(l, y, e, y + t), t / 2, t / 2, p);
    reset();
  }

  /** Altı vaktin adı ve saati, yan yana; sıradaki cam hapın içindedir. */
  private void columns(float l, float r, float top, float height) {
    float cw = (r - l) / 6;
    float name = Math.min(11.5f, cw * 0.235f) * m.scaleCap(1.12f), time = Math.min(14f, cw * 0.275f) * m.scaleCap(1.12f);
    float mid = top + height / 2;
    for (int i = 0; i < 6; i++) {
      float x = l + cw * (i + 0.5f);
      boolean on = m.highlight(i);
      if (on) {
        rr(x - cw / 2 + 1, top, x + cw / 2 - 1, top + height, 12, alpha(m.accent, m.light ? 44 : 52));
        stroke(alpha(m.accent, 110), 0.8f);
        c.drawRoundRect(new RectF(x - cw / 2 + 1.4f, top + 0.4f, x + cw / 2 - 1.4f, top + height - 0.4f), 11.6f, 11.6f, p);
      }
      int col = on ? m.accent : m.passed(i) ? m.muted : m.text;
      text(LABELS[i], x, mid - 3, name, col, 1, on ? 1 : 0);
      text(m.times[i], x, mid + time + 0.5f, time, col, 1, 2);
    }
  }

  // ---- Widget'lar ------------------------------------------------------------------------------------------------

  /** Güneşin gün boyu yolu: vakitler yayın üstünde, ışık şimdiki yerinde. */
  private void ufuk() {
    boolean strip = h >= 118;
    float sh = strip ? 42 : 0;
    float base = h - sh - (strip ? 12 : 16);
    float top = 20, l = 26, r = w - 26;
    float amp = base - top - 6;
    stroke(alpha(m.text, 40), 1f);
    c.drawLine(14, base, w - 14, base, p);
    float now = m.dayRatio(m.nowMin);
    Path all = new Path(), done = new Path();
    int n = 60;
    for (int i = 0; i <= n; i++) {
      float t = i / (float) n, x = l + (r - l) * t, y = base - amp * (float) Math.sin(Math.PI * t);
      if (i == 0) {
        all.moveTo(x, y);
        done.moveTo(x, y);
      } else {
        all.lineTo(x, y);
        if (t <= now) done.lineTo(x, y);
      }
    }
    stroke(alpha(m.text, 52), 2f);
    c.drawPath(all, p);
    float nx = l + (r - l) * now, ny = base - amp * (float) Math.sin(Math.PI * now);
    if (now > 0) {
      done.lineTo(nx, ny);
      stroke(m.accent, 2.6f);
      p.setShader(new LinearGradient(l, 0, Math.max(l + 1, nx), 0, alpha(m.accent, 60), m.accent, Shader.TileMode.CLAMP));
      c.drawPath(done, p);
    }
    for (int i = 0; i < 6; i++) {
      float t = m.dayRatio(m.minutes[i]);
      float x = l + (r - l) * t, y = base - amp * (float) Math.sin(Math.PI * t);
      boolean on = m.highlight(i);
      circle(x, y, on ? 4.6f : 3.2f, on ? m.accent : m.passed(i) ? alpha(m.accent, 190) : m.solid(0.42f));
      if (on) circle(x, y, 1.8f, m.light ? 0xFFFFFFFF : m.solid(1f));
    }
    glow(nx, ny, 22, m.accent, 120);
    circle(nx, ny, 6.2f, m.light ? m.accent : 0xFFFFF6DF);
    float cx = w / 2;
    float size = countdownSize(Math.min(34, amp * 0.44f) * m.scaleCap(1.15f), w * 0.44f);
    float mid = base - 9;
    fitText(m.nextLabel + " " + m.nextTime, cx, mid - size * 0.92f, 13.5f * m.scaleCap(1.1f), 10, w * 0.5f, m.accent, 1, 1);
    countdown(cx, mid, size, 1, m.text);
    if (strip) columns(10, w - 10, h - sh - 6, sh);
  }

  /** Solda büyük geri sayım, sağda günün bütün vakitleri. */
  private void liste() {
    float split = w * 0.5f, pad = 18;
    float lw = split - pad - 6;
    icon(m.nextIndex, pad + 8, 28, 17, m.accent);
    fitText(m.nextLabel, pad + 23, 34, 18 * m.scaleCap(1.1f), 12, lw - 22, m.text, 0, 2);
    float size = countdownSize(34 * m.scaleCap(1.15f), lw);
    float cy = h / 2 + size * 0.42f;
    countdown(pad, cy, size, 0, m.text);
    fitText("Vakit " + m.nextTime, pad, cy + 18, 13 * m.scaleCap(1.1f), 10, lw, m.accent, 0, 1);
    if (h > 118) {
      bar(pad, h - 33, split - 10, 3.5f, m.progress);
      fitText(m.location, pad, h - 15, 11, 9, lw, m.muted, 0, 0);
    }
    float t = 12, rh = (h - t * 2) / 6;
    for (int i = 0; i < 6; i++) {
      float y = t + rh * i;
      boolean on = m.highlight(i);
      if (on) {
        rr(split + 4, y + 0.5f, w - 11, y + rh - 0.5f, Math.min(11, rh / 2), alpha(m.accent, m.light ? 46 : 56));
        stroke(alpha(m.accent, 110), 0.8f);
        c.drawRoundRect(new RectF(split + 4.4f, y + 0.9f, w - 11.4f, y + rh - 0.9f), Math.min(11, rh / 2), Math.min(11, rh / 2), p);
      }
      int col = on ? m.accent : m.passed(i) ? m.muted : m.text;
      float s = Math.min(13.5f * m.scaleCap(1.1f), rh * 0.62f), by = y + rh / 2 + s * 0.36f;
      icon(i, split + 18, y + rh / 2, s * 0.98f, on ? m.accent : alpha(col, 170));
      text(LABELS[i], split + 31, by, s, col, 0, on ? 1 : 0);
      text(m.times[i], w - 20, by, s, col, 2, 2);
    }
  }

  /** Bildirim kartı için yalnızca halka ve vaktin simgesi */
  private void ring() {
    float s = Math.min(w, h), r = s / 2 - s * 0.075f, t = s * 0.095f;
    arc(w / 2, h / 2, r, 0, 360, alpha(0xFFFFFFFF, 36), t);
    arc(w / 2, h / 2, r, -90, Math.max(2, 360 * m.progress), m.accent, t);
    icon(m.nextIndex, w / 2, h / 2, s * 0.36f, m.accent);
  }

  /** Vaktin gökyüzü ve cami. words: false → yalnızca resim (bildirim kartının zemini) */
  private void sky(boolean words) {
    int[][] skies = {{0xFF101A44, 0xFF4A4384, 0xFFD98F7E}, {0xFF0E5A86, 0xFF3F93B8, 0xFFA9D3DC}, {0xFF2B5876, 0xFFB98A5A, 0xFFF0BE72}, {0xFF2A1440, 0xFFA33A4C, 0xFFF2935C}, {0xFF04061A, 0xFF111A4A, 0xFF33417F}};
    int[] glows = {0xFFFFE1A6, 0xFFFFF3D6, 0xFFFFE3AE, 0xFFFFD0A3, 0xFFF7DDB0};
    int k = m.period;
    boolean night = k == 0 || k == 4;
    c.save();
    Path clip = new Path();
    clip.addRoundRect(new RectF(0, 0, w, h), R, R, Path.Direction.CW);
    c.clipPath(clip);
    p.setShader(new LinearGradient(0, 0, 0, h, new int[] {skies[k][0], skies[k][1], skies[k][2]}, new float[] {0, 0.55f, 1}, Shader.TileMode.CLAMP));
    c.drawRect(0, 0, w, h, p);
    reset();
    if (night) for (int i = 0; i < 46; i++) {
      float sx = rnd(i, 12.9898) * w, sy = rnd(i, 78.233) * h * 0.62f;
      circle(sx, sy, i % 7 == 0 ? 1.2f : i % 3 == 0 ? 0.85f : 0.55f, alpha(0xFFFFFFFF, 90 + (i % 5) * 32));
    }
    float mw = Math.min(w * 0.72f, h * 1.72f), mh = mw * 0.52f, ml = w - mw + mw * 0.04f;
    float gx = ml + mw * 0.47f, gy = h - mh * 0.72f;
    glow(gx, gy, mw * 0.42f, glows[k], 130);
    if (k == 1 || k == 2) circle(w - 34, k == 1 ? 30 : 44, 12, 0xFFFFF6E0);
    int ink = night ? 0xFF050714 : 0xFF0B1420;
    if (m.mosque != null) {
      reset();
      p.setFilterBitmap(true);
      p.setColorFilter(new PorterDuffColorFilter(ink, PorterDuff.Mode.SRC_IN));
      c.drawBitmap(m.mosque, null, new RectF(ml, h - mh, ml + mw, h), p);
      if (m.windows != null && (night || k == 3)) {
        p.setColorFilter(new PorterDuffColorFilter(glows[k], PorterDuff.Mode.SRC_IN));
        c.drawBitmap(m.windows, null, new RectF(ml, h - mh, ml + mw, h), p);
      }
    }
    // Yazının altında okunurluk için yumuşak gölge
    reset();
    p.setShader(new LinearGradient(0, 0, w * 0.62f, 0, alpha(skies[k][0], night ? 170 : 200), alpha(skies[k][0], 0), Shader.TileMode.CLAMP));
    c.drawRect(0, 0, w, h, p);
    reset();
    float pad = 18;
    if (!words) {
      c.restore();
      return;
    }
    if (!m.ready) {
      text("Taha", pad, h / 2, 20, 0xFFFFFFFF, 0, 2);
      text("Vakitler için uygulamayı aç", pad, h / 2 + 18, 12, 0xDDFFFFFF, 0, 0);
    } else {
      float size = countdownSize(38 * m.scaleCap(1.15f), w * 0.56f);
      float cy = h / 2 + size * 0.4f;
      fitText(m.nextLabel + " " + m.nextTime, pad, cy - size * 0.98f, 16 * m.scaleCap(1.1f), 11, w * 0.6f, 0xFFFFFFFF, 0, 1);
      countdown(pad, cy, size, 0, 0xFFFFFFFF);
      if (h > 96) fitText(m.location, pad, h - 17, 12, 9, w * 0.46f, 0xE6FFFFFF, 0, 0);
    }
    c.restore();
    stroke(alpha(0xFFFFFFFF, 50), 1f);
    c.drawRoundRect(new RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f), R - 0.5f, R - 0.5f, p);
  }

  private static float rnd(int i, double k) {
    double v = Math.abs(Math.sin((i + 1) * k) * 43758.5453);
    return (float) (v - Math.floor(v));
  }

  /** Vakit ilerledikçe dolan halka. */
  private void halka() {
    float s = Math.min(w, h), cx = w / 2, cy = h / 2, r = s / 2 - 15, t = Math.max(6, s * 0.06f);
    arc(cx, cy, r, 0, 360, alpha(m.text, 30), t);
    float sweep = Math.max(2, 360 * m.progress);
    arc(cx, cy, r, -90, sweep, alpha(m.accent, 60), t + 5);
    arc(cx, cy, r, -90, sweep, m.accent, t);
    double an = Math.toRadians(-90 + sweep);
    circle(cx + r * (float) Math.cos(an), cy + r * (float) Math.sin(an), t * 0.28f, m.light ? 0xFFFFFFFF : m.solid(1f));
    float in = (r - t) * 1.72f;
    icon(m.nextIndex, cx, cy - s * 0.2f, s * 0.11f, m.accent);
    float size = countdownSize(s * 0.19f * m.scaleCap(1.1f), in);
    fitText(m.nextLabel, cx, cy - s * 0.045f, s * 0.1f * m.scaleCap(1.15f), 9, in * 0.86f, m.muted, 1, 1);
    countdown(cx, cy + s * 0.135f, size, 1, m.text);
    text(m.nextTime, cx, cy + s * 0.25f, s * 0.095f, m.accent, 1, 2);
  }

  /** Tek bakışta: büyük vakit adı ve geri sayım. */
  private void sade() {
    float pad = 17, s = Math.min(w, h);
    icon(m.nextIndex, pad + s * 0.075f, pad + s * 0.075f, s * 0.15f, m.accent);
    text(m.nextTime, w - pad, pad + s * 0.115f, s * 0.115f, m.accent, 2, 2);
    float size = countdownSize(s * 0.27f * m.scaleCap(1.1f), w - pad * 2);
    float by = h - pad - 13;
    countdown(pad, by - 4, size, 0, m.text);
    fitText(m.nextLabel, pad, by - 6 - size * 0.94f, s * 0.15f * m.scaleCap(1.1f), 11, w - pad * 2, m.text, 0, 2);
    bar(pad, h - pad - 4, w - pad, 4, m.progress);
  }

  /** 24 saatlik kadran: vakitler yerlerinde, ibre şimdiki saatte. */
  private void kadran() {
    float s = Math.min(w, h), cx = w / 2, cy = h / 2, r = s / 2 - 13;
    for (int i = 0; i < 48; i++) {
      double a = Math.PI * 2 * i / 48;
      boolean big = i % 12 == 0;
      stroke(alpha(m.text, big ? 170 : i % 2 == 0 ? 74 : 36), big ? 1.8f : 1f);
      float in = r - (big ? 7 : 4.5f);
      c.drawLine(cx + in * (float) Math.cos(a), cy + in * (float) Math.sin(a), cx + r * (float) Math.cos(a), cy + r * (float) Math.sin(a), p);
    }
    float r2 = r - 13;
    // Gündüz yayı: güneşin doğuşundan akşama
    float sun = angle(m.minutes[1]), set = angle(m.minutes[4]);
    arc(cx, cy, r2, sun, (set - sun + 360) % 360, alpha(m.accent, 60), 4);
    float now = angle(m.nowMin), to = angle(m.minutes[m.nextIndex]);
    arc(cx, cy, r2, now, (to - now + 360) % 360, m.accent, 4);
    for (int i = 0; i < 6; i++) {
      double a = Math.toRadians(angle(m.minutes[i]));
      boolean on = m.highlight(i);
      circle(cx + r2 * (float) Math.cos(a), cy + r2 * (float) Math.sin(a), on ? 5 : 3, on ? m.accent : m.solid(0.62f));
      if (on) circle(cx + r2 * (float) Math.cos(a), cy + r2 * (float) Math.sin(a), 2, m.light ? 0xFFFFFFFF : m.solid(1f));
    }
    double a = Math.toRadians(now);
    stroke(m.text, 2.4f);
    float hi = r2 - 9, lo = r2 + 9;
    c.drawLine(cx + hi * (float) Math.cos(a), cy + hi * (float) Math.sin(a), cx + lo * (float) Math.cos(a), cy + lo * (float) Math.sin(a), p);
    float in = (r2 - 8) * 1.8f;
    float size = countdownSize(s * 0.195f * m.scaleCap(1.1f), in);
    fitText(m.nextLabel, cx, cy - size * 0.62f, s * 0.105f * m.scaleCap(1.1f), 9, in * 0.9f, m.text, 1, 1);
    countdown(cx, cy + size * 0.42f, size, 1, m.text);
    text(m.nextTime, cx, cy + size * 0.42f + s * 0.13f, s * 0.095f, m.accent, 1, 2);
  }

  /** Dakika → açı: gece yarısı altta, öğle üstte. */
  private static float angle(int min) {
    return (90 + min * 360f / 1440f) % 360;
  }

  /** İnce çubuk: vakit, saat ve geri sayım. */
  private void cubuk() {
    float cy = h / 2 - 1, ic = Math.min(36, h - 20), x = 13 + ic / 2;
    circle(x, cy, ic / 2, alpha(m.accent, m.light ? 40 : 48));
    icon(m.nextIndex, x, cy, ic * 0.55f, m.accent);
    float l = 13 + ic + 11;
    float size = countdownSize(Math.min(25, h * 0.42f) * m.scaleCap(1.1f), w * 0.4f);
    boolean wide = w >= 190;
    float right = w - 17, room = wide ? right - l - measure("0:00:00", size, 2) - 12 : right - l;
    fitText(m.nextLabel, l, cy - 1.5f, 16.5f * m.scaleCap(1.1f), 11, room, m.text, 0, 2);
    fitText("Vakit " + m.nextTime, l, cy + 14.5f, 12.5f * m.scaleCap(1.1f), 9, room, m.accent, 0, 1);
    if (wide) countdown(right, cy + size * 0.36f, size, 2, m.text);
    if (h > 50) bar(l, h - 8.5f, right, 2.6f, m.progress);
  }

  /** Altı vakit yan yana. */
  private void serit() {
    float ph = Math.min(h - 14, 54);
    if (h > 92) {
      icon(m.nextIndex, 24, 25, 15, m.accent);
      float size = countdownSize(22 * m.scaleCap(1.1f), w * 0.4f);
      fitText(m.nextLabel + " " + m.nextTime, 38, 30, 14.5f, 10, w * 0.5f, m.text, 0, 1);
      countdown(w - 17, 32, size, 2, m.accent);
      columns(9, w - 9, 44, Math.min(h - 54, 58));
    } else columns(9, w - 9, (h - ph) / 2, ph);
  }

  /** Hicrî gün ve yaklaşan mübarek gün. */
  private void hicri() {
    boolean wide = w > h * 1.5f;
    float pad = 17, s = Math.min(w, h);
    float big = wide ? Math.min(66, h * 0.5f) : s * 0.4f;
    if (wide) {
      float x = pad + 2, y = h / 2 + big * 0.36f;
      float tw = text(m.hijriDay, x, y, big, m.text, 0, 2);
      float l = x + tw + 15, room = w - l - pad;
      stroke(alpha(m.accent, 90), 1.2f);
      c.drawLine(l - 7, h / 2 - big * 0.34f, l - 7, h / 2 + big * 0.36f, p);
      l += 5;
      fitText(m.hijriMonth + " " + m.hijriYear, l, h / 2 - 16, 18 * m.scaleCap(1.1f), 12, room - 5, m.accent, 0, 2);
      fitText(m.gregorian, l, h / 2 + 3, 13 * m.scaleCap(1.1f), 10, room - 5, m.text, 0, 0);
      event(l, h / 2 + 14, room - 5, 0);
    } else {
      text(m.weekday, w / 2, pad + 7, s * 0.08f, m.muted, 1, 1);
      text(m.hijriDay, w / 2, h * 0.52f, big, m.text, 1, 2);
      fitText(m.hijriMonth + " " + m.hijriYear, w / 2, h * 0.655f, s * 0.105f * m.scaleCap(1.1f), 10, w - pad * 2, m.accent, 1, 1);
      event(w / 2, h - pad - 20, w - 22, 1);
    }
  }

  /** "Miraç Kandili · 5 gün" hapı */
  private void event(float x, float top, float room, int align) {
    if (m.event.isEmpty()) return;
    String s = m.eventDays <= 0 ? m.event + " · bugün" : m.event + " · " + m.eventDays + " gün";
    float size = 11.5f * m.scaleCap(1.1f);
    while (size > 8.5f && measure(s, size, 1) + 18 > room) size -= 0.5f;
    float tw = Math.min(room, measure(s, size, 1) + 18), l = align == 1 ? x - tw / 2 : x;
    rr(l, top, l + tw, top + 23, 11.5f, alpha(m.accent, m.light ? 38 : 44));
    fitText(s, l + tw / 2, top + 11.5f + size * 0.36f, size, 8, tw - 12, m.accent, 1, 1);
  }

  /** Ayet ve dua: Arapça, anlam ve kaynak; alana göre küçülür. */
  private void passage(String title, String arabic, String meaning, String ref) {
    float pad = 18, room = w - pad * 2;
    float y = 26;
    fitText(title, pad, y, 12.5f, 10, room * 0.62f, m.accent, 0, 1);
    fitText(ref, w - pad, y, 11.5f, 9, room * 0.36f, m.muted, 2, 0);
    float top = 34, bottom = h - 13;
    float k = m.scaleCap(1.3f);
    for (float f = 1.12f; ; f -= 0.06f) {
      float as = 23 * f * k, ms = Math.max(11.5f, 15 * f * k);
      List<String> a = h < 92 ? new ArrayList<String>() : wrapArabic(arabic, as, room);
      font(ms, 0);
      List<String> t = wrap("“" + meaning + "”", room);
      float ah = a.isEmpty() ? 0 : a.size() * as * 1.75f + 7, th = t.size() * ms * 1.32f;
      boolean last = f < 0.62f;
      if (last && ah + th > bottom - top) {
        // Hâlâ sığmıyorsa Arapça yerine anlam öncelikli
        a = new ArrayList<String>();
        ah = 0;
        int max = Math.max(1, (int) ((bottom - top) / (ms * 1.32f)));
        if (t.size() > max) {
          t = new ArrayList<String>(t.subList(0, max));
          t.set(max - 1, t.get(max - 1).replaceAll("[,;.]?\\s*\\S*$", "") + "…”");
        }
        th = t.size() * ms * 1.32f;
      }
      if (ah + th <= bottom - top || last) {
        float yy = top + (bottom - top - ah - th) / 2;
        for (String line : a) {
          arabicFont(as);
          p.setColor(m.text);
          c.drawText(line, w - pad - p.measureText(line), yy + as * 1.2f, p);
          yy += as * 1.75f;
        }
        if (!a.isEmpty()) yy += 7;
        for (String line : t) {
          text(line, pad, yy + ms, ms, a.isEmpty() ? m.text : alpha(m.text, 225), 0, 0);
          yy += ms * 1.32f;
        }
        return;
      }
    }
  }

  private void arabicFont(float size) {
    reset();
    p.setTextSize(size);
    p.setTypeface(m.arabic != null ? m.arabic : Typeface.create("serif", Typeface.NORMAL));
  }

  private List<String> wrapArabic(String s, float size, float room) {
    arabicFont(size);
    return wrap(s, room);
  }

  /** Geçerli yazı tipiyle kelimelerden böler */
  private List<String> wrap(String s, float room) {
    List<String> out = new ArrayList<String>();
    StringBuilder line = new StringBuilder();
    for (String word : s.trim().split("\\s+")) {
      String next = line.length() == 0 ? word : line + " " + word;
      if (line.length() > 0 && p.measureText(next) > room) {
        out.add(line.toString());
        line = new StringBuilder(word);
      } else line = new StringBuilder(next);
    }
    if (line.length() > 0) out.add(line.toString());
    return out;
  }

  /** Günün ismi. */
  private void esma() {
    boolean wide = w > h * 1.5f;
    float cx = wide ? w * 0.27f : w / 2, s = Math.min(w, h);
    float size = s * (wide ? 0.34f : 0.27f), room = wide ? w * 0.42f : w - 30;
    arabicFont(size);
    while (size > 14 && p.measureText(m.esmaArabic) > room) arabicFont(size -= 1);
    float ay = wide ? h / 2 + size * 0.28f : h * 0.42f;
    glow(cx, ay - size * 0.3f, s * 0.36f, m.accent, 40);
    arabicFont(size);
    p.setColor(m.accent);
    c.drawText(m.esmaArabic, cx - p.measureText(m.esmaArabic) / 2, ay, p);
    if (wide) {
      float l = w * 0.5f + 4, r = w - 18 - l;
      fitText(m.esmaName, l, h / 2 - 12, 19 * m.scaleCap(1.1f), 12, r, m.text, 0, 2);
      lines(m.esmaMeaning, l, h / 2 + 6, 13 * m.scaleCap(1.1f), r, 3, 0);
    } else {
      fitText(m.esmaName, cx, h * 0.62f, s * 0.115f * m.scaleCap(1.1f), 11, w - 26, m.text, 1, 2);
      lines(m.esmaMeaning, cx, h * 0.62f + s * 0.105f, Math.max(10.5f, s * 0.073f), w - 28, h > 150 ? 3 : 2, 1);
    }
  }

  private void lines(String s, float x, float y, float size, float room, int max, int align) {
    font(size, 0);
    List<String> t = wrap(s, room);
    for (int i = 0; i < Math.min(max, t.size()); i++) {
      String line = t.get(i);
      if (i == max - 1 && t.size() > max) line = line.replaceAll("[,;.]?\\s*\\S*$", "") + "…";
      text(line, x, y + i * size * 1.3f, size, m.muted, align, 0);
    }
  }

  /** Bugünün beş vakti: kılınanlar dolu. */
  private void takip() {
    float pad = 17;
    int done = 0;
    for (boolean b : m.prayed) if (b) done++;
    boolean tall = h > 92;
    float top = tall ? 45 : 8;
    if (tall) {
      text("Bugünkü namazlar", pad, 28, 14, m.text, 0, 1);
      text(m.streak > 0 ? m.streak + " gün seri" : done + "/5", w - pad, 28, 13, m.accent, 2, 2);
    }
    float cw = (w - pad * 2 + 10) / 5, r = Math.min(cw * 0.36f, (h - top - 26) / 2);
    float cy = top + r + 1;
    for (int i = 0; i < 5; i++) {
      float x = pad - 5 + cw * (i + 0.5f);
      if (m.prayed[i]) {
        glow(x, cy, r * 1.5f, m.accent, 60);
        circle(x, cy, r, m.accent);
        stroke(m.onAccent, Math.max(2, r * 0.17f));
        Path k = new Path();
        k.moveTo(x - r * 0.4f, cy + r * 0.03f);
        k.lineTo(x - r * 0.1f, cy + r * 0.33f);
        k.lineTo(x + r * 0.43f, cy - r * 0.3f);
        c.drawPath(k, p);
      } else {
        circle(x, cy, r, alpha(m.text, 20));
        stroke(alpha(m.text, 80), 1.3f);
        c.drawCircle(x, cy, r - 0.6f, p);
        icon(i == 0 ? 0 : i + 1, x, cy, r * 0.95f, alpha(m.text, 120));
      }
      text(NAMAZ[i], x, cy + r + 14, Math.min(11.5f, cw * 0.21f), m.prayed[i] ? m.accent : m.muted, 1, m.prayed[i] ? 1 : 0);
    }
  }

  // ---- Kilit ekranı ----------------------------------------------------------------------------------------------

  private static final int[][] PAPER_SKY = {{0xFF101A44, 0xFF4A4384, 0xFFD98F7E}, {0xFF0E5A86, 0xFF3F93B8, 0xFFA9D3DC}, {0xFF2B5876, 0xFFB98A5A, 0xFFF0BE72}, {0xFF2A1440, 0xFFA33A4C, 0xFFF2935C}, {0xFF04061A, 0xFF111A4A, 0xFF33417F}};

  /** Kilit ekranı duvar kâğıdı: üstte saate yer kalır, kart ortada ya da altta durur. Sayaç yoktur (resim her vakitte yenilenir). */
  private void paper() {
    String bg = m.paperBg;
    int warm = 0xFFFFE3AE;
    if ("foto".equals(bg) && m.photo != null) {
      float k = Math.max(w / m.photo.getWidth(), h / m.photo.getHeight());
      float pw = m.photo.getWidth() * k, ph = m.photo.getHeight() * k;
      reset();
      p.setFilterBitmap(true);
      c.drawBitmap(m.photo, null, new RectF((w - pw) / 2, (h - ph) / 2, (w + pw) / 2, (h + ph) / 2), p);
      p.setShader(new LinearGradient(0, 0, 0, h, new int[] {0x66000000, 0x1A000000, 0x80000000}, new float[] {0, 0.4f, 1}, Shader.TileMode.CLAMP));
      c.drawRect(0, 0, w, h, p);
    } else if ("tema".equals(bg) || "zumrut".equals(bg) || "siyah".equals(bg)) {
      int a = "tema".equals(bg) ? (m.light ? 0xFF3A2F22 : m.bg) : "zumrut".equals(bg) ? 0xFF0E4A3A : 0xFF000000;
      int b = "tema".equals(bg) ? (m.light ? 0xFF14100B : m.bg2) : "zumrut".equals(bg) ? 0xFF03120D : 0xFF000000;
      if ("tema".equals(bg) && !m.light) warm = m.accent;
      reset();
      p.setShader(new LinearGradient(0, 0, w * 0.4f, h, a, b, Shader.TileMode.CLAMP));
      c.drawRect(0, 0, w, h, p);
      if (!"siyah".equals(bg)) {
        glow(w * 0.85f, h * 0.06f, w * 0.9f, warm, 60);
        pattern(alpha(warm, 20));
      }
    } else {
      int k = "gece".equals(bg) ? 4 : m.period;
      paperSky(k);
    }
    reset();
    // Kart
    float cw = Math.min(w - 32, 420), l = (w - cw) / 2, r = l + cw;
    boolean plain = "sade".equals(m.paperContent), passage = "ayet".equals(m.paperContent) || "dua".equals(m.paperContent), name = "esma".equals(m.paperContent);
    int keepText = m.text, keepMuted = m.muted, keepAccent = m.accent;
    boolean keepLight = m.light;
    m.text = 0xFFFFFFFF;
    m.muted = 0xBFFFFFFF;
    m.accent = warm;
    m.light = false;
    List<String> body = new ArrayList<String>();
    float size = 17, pad = 20;
    if (passage) {
      String words = "ayet".equals(m.paperContent) ? m.ayetMeaning : m.duaMeaning;
      for (; size > 12; size -= 1) {
        font(size, 1);
        body = wrap("“" + words + "”", cw - pad * 2);
        if (body.size() * size * 1.38f <= h * 0.17f) break;
      }
      int max = Math.max(1, (int) (h * 0.17f / (size * 1.38f)));
      if (body.size() > max) {
        body = new ArrayList<String>(body.subList(0, max));
        body.set(max - 1, body.get(max - 1).replaceAll("[,;.]?\\s*\\S*$", "") + "…”");
      }
    }
    float ch = !m.ready ? 84 : plain ? 128 : passage ? 42 + body.size() * size * 1.38f + 30 + 62 : name ? 214 : 206;
    // En altta fener ve kamera düğmeleri, parmak izi durur
    float top = Math.min(h * m.paperTop, h * 0.86f - ch);
    rr(l, top, r, top + ch, 28, "foto".equals(bg) ? 0xB3060A14 : 0x99060A14);
    p.setShader(new LinearGradient(0, top, 0, top + ch * 0.6f, 0x2BFFFFFF, 0x05FFFFFF, Shader.TileMode.CLAMP));
    c.drawRoundRect(new RectF(l, top, r, top + ch), 28, 28, p);
    stroke(0x4DFFFFFF, 1f);
    c.drawRoundRect(new RectF(l + 0.5f, top + 0.5f, r - 0.5f, top + ch - 0.5f), 27.5f, 27.5f, p);
    String hijri = (m.hijriDay + " " + m.hijriMonth + " " + m.hijriYear).trim();
    if (!m.ready) {
      text("Taha", w / 2, top + 38, 20, 0xFFFFFFFF, 1, 2);
      text("Vakitler için uygulamayı aç", w / 2, top + 60, 13, m.muted, 1, 0);
    } else if (plain) {
      fitText(hijri, w / 2, top + 30, 14, 10, cw - pad * 2, m.muted, 1, 1);
      fitText(m.nextLabel + " " + m.nextTime, w / 2, top + 80, 42, 24, cw - pad * 2, 0xFFFFFFFF, 1, 2);
      fitText(m.location, w / 2, top + 107, 13, 10, cw - pad * 2, warm, 1, 1);
    } else if (passage) {
      String title = "ayet".equals(m.paperContent) ? "Günün ayeti" : m.duaTitle.isEmpty() ? "Günün duası" : m.duaTitle;
      fitText(title, l + pad, top + 30, 14, 10, cw * 0.5f, warm, 0, 2);
      fitText(hijri, r - pad, top + 30, 12.5f, 9, cw * 0.4f, m.muted, 2, 0);
      float y = top + 42;
      for (String line : body) {
        text(line, l + pad, y + size, size, 0xFFFFFFFF, 0, 1);
        y += size * 1.38f;
      }
      fitText("ayet".equals(m.paperContent) ? m.ayetRef : m.duaRef, l + pad, y + 16, 12.5f, 9, cw - pad * 2, m.muted, 0, 0);
      columns(l + 8, r - 8, top + ch - 56, 48);
    } else if (name) {
      float as = 50;
      arabicFont(as);
      while (as > 20 && p.measureText(m.esmaArabic) > cw - 60) arabicFont(as -= 1);
      p.setColor(warm);
      c.drawText(m.esmaArabic, w / 2 - p.measureText(m.esmaArabic) / 2, top + 70, p);
      fitText(m.esmaName, w / 2, top + 106, 18, 12, cw - pad * 2, 0xFFFFFFFF, 1, 2);
      lines(m.esmaMeaning, w / 2, top + 125, 12.5f, cw - pad * 2, 2, 1);
      columns(l + 8, r - 8, top + ch - 56, 48);
    } else {
      fitText(hijri, l + pad, top + 31, 15, 10, cw * 0.55f, 0xFFFFFFFF, 0, 2);
      String[] place = m.location.split(",");
      fitText(place[place.length - 1].trim(), r - pad, top + 31, 13, 9, cw * 0.32f, warm, 2, 1);
      float gw = (cw - 24) / 3, gh = 72;
      for (int i = 0; i < 6; i++) {
        float x = l + 12 + gw * (i % 3), y = top + 46 + (gh + 4) * (i / 3);
        boolean on = m.highlight(i);
        if (on) rr(x + 3, y, x + gw - 3, y + gh, 18, alpha(warm, 62));
        int col = on ? warm : m.passed(i) ? 0x99FFFFFF : 0xFFFFFFFF;
        text(LABELS[i], x + gw / 2, y + 28, 14, col, 1, 1);
        text(m.times[i], x + gw / 2, y + 54, 22, col, 1, 2);
      }
    }
    m.text = keepText;
    m.muted = keepMuted;
    m.accent = keepAccent;
    m.light = keepLight;
  }

  private void paperSky(int k) {
    boolean night = k == 0 || k == 4;
    reset();
    p.setShader(new LinearGradient(0, 0, 0, h, new int[] {PAPER_SKY[k][0], PAPER_SKY[k][1], PAPER_SKY[k][2]}, new float[] {0, 0.6f, 1}, Shader.TileMode.CLAMP));
    c.drawRect(0, 0, w, h, p);
    reset();
    if (night) for (int i = 0; i < 110; i++) circle(rnd(i, 12.9898) * w, rnd(i, 78.233) * h * 0.7f, i % 9 == 0 ? 1.5f : i % 3 == 0 ? 1f : 0.65f, alpha(0xFFFFFFFF, 80 + (i % 5) * 34));
    float mw = w * 1.28f, mh = mw * 0.52f, ml = w / 2 - mw * 0.6f;
    int light = k == 3 ? 0xFFFFD0A3 : 0xFFF7DDB0;
    glow(w / 2, h - mh * 0.7f, w * 0.75f, light, night ? 90 : 120);
    if (m.mosque == null) return;
    reset();
    p.setFilterBitmap(true);
    p.setColorFilter(new PorterDuffColorFilter(night ? 0xFF050714 : 0xFF0B1420, PorterDuff.Mode.SRC_IN));
    c.drawBitmap(m.mosque, null, new RectF(ml, h - mh, ml + mw, h), p);
    if (m.windows != null && (night || k == 3)) {
      p.setColorFilter(new PorterDuffColorFilter(light, PorterDuff.Mode.SRC_IN));
      c.drawBitmap(m.windows, null, new RectF(ml, h - mh, ml + mw, h), p);
    }
    reset();
  }

  /** Sekiz köşeli yıldızlardan ince desen */
  private void pattern(int color) {
    float s = w / 4;
    stroke(color, 1f);
    for (int row = 0; row * s < h + s; row++) for (int col = 0; col < 5; col++) {
      float x = col * s, y = row * s;
      for (int q = 0; q < 2; q++) {
        Path a = new Path();
        for (int i = 0; i < 4; i++) {
          double an = Math.PI / 2 * i + q * Math.PI / 4;
          float px = x + (float) Math.cos(an) * s * 0.42f, py = y + (float) Math.sin(an) * s * 0.42f;
          if (i == 0) a.moveTo(px, py);
          else a.lineTo(px, py);
        }
        a.close();
        c.drawPath(a, p);
      }
    }
  }
}
