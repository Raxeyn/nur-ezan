import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const stub = (name: string) => fileURLToPath(new URL(`./tests/stubs/${name}.ts`, import.meta.url));

/** Mantık testleri Node'da çalışır; yerel modüllerin yerine tests/stubs kullanılır. */
export default defineConfig({
  // Metro'daki require('….mp3') çağrıları Node'da çözülemez: varlık numarasıyla değiştirilir
  plugins: [{ name: 'assets', enforce: 'pre', transform: (code) => (code.includes('.mp3') ? code.replace(/require\([^)]+\.mp3'\)/g, '1') : null) }],
  resolve: {
    alias: [
      { find: '@react-native-async-storage/async-storage', replacement: stub('async-storage') },
      { find: 'expo-notifications', replacement: stub('notifications') },
      { find: 'react-native', replacement: stub('react-native') },
      { find: 'expo-file-system', replacement: stub('file-system') },
      { find: 'expo-constants', replacement: stub('constants') },
      { find: /^expo$/, replacement: stub('expo') },
      { find: '@', replacement: fileURLToPath(new URL('.', import.meta.url)) },
    ],
  },
  test: { include: ['tests/**/*.test.ts'], env: { TZ: 'Europe/Istanbul' }, setupFiles: ['./tests/setup.ts'] },
});
