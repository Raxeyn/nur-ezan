package __PACKAGE__.widget;

import android.graphics.Bitmap;
import android.graphics.Typeface;

/** Widget çizimine giren, çözümlenmiş veriler. {@link NurModelReader} doldurur; çizim kodu JSON ya da saat okumaz. */
final class NurModel {
  boolean ready;
  /** 0 seher, 1 gündüz, 2 ikindi, 3 akşam, 4 gece */
  int period = 4;
  int nowMin;
  /** İmsak, Güneş, Öğle, İkindi, Akşam, Yatsı */
  String[] times = {"--:--", "--:--", "--:--", "--:--", "--:--", "--:--"};
  int[] minutes = new int[6];
  /** Sıradaki namaz vakti (Güneş sayılmaz) */
  int nextIndex;
  boolean nextToday;
  long nextAt;
  long remaining;
  String nextLabel = "", nextTime = "";
  /** İçinde bulunulan vaktin ne kadarı geçti (0–1) */
  float progress;
  String location = "";

  String hijriDay = "", hijriMonth = "", hijriYear = "", gregorian = "", weekday = "", event = "";
  int eventDays;
  String ayetArabic = "", ayetMeaning = "", ayetRef = "";
  String duaTitle = "", duaArabic = "", duaMeaning = "", duaRef = "";
  String esmaArabic = "", esmaName = "", esmaMeaning = "";
  boolean[] prayed = new boolean[5];
  int streak;

  int bg = 0xFF0C1B17, bg2 = 0xFF05100D, bgAlpha = 255, text = 0xFFF7F1E3, muted = 0xB3F7F1E3, accent = 0xFFE9C88A, onAccent = 0xFF1A1206;
  float scale = 1f;
  boolean countdown = true, light;

  /** Kilit ekranı kartı: vakitler, ayet, dua, esma, sade */
  String paperContent = "vakitler";
  /** Zemin: gok (vaktin göğü), gece, tema, zumrut, siyah, foto */
  String paperBg = "gok";
  /** Kart ekranın alt yarısında mı (yoksa ortada) */
  /** Kartın üst kenarı (ekran yüksekliğinin oranı) */
  float paperTop = 0.6f;
  Bitmap photo;

  Bitmap mosque, windows;
  Typeface arabic;

  boolean highlight(int i) {
    return nextToday && i == nextIndex;
  }

  boolean passed(int i) {
    return minutes[i] <= nowMin;
  }

  /** İmsaktan yatsıya 0–1; dışarıda uçlarda kalır. */
  float dayRatio(int min) {
    float r = (min - minutes[0]) / (float) Math.max(1, minutes[5] - minutes[0]);
    return Math.max(0, Math.min(1, r));
  }

  /** Yazı ölçeği; dar alanlarda taşmasın diye üstten sınırlı. */
  float scaleCap(float max) {
    return Math.min(max, scale);
  }

  /** Yazı rengiyle zeminin opak karışımı (üst üste binen noktalar saydam görünmesin). */
  int solid(float k) {
    int out = 0xFF;
    for (int s = 16; s >= 0; s -= 8) {
      int a = (bg >> s) & 255, b = (text >> s) & 255;
      out = (out << 8) | Math.round(a + (b - a) * k);
    }
    return out;
  }

  /** Chronometer ile aynı biçim: "1:14:05", bir saatin altında "14:05" */
  String countdownText() {
    long s = Math.max(0, remaining / 1000);
    long hh = s / 3600, mm = (s % 3600) / 60, ss = s % 60;
    return hh > 0 ? String.format(java.util.Locale.US, "%d:%02d:%02d", hh, mm, ss) : String.format(java.util.Locale.US, "%02d:%02d", mm, ss);
  }
}
