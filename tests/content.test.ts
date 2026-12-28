import { expect, test } from 'vitest';
import { textSize } from '@/constants/typography';
import { CUSTOM_THEMES, THEME_OPTIONS } from '@/constants/theme';
import { getUpcomingEvents } from '@/services/eventsService';
import { migrateQuranCache } from '@/services/quranService';
import { splitBasmala } from '@/services/quranText';
import { mergeStations, radioKind } from '@/services/radioService';
import { luminance } from '@/services/widgetStyle';
import { memory } from './stubs/async-storage';
import { files } from './stubs/file-system';

const B = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

test('besmele yalnızca ayete ekli geldiği surelerde ayrılır', () => {
  expect(splitBasmala(112, 1, `${B} قُلْ هُوَ ٱللَّهُ أَحَدٌ`)).toEqual({ basmala: B, text: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ' });
  expect(splitBasmala(97, 1, 'بِّسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ إِنَّآ أَنزَلْنَـٰهُ').text).toBe('إِنَّآ أَنزَلْنَـٰهُ');
  expect(splitBasmala(1, 1, `\uFEFF${B}`)).toEqual({ basmala: null, text: B });
  expect(splitBasmala(9, 1, 'بَرَآءَةٌ مِّنَ ٱللَّهِ وَرَسُولِهِۦٓ إِلَى').basmala).toBeNull();
  expect(splitBasmala(27, 30, `إِنَّهُۥ مِن سُلَيْمَٰنَ وَإِنَّهُۥ ${B}`).basmala).toBeNull();
});

test('eski sure kayıtları ayar veritabanından dosyaya taşınır', async () => {
  memory.set('nur.quran.surah.v2.112', JSON.stringify({ meta: { number: 112 }, ayahs: [{ numberInSurah: 1 }] }));
  memory.set('nur.settings.v1', '{}');
  await migrateQuranCache();
  expect([...memory.keys()]).toEqual(['nur.settings.v1']);
  expect(JSON.parse(files.get('doc/kuran/112.json')!).meta.number).toBe(112);
});

test('yarım kalan takvim önbelleğe yazılmaz', async () => {
  await getUpcomingEvents(1448);
  expect(memory.has('nur.events.v1')).toBe(false);
});

test('yazı boyutu: sınıf varyantı, style sınıfı ezer; ölçek uygulanır', () => {
  expect(textSize('body', 'mt-1 text-4xl font-bold', undefined, 1).fontSize).toBe(36);
  expect(textSize('body', '', undefined, 1.25)).toEqual({ fontSize: 20, lineHeight: 30 });
  expect(textSize('muted', 'text-lg', { fontSize: 22 }, 1).fontSize).toBe(22);
});

test('radyo türü ve yinelenen yayınlar', () => {
  const st = (name: string, tags: string, url = name) => ({ id: name, name, country: 'TR', tags, url });
  expect([radioKind(st('Mekke', 'quran, mp3')), radioKind(st('X', 'ilahi, tr')), radioKind(st('Y', 'islam'))]).toEqual(['kuran', 'ilahi', 'sohbet']);
  expect(mergeStations([st('a', '', 'u')], [st('b', '', 'u'), st('c', '', 'v')]).map((s) => s.name)).toEqual(['a', 'c']);
});

test('her temada düğme yazısı okunur', () => {
  expect(new Set(THEME_OPTIONS.map((t) => t.id)).size).toBe(THEME_OPTIONS.length);
  for (const [id, t] of Object.entries(CUSTOM_THEMES)) {
    const [a, b] = [luminance(t.accent), luminance(t.onAccent)];
    expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), id).toBeGreaterThan(4);
  }
});
