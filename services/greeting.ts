/**
 * Ana ekran karşılaması: saate göre selamlama + hicrî/miladi takvime göre özel gün mesajı.
 * Saf fonksiyonlar (ağ/depolama yok): vakit önbelleğindeki hicrî tarihle çevrimdışı da çalışır.
 */

import { officialKandil } from '@/data/diniGunler';

export type GreetingPeriod = 'gece' | 'seher' | 'sabah' | 'gun' | 'aksam';

export interface Greeting {
  period: GreetingPeriod;
  /** "Günaydın" */
  text: string;
  /** Kısa dilek / hatırlatma */
  sub: string;
}

export interface HijriLite {
  day: number;
  month: number;
  year?: number;
}

export interface SpecialDay {
  id: string;
  emoji: string;
  title: string;
  message: string;
}

/**
 *  00–03 İyi geceler · 04–06 Hayırlı sabahlar (seher) · 07–11 Günaydın · 12–17 İyi günler
 *  18–21 İyi akşamlar · 22–23 İyi geceler
 */
export function greetingFor(now: Date): Greeting {
  const h = now.getHours();
  if (h < 4) return { period: 'gece', text: 'İyi geceler', sub: 'Gecenin bu saatleri dua için kıymetlidir.' };
  if (h < 7) return { period: 'seher', text: 'Hayırlı sabahlar', sub: 'Seher vakti bereketlidir; güne besmeleyle başla.' };
  if (h < 12) return { period: 'sabah', text: 'Günaydın', sub: 'Güzel bir güne “Bismillah” ile başla.' };
  if (h < 18) return { period: 'gun', text: 'İyi günler', sub: 'Gün boyu huzur ve bereket seninle olsun.' };
  if (h < 22) return { period: 'aksam', text: 'İyi akşamlar', sub: 'Akşamın huzuru gönlüne dolsun.' };
  return { period: 'gece', text: 'İyi geceler', sub: 'Günü şükürle kapat, dualarla uyu.' };
}

/** "Günaydın, Ahmet" — isim/hitap boşsa yalnızca selam. */
export function formatGreeting(greeting: Greeting, userName?: string): string {
  const name = (userName ?? '').trim();
  return name ? `${greeting.text}, ${name}` : greeting.text;
}

const KANDILLER: { month: number; day: number; id: string; name: string }[] = [
  { month: 3, day: 12, id: 'mevlid', name: 'Mevlid Kandili' },
  { month: 7, day: 27, id: 'mirac', name: 'Miraç Kandili' },
  { month: 8, day: 15, id: 'berat', name: 'Berat Kandili' },
  { month: 9, day: 27, id: 'kadir', name: 'Kadir Gecesi' },
];

/** Yarının hicrî günü verilmemişse bugünden türetir (ay sonuna yakınsa bilinmez → undefined). */
function guessTomorrow(today: HijriLite): HijriLite | undefined {
  return today.day < 29 ? { day: today.day + 1, month: today.month, year: today.year } : undefined;
}

/**
 * Bugüne ait özel gün mesajı (yoksa null). Öncelik: Bayram > Arefe > Kandil > Ramazan > Cuma.
 * Kandiller, hicrî gününden bir önceki akşam idrak edildiği için "yarın" hicrî tarihine bakılır
 * (uygulamadaki Kandil bildirimleriyle aynı mantık).
 * Cuma tebriği akşam ezanına kadar görünür: dinen gün akşamla değişir, cuma akşamı artık cumartesidir.
 * @param today bugünün hicrî tarihi (vakit önbelleğinden)
 * @param tomorrow yarının hicrî tarihi (önbellekte varsa; yoksa bugünden tahmin edilir)
 */
export function specialDayFor(now: Date, today?: HijriLite, tomorrow?: HijriLite, aksam = '18:00'): SpecialDay | null {
  const [h, m] = aksam.split(':').map(Number);
  const isFriday = now.getDay() === 5 && now.getHours() * 60 + now.getMinutes() < h * 60 + m;
  const next = tomorrow ?? (today ? guessTomorrow(today) : undefined);

  if (today) {
    if (today.month === 10 && today.day >= 1 && today.day <= 3) {
      return {
        id: 'ramazan-bayrami',
        emoji: '🌙',
        title: 'Bayramınız Mübarek Olsun',
        message: `Ramazan Bayramı’nın ${today.day}. günü. Allah bayramınızı sevdiklerinizle huzur içinde geçirmeyi nasip etsin.`,
      };
    }
    if (today.month === 12 && today.day >= 10 && today.day <= 13) {
      return {
        id: 'kurban-bayrami',
        emoji: '🐑',
        title: 'Kurban Bayramınız Mübarek Olsun',
        message: 'Allah kurbanlarınızı ve ibadetlerinizi kabul etsin; bayramınız hayırlara vesile olsun.',
      };
    }
  }

  if (next) {
    if (next.month === 10 && next.day === 1) {
      return {
        id: 'ramazan-arefe',
        emoji: '🌙',
        title: 'Arefe Günü',
        message: 'Yarın Ramazan Bayramı. Bugün oruçlu ve dualı geçirelim; arefeniz hayırlı olsun.',
      };
    }
    if (next.month === 12 && next.day === 10) {
      return {
        id: 'kurban-arefe',
        emoji: '🤲',
        title: 'Kurban Bayramı Arefesi',
        message: 'Yarın Kurban Bayramı. Arefe günü dualar kabul olur; arefeniz mübarek olsun.',
      };
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    // Diyanet'in listesi varsa o geçerlidir; yoksa hicrî hesaba bakılır
    const official = officialKandil(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
    const kandil = official === undefined ? KANDILLER.find((k) => k.month === next.month && k.day === next.day) : official;
    if (kandil) {
      return {
        id: kandil.id,
        emoji: '🕯️',
        title: `Hayırlı Kandiller · ${kandil.name}`,
        message: 'Bu mübarek gece dualarınız, tevbeleriniz ve ibadetleriniz kabul olsun.',
      };
    }
    // Regaib: Recep ayının ilk Cuma gecesi (Perşembe akşamı)
    if (official === undefined && next.month === 7 && next.day >= 1 && next.day <= 7 && now.getDay() === 4) {
      return {
        id: 'regaib',
        emoji: '🕯️',
        title: 'Hayırlı Kandiller · Regaib Kandili',
        message: 'Üç ayların başlangıcı Regaib Kandili mübarek olsun; dualarınız kabul olsun.',
      };
    }
  }

  if (today && today.month === 9) {
    return {
      id: 'ramazan',
      emoji: '🌙',
      title: 'Hayırlı Ramazanlar',
      message: `Ramazan’ın ${today.day}. günü. Oruçlarınız, dualarınız ve teravihleriniz kabul olsun.`,
    };
  }

  if (isFriday) {
    return {
      id: 'cuma',
      emoji: '🕌',
      title: 'Hayırlı Cumalar',
      message: 'Cumanız mübarek olsun. Salavat getirmeyi ve Kehf suresini okumayı unutmayın.',
    };
  }
  return null;
}
