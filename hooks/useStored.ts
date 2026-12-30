import { useCallback, useEffect, useState } from 'react';
import { logWarn } from '@/services/http';
import { readJSON, writeJSON } from '@/services/storage';

/** Küçük bir kaydı okur ve yazar. value: okunana kadar undefined, kayıt yoksa null. */
export function useStored<T>(key: string, normalize: (raw: unknown) => T | null): [T | null | undefined, (v: T | null) => void] {
  const [value, setValue] = useState<T | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void readJSON<unknown>(key).then((raw) => alive && setValue(normalize(raw)));
    return () => {
      alive = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = useCallback(
    (v: T | null) => {
      setValue(v);
      void writeJSON(key, v).catch((e) => logWarn('depo', e));
    },
    [key],
  );
  return [value, save];
}
