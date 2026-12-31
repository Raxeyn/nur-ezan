/** Ana ekran widget'ları; tür adları NurWidgets.java ile aynıdır. w × h: varsayılan boyut (dp). */
export const WIDGETS = [
  { kind: 'ufuk', label: 'Ufuk', hint: 'Güneşin yolu ve bütün vakitler', w: 320, h: 160 },
  { kind: 'liste', label: 'Vakit Listesi', hint: 'Geri sayım ve günün altı vakti', w: 320, h: 160 },
  { kind: 'gokyuzu', label: 'Gökyüzü', hint: 'Vaktin göğü ve cami', w: 320, h: 160 },
  { kind: 'halka', label: 'Halka', hint: 'Vakit yaklaştıkça dolar', w: 155, h: 155 },
  { kind: 'sade', label: 'Sade', hint: 'Tek bakışta sıradaki vakit', w: 155, h: 155 },
  { kind: 'kadran', label: 'Kadran', hint: '24 saatlik vakit saati', w: 155, h: 155 },
  { kind: 'hicri', label: 'Hicrî Takvim', hint: 'Hicrî gün, yaklaşan kandil', w: 155, h: 155 },
  { kind: 'cubuk', label: 'Çubuk', hint: 'Sıradaki vakit ve geri sayım', w: 320, h: 70 },
  { kind: 'serit', label: 'Vakit Şeridi', hint: 'Altı vakit yan yana', w: 320, h: 70 },
  { kind: 'takip', label: 'Namaz Takibi', hint: 'Bugün kıldıkların ve serin', w: 320, h: 110 },
  { kind: 'ayet', label: 'Günün Ayeti', hint: 'Her gün yeni bir ayet', w: 320, h: 160 },
  { kind: 'dua', label: 'Günün Duası', hint: 'Her gün yeni bir dua', w: 320, h: 160 },
  { kind: 'esma', label: 'Günün İsmi', hint: 'Esmaül Hüsna’dan bir isim', w: 155, h: 155 },
] as const;
