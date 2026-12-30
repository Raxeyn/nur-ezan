/** Ana ekranın üst bölümü (geri sayım + vakitler) için görünümler. Renkler seçili temadan gelir. */
export type HomeViewId = 'ufuk' | 'halka' | 'kadran' | 'siluet' | 'mihrap' | 'cini' | 'akis' | 'yazi' | 'takvim' | 'tespih';

export const DEFAULT_HOME_VIEW: HomeViewId = 'ufuk';

/** Herkese açık görünümler; diğerleri Premium */
export const FREE_HOME_VIEWS: HomeViewId[] = ['ufuk', 'halka', 'yazi'];

export const HOME_VIEWS: { id: HomeViewId; label: string; hint: string }[] = [
  { id: 'ufuk', label: 'Ufuk', hint: 'Güneşin gün boyu izlediği yol' },
  { id: 'halka', label: 'Halka', hint: 'Dolan halka ve vakit listesi' },
  { id: 'kadran', label: 'Kadran', hint: '24 saatlik vakit saati' },
  { id: 'siluet', label: 'Silüet', hint: 'Günün saatine göre değişen gökyüzü' },
  { id: 'mihrap', label: 'Mihrap', hint: 'Kemer ve kandil' },
  { id: 'cini', label: 'Çini', hint: 'Sekiz köşeli yıldız deseni' },
  { id: 'akis', label: 'Akış', hint: 'Günün zaman çizgisi' },
  { id: 'yazi', label: 'Büyük Yazı', hint: 'Uzaktan okunan sade görünüm' },
  { id: 'takvim', label: 'Takvim Yaprağı', hint: 'Duvar takvimi gibi' },
  { id: 'tespih', label: 'Tespih', hint: 'Vakte doğru dolan 33 tane' },
];
