import { beforeEach, vi } from 'vitest';
import { memory } from './stubs/async-storage';

vi.stubGlobal('__DEV__', false);
beforeEach(() => {
  memory.clear();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('çevrimdışı');
    }),
  );
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
