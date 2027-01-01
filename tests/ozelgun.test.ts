import { expect, test } from 'vitest';
import { officialKandil, withOfficialDays } from '@/data/diniGunler';
import { TEBRIKLER } from '@/data/kartlar';
import { specialDayFor } from '@/services/greeting';
import { specialDayMessages } from '@/services/notificationService';

const at = (ms: number) => new Date(ms).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

test('kandil: bir akşam önce haber, günü sabahı tebrik; dokununca o günün kartı', () => {
  const [ev] = withOfficialDays([]);
  expect(ev).toMatchObject({ name: 'Miraç Kandili', date: '2027-01-04', kind: 'kandil' });
  const [eve, day] = specialDayMessages(ev);
  expect([at(eve.at), at(day.at)]).toEqual(['03/01 20:00', '04/01 09:30']);
  expect(eve.title).toContain('Yarın Miraç Kandili');
  expect(eve.body).toContain('Oruç');
  expect(day).toMatchObject({ title: 'Hayırlı Kandiller 🕌', kart: 'mirac' });
  const kadir = withOfficialDays([]).find((e) => e.name === 'Kadir Gecesi')!;
  expect(specialDayMessages(kadir)[0].body).not.toContain('Oruç');
});

test('resmî liste hesaplanan tarihin yerine geçer; diğer yıllar ve günler kalır', () => {
  const list = withOfficialDays([
    { id: 'mirac-1448', name: 'Miraç Kandili', date: '2027-01-05', kind: 'kandil' },
    { id: 'asure-1449', name: 'Aşure Günü', date: '2027-06-15', kind: 'diger' },
    { id: 'berat-1449', name: 'Berat Kandili', date: '2028-01-11', kind: 'kandil' },
  ]);
  expect(list.filter((e) => e.name === 'Miraç Kandili').map((e) => e.date)).toEqual(['2027-01-04', '2027-12-24']);
  expect(list.some((e) => e.name === 'Aşure Günü') && list.some((e) => e.date === '2028-01-11')).toBe(true);
  expect(new Set(list.map((e) => e.id)).size).toBe(list.length);
  expect(officialKandil('2026-12-10')).toBeUndefined();
});

test('ana ekran da resmî güne uyar ve her bildirimin kart şablonu vardır', () => {
  const recep = (day: number) => ({ day, month: 7, year: 1448 });
  expect(specialDayFor(new Date(2027, 0, 4, 10), recep(25), recep(26))?.id).toBe('mirac');
  expect(specialDayFor(new Date(2027, 0, 5, 10), recep(26), recep(27))).toBeNull();
  const ids = TEBRIKLER.map((t) => t.id);
  for (const e of withOfficialDays([])) for (const m of specialDayMessages(e)) if (m.kart) expect(ids).toContain(m.kart);
  expect(ids).toContain('cuma');
});

test('cuma tebriği akşam ezanıyla biter, cumartesi görünmez', () => {
  const hijri = { day: 23, month: 7, year: 1448 };
  const title = (d: number, h: number, m = 0) => specialDayFor(new Date(2027, 0, d, h, m), hijri, { ...hijri, day: 24 }, '17:53')?.id;
  expect([title(1, 0), title(1, 17, 52), title(1, 17, 53), title(1, 20, 56), title(2, 9)]).toEqual(['cuma', 'cuma', undefined, undefined, undefined]);
});
