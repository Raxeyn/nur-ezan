// @ts-expect-error Node türleri projede yok; test yalnızca dosya okur
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { WIDGETS } from '@/constants/widgets';
import { DEFAULT_SETTINGS, normalizeSettings } from '@/services/settings';
import { luminance, resolveWidgetStyle, WIDGET_LOOKS } from '@/services/widgetStyle';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('widget listesi uygulamada, Java kodunda ve eklentide aynı', () => {
  const kinds = WIDGETS.map((w) => w.kind).sort();
  const java = [...read('widgets/android/java/NurWidgets.java').matchAll(/new Def\((\w+)\.class, "(\w+)"/g)];
  const plugin = [...read('plugins/withAndroidWidget.js').matchAll(/name: '(\w+)', kind: '(\w+)'/g)];
  expect(java.map((m) => m[2]).sort()).toEqual(kinds);
  expect(plugin.map((m) => `${m[1]}:${m[2]}`).sort()).toEqual(java.map((m) => `${m[1]}:${m[2]}`).sort());
});

test('eski widget ayarı yeni görünüme taşınır, bozuk değer varsayılana döner', () => {
  const old = normalizeSettings({ widget: { design: 'sade', bgColor: '#000000', bgOpacity: 60, showCountdown: false } });
  expect(old.widget).toEqual({ look: 'siyah', opacity: 60, textScale: 'normal', showCountdown: false });
  expect(normalizeSettings({ widget: { look: 'x', opacity: NaN } }).widget).toEqual(DEFAULT_SETTINGS.widget);
});

test('ana ekran bölümleri: sıra sabit, tanınmayan bölüm atılır, hepsi kapatılabilir', () => {
  expect(normalizeSettings({}).homeSections).toEqual(['kisayol', 'gunun']);
  expect(normalizeSettings({ homeSections: ['taha', 'x', 'kisayol'] }).homeSections).toEqual(['kisayol', 'taha']);
  expect(normalizeSettings({ homeSections: [] }).homeSections).toEqual([]);
});

test('her widget zemininde yazı ve vurgu okunur', () => {
  const contrast = (a: string, b: string) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  for (const l of WIDGET_LOOKS) {
    const st = resolveWidgetStyle({ ...DEFAULT_SETTINGS, widget: { ...DEFAULT_SETTINGS.widget, look: l.id } });
    for (const bg of [st.bg, st.bg2]) {
      expect(contrast(st.text, bg), l.id).toBeGreaterThan(7);
      expect(contrast(st.accent, bg), l.id).toBeGreaterThan(4);
    }
  }
});

test('sade ana ekrana geçiş: dokunulmamış bölümler azalır, kullanıcının seçimi korunur; kilit kartı ayarı güvenli okunur', async () => {
  const { normalizeSettings } = await import('@/services/settings');
  const old = (homeSections: string[], uiVersion = 2) => normalizeSettings({ homeSections, uiVersion, appTheme: 'vakit' } as never);
  expect(old(['kisayol', 'bugun', 'gunun']).homeSections).toEqual(['kisayol', 'gunun']);
  expect(old(['kisayol', 'bugun', 'gunun', 'kart']).homeSections).toEqual(['kisayol', 'bugun', 'gunun', 'kart']);
  expect(old(['kisayol', 'bugun', 'gunun'], 3).homeSections).toEqual(['kisayol', 'bugun', 'gunun']);
  expect(old([]).appTheme).toBe('vakit');
  const paper = (p: unknown) => normalizeSettings({ paper: p } as never).paper;
  expect(paper(undefined)).toEqual({ enabled: false, content: 'vakitler', bg: 'gok', place: 'orta' });
  expect(paper({ enabled: true, content: 'x', bg: 'foto', place: 'alt' })).toEqual({ enabled: true, content: 'vakitler', bg: 'gok', place: 'alt' });
  expect(paper({ enabled: true, content: 'ayet', bg: 'foto', photo: 'file:///a' }).bg).toBe('foto');
});
