/**
 * Taha Android ana ekran widget'larını (Namaz Vakitleri, Kilit Ekranı, Günün Ayeti, Hicrî Takvim, Günlük Dua) prebuild sırasında
 * native projeye ekleyen Expo config plugin'i. Şablonlar: widgets/android/
 */
const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod, withStringsXml, AndroidConfig } = require('expo/config-plugins');

const WIDGETS = [
  { name: 'NurPrayerWidget', info: 'nur_widget_prayer_info', label: 'Namaz Vakitleri' },
  { name: 'NurAyetWidget', info: 'nur_widget_ayet_info', label: 'Günün Ayeti' },
  { name: 'NurHijriWidget', info: 'nur_widget_hijri_info', label: 'Günlük Hicrî Takvim' },
  { name: 'NurDuaWidget', info: 'nur_widget_dua_info', label: 'Günlük Dua' },
  { name: 'NurLockWidget', info: 'nur_widget_lock_info', label: 'Küçük Vakit Çubuğu' },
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
      return cfg;
    },
  ]);

const withWidgetStrings = (config) =>
  withStringsXml(config, (cfg) => {
    const add = (name, value) => AndroidConfig.Strings.setStringItem([{ $: { name }, _: value }], cfg.modResults);
    cfg.modResults = add('nur_widget_prayer_desc', 'Sıradaki vakit ve tüm vakitler tek bakışta');
    cfg.modResults = add('nur_widget_ayet_desc', 'Her gün ilham veren ayetler');
    cfg.modResults = add('nur_widget_hijri_desc', 'Hicrî tarih, kalan gün sayısı ve özel günler');
    cfg.modResults = add('nur_widget_dua_desc', 'Her gün yeni bir dua ile manevi destek');
    cfg.modResults = add('nur_widget_lock_desc', 'Ana ekran için sıradaki vakit ve geri sayım');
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
        'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': `@xml/${w.info}` } }],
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
module.exports = function withAndroidWidget(config, { lockScreen = true } = {}) {
  return withWidgetManifest(withWidgetStrings(withWidgetFiles(config)), { lockScreen });
};
