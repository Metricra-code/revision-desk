export interface RateLimiter {
  readonly tryAcquire: (key: string, now?: number) => boolean;
}

// 單機記憶體版本：在多台機器上是「每台各自計數」的盡力而為防護，正式上線應換成共用儲存（例如 Redis）
export function createRateLimiter(limit: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    tryAcquire(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      hits.set(key, [...recent, now]);
      return true;
    },
  };
}
