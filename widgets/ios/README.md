# iOS Widget (WidgetKit) Şablonu

`NurWidget.swift`: "Vakte Kalan Süre" (canlı geri sayım) ve "Günün Ayeti" widget'larını içerir.
Bunlar iOS 17+ için yazıldı.

iOS widget'ı ayrı bir *Widget Extension* hedefi gerektirir. Bu yüzden Android'deki gibi kendiliğinden kurulmaz. Önerilen yol:

1. `npx expo install @bacons/apple-targets` kurun ve `app.json` → `plugins` içine `"@bacons/apple-targets"` ekleyin.
2. `targets/widget/` klasörü oluşturun. `NurWidget.swift` dosyasını oraya kopyalayın ve şu içerikte bir `expo-target.config.js` ekleyin:
   ```js
   module.exports = { type: 'widget', entitlements: { 'com.apple.security.application-groups': ['group.com.nur.ezan'] } };
   ```
3. Ana uygulamaya da aynı App Group'u ekleyin:
   `ios.entitlements["com.apple.security.application-groups"] = ["group.com.nur.ezan"]`
4. Uygulama widget verisini (`services/widgetService.ts` → `WidgetPayload`) App Group'taki `UserDefaults`'a
   `nur.widget` anahtarıyla JSON string olarak yazmalıdır. Örnek: `@bacons/apple-targets` içindeki `ExtensionStorage`:
   ```ts
   import { ExtensionStorage } from '@bacons/apple-targets';
   const storage = new ExtensionStorage('group.com.nur.ezan');
   storage.set('nur.widget', JSON.stringify(payload));
   ExtensionStorage.reloadWidget();
   ```
5. `npx expo prebuild --platform ios` ile projeyi üretin ve bir Mac'te Xcode ile derleyin.
