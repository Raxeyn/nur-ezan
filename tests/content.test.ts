import { expect, test } from 'vitest';
import { textSize } from '@/constants/typography';
import { CUSTOM_THEMES, THEME_OPTIONS } from '@/constants/theme';
import { getUpcomingEvents } from '@/services/eventsService';
import { migrateQuranCache } from '@/services/quranService';
import { mergeStations, radioKind } from '@/services/radioService';
import { luminance } from '@/services/widgetStyle';
import { memory } from './stubs/async-storage';
import { files } from './stubs/file-system';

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

test('abdest ve gusülde her adımın resmi ve animasyonu var', async () => {
  // @ts-expect-error: node türleri uygulamaya eklenmez, yalnızca testte kullanılır
  const { existsSync, readFileSync } = await import('node:fs');
  const src = readFileSync('data/abdest.ts', 'utf8');
  const files = [...src.matchAll(/require\('\.\.\/(assets\/images\/abdest\/[^']+)'\)/g)].map((m) => m[1]);
  expect(files.length).toBe(36);
  for (const f of files) expect(existsSync(f), f).toBe(true);
  expect(src.match(/image: IMG\.(\w+), anim: ANIM\.\1,/g)).toHaveLength(23);
});

test('abdest ve gusülün her adımında ses kaydı var', async () => {
  // @ts-expect-error: node türleri uygulamaya eklenmez, yalnızca testte kullanılır
  const { existsSync, readFileSync } = await import('node:fs');
  const src: string = readFileSync('data/abdestSes.ts', 'utf8');
  const clips = new Map([...src.matchAll(/'([\w-]+)': require\('\.\.\/(assets\/audio\/abdest\/[^']+)'\)/g)].map((m) => [m[1], m[2]]));
  const guides = readFileSync('data/abdest.ts', 'utf8').split("  id: 'gusul',");
  const keys = ['abdest', 'gusul'].flatMap((g, i) => [...(guides[i] as string).matchAll(/\{ id: '(\w+)', title:/g)].map((m) => `${g}-${m[1]}`));
  expect(keys).toHaveLength(23);
  for (const k of keys) expect(existsSync(clips.get(k) ?? ''), k).toBe(true);
});
