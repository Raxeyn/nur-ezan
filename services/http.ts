/** JSON alır; süre aşımı ve HTTP hatasını tek yerde ele alır. Hata fırlatır; çağıran önbelleğe düşer. */
export async function fetchJson<T>(url: string, opts: { timeoutMs?: number; headers?: Record<string, string> } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: opts.headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** Beklenen (kullanıcıyı durdurmayan) hataları geliştirici günlüğüne yazar. */
export function logWarn(scope: string, e: unknown): void {
  console.warn(`[${scope}]`, e instanceof Error ? e.message : e);
}
