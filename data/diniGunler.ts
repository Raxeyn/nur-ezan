import type { ReligiousEvent } from '@/services/eventsService';

/**
 * Diyanet'in ilan ettiği dini günler. Kandiller, listede yazan günün akşamı başlar. Hicrî hesap bazen bir gün kayabildiği
 * için bu yıllarda hesap yerine bu liste kullanılır; her yıl sonunda yeni yılı ekleyin.
 */
export const OFFICIAL_DAYS: Record<number, [id: string, name: string, monthDay: string, kind: ReligiousEvent['kind']][]> = {
  2027: [
    ['mirac', 'Miraç Kandili', '01-04', 'kandil'],
    ['berat', 'Berat Kandili', '01-22', 'kandil'],
    ['ramazan', 'Ramazan Başlangıcı', '02-08', 'ramazan'],
    ['kadir', 'Kadir Gecesi', '03-05', 'kandil'],
    ['ramazan-bayrami', 'Ramazan Bayramı', '03-09', 'bayram'],
    ['kurban-arefe', 'Kurban Bayramı Arefesi', '05-15', 'diger'],
    ['kurban-bayrami', 'Kurban Bayramı', '05-16', 'bayram'],
    ['mevlid', 'Mevlid Kandili', '08-13', 'kandil'],
    ['regaib', 'Regaib Kandili', '12-02', 'kandil'],
    ['mirac', 'Miraç Kandili', '12-24', 'kandil'],
  ],
};

const baseId = (id: string) => id.replace(/-\d+$/, '');

/** Hesaplanan takvimi, resmî listesi olan yıllarda o listeyle düzeltir. */
export function withOfficialDays(events: ReligiousEvent[]): ReligiousEvent[] {
  const kept = events.filter((e) => !OFFICIAL_DAYS[Number(e.date.slice(0, 4))]?.some(([id]) => id === baseId(e.id)));
  const official = Object.entries(OFFICIAL_DAYS).flatMap(([y, list]) => list.map(([id, name, md, kind]) => ({ id: `${id}-${y}${md.replace('-', '')}`, name, date: `${y}-${md}`, kind })));
  return [...kept, ...official].sort((a, b) => a.date.localeCompare(b.date));
}

/** O günün kandili. undefined: bu yıl için resmî liste yok. */
export function officialKandil(date: string): { id: string; name: string } | null | undefined {
  const list = OFFICIAL_DAYS[Number(date.slice(0, 4))];
  if (!list) return undefined;
  const k = list.find(([, , md, kind]) => kind === 'kandil' && md === date.slice(5));
  return k ? { id: k[0], name: k[1] } : null;
}
