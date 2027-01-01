/**
 * Taha Android ana ekran widget'larını prebuild sırasında
 * native projeye ekleyen Expo config plugin'i. Şablonlar: widgets/android/
 */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod, withGradleProperties, withStringsXml, AndroidConfig } = require('expo/config-plugins');

/** NurWidgets.java içindeki listeyle aynı */
const WIDGETS = [
  { name: 'NurPrayerWidget', kind: 'ufuk', label: 'Ufuk', desc: 'Güneşin gün boyu yolu, geri sayım ve bütün vakitler' },
  { name: 'NurListWidget', kind: 'liste', label: 'Vakit Listesi', desc: 'Büyük geri sayım ve günün altı vakti' },
  { name: 'NurSkyWidget', kind: 'gokyuzu', label: 'Gökyüzü', desc: 'Vaktin gökyüzü, cami ve geri sayım' },
  { name: 'NurRingWidget', kind: 'halka', label: 'Halka', desc: 'Vakit yaklaştıkça dolan halka' },
  { name: 'NurPlainWidget', kind: 'sade', label: 'Sade', desc: 'Tek bakışta sıradaki vakit' },
  { name: 'NurDialWidget', kind: 'kadran', label: 'Kadran', desc: '24 saatlik vakit saati' },
  { name: 'NurLockWidget', kind: 'cubuk', label: 'Çubuk', desc: 'İnce çubukta sıradaki vakit ve geri sayım' },
  { name: 'NurStripWidget', kind: 'serit', label: 'Vakit Şeridi', desc: 'Altı vakit yan yana' },
  { name: 'NurHijriWidget', kind: 'hicri', label: 'Hicrî Takvim', desc: 'Hicrî gün ve yaklaşan kandil ya da bayram' },
  { name: 'NurAyetWidget', kind: 'ayet', label: 'Günün Ayeti', desc: 'Her gün yeni bir ayet ve anlamı' },
  { name: 'NurDuaWidget', kind: 'dua', label: 'Günün Duası', desc: 'Her gün yeni bir dua' },
  { name: 'NurEsmaWidget', kind: 'esma', label: 'Günün İsmi', desc: 'Esmaül Hüsna’dan her gün bir isim' },
  { name: 'NurTrackerWidget', kind: 'takip', label: 'Namaz Takibi', desc: 'Bugün kıldığın vakitler ve serin' },
];

function copyDir(src, dest, transform) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d, transform);
    else fs.writeFileSync(d, transform ? transform(fs.readFileSync(s, 'utf8')) : fs.readFileSync(s));
  }
}

const withWidgetFiles = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const pkg = cfg.android.package;
      const root = cfg.modRequest.projectRoot;
      const appMain = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main');
      const javaDest = path.join(appMain, 'java', ...pkg.split('.'), 'widget');
      copyDir(path.join(root, 'widgets', 'android', 'java'), javaDest, (src) => src.replace(/__PACKAGE__/g, pkg));
      copyDir(path.join(root, 'widgets', 'android', 'res'), path.join(appMain, 'res'));
      // Yerel modül bu sınıfı adıyla çağırır; kural olmazsa R8 kullanılmıyor sanıp siler (önizleme ve "ana ekrana ekle" bozulur)
      const rules = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const keep = `-keep class ${pkg}.widget.NurWidgets { public *; }`;
      const old = fs.existsSync(rules) ? fs.readFileSync(rules, 'utf8') : '';
      if (!old.includes(keep)) fs.writeFileSync(rules, `${old.trimEnd()}\n\n# Taha widget'ları\n${keep}\n`);
      return cfg;
    },
  ]);

const withWidgetStrings = (config) =>
  withStringsXml(config, (cfg) => {
    const add = (name, value) => AndroidConfig.Strings.setStringItem([{ $: { name }, _: value }], cfg.modResults);
    for (const w of WIDGETS) cfg.modResults = add(`nur_widget_${w.kind}_desc`, w.desc);
    cfg.modResults = add('nur_lock_service_label', 'Taha kilit ekranı vakti');
    cfg.modResults = add('nur_lock_service_desc', 'Sıradaki namaz vaktini kilit ekranında gösterir. Ekranınızdaki yazıları okumaz, şifrenizi ve nereye dokunduğunuzu görmez; vakti kilit ekranının üstüne çizer, ekrana dokunulunca çekilir.');
    return cfg;
  });

const withWidgetManifest = (config, { lockScreen }) =>
  withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    app.receiver = (app.receiver ?? []).filter((r) => !WIDGETS.some((w) => r.$['android:name'] === `.widget.${w.name}`));
    for (const w of WIDGETS) {
      app.receiver.push({
        $: { 'android:name': `.widget.${w.name}`, 'android:exported': 'false', 'android:label': w.label },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
        'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': `@xml/nur_widget_${w.kind}_info` } }],
      });
    }
    // Bildirim panelindeki vakit kartı: uygulama kapalıyken ve yeniden başlatınca güncellenir
    const receiver = '.widget.NurNotificationReceiver';
    app.receiver = app.receiver.filter((r) => r.$['android:name'] !== receiver);
    app.receiver.push({
      $: { 'android:name': receiver, 'android:exported': 'false' },
      'intent-filter': [
        {
          action: ['BOOT_COMPLETED', 'MY_PACKAGE_REPLACED', 'TIMEZONE_CHANGED', 'TIME_SET'].map((a) => ({ $: { 'android:name': `android.intent.action.${a}` } })),
        },
      ],
    });
    // Kilit ekranında vakit: yalnızca sistem bağlanabilir (BIND_ACCESSIBILITY_SERVICE), kullanıcı ayardan açar
    const service = '.widget.NurLockOverlayService';
    app.service = (app.service ?? []).filter((s) => s.$['android:name'] !== service);
    if (lockScreen) app.service.push({
      $: { 'android:name': service, 'android:label': '@string/nur_lock_service_label', 'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE', 'android:exported': 'true' },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.accessibilityservice.AccessibilityService' } }] }],
      'meta-data': [{ $: { 'android:name': 'android.accessibilityservice', 'android:resource': '@xml/nur_lock_service' } }],
    });
    return cfg;
  });

/** lockScreen: false → erişilebilirlik hizmeti eklenmez (Google Play sürümü) */
/** Hareketli WebP desteği (abdest anlatımı): şablonda kapalı gelir */
const withAnimatedWebp = (config) =>
  withGradleProperties(config, (cfg) => {
    const key = 'expo.webp.animated';
    cfg.modResults = [...cfg.modResults.filter((x) => x.type !== 'property' || x.key !== key), { type: 'property', key, value: 'true' }];
    return cfg;
  });

module.exports = function withAndroidWidget(config, { lockScreen = true } = {}) {
  return withAnimatedWebp(withWidgetManifest(withWidgetStrings(withWidgetFiles(config)), { lockScreen }));
};
