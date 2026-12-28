/**
 * Yayın kararı (APK mı, OTA mı) ve runtimeVersion bu hash'ten çıkar. widgets/ altındaki Java ve kaynaklar
 * prebuild'de config plugin ile kopyalandığı için kendiliğinden hash'e girmez; burada açıkça eklenir.
 * @type {import('@expo/fingerprint').Config}
 */
module.exports = {
  extraSources: [{ type: 'dir', filePath: 'widgets', reasons: ['nativeWidgetSources'] }],
};
