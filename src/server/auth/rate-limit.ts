const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const attemptsByIp = new Map<string, number[]>();

function pruneExpired(nowMs: number): void {
  const cutoff = nowMs - WINDOW_MS;
  for (const [key, timestamps] of attemptsByIp) {
    const active = timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      attemptsByIp.delete(key);
    } else if (active.length !== timestamps.length) {
      attemptsByIp.set(key, active);
    }
  }
}

/**
 * Sliding-window per-IP rate limiter for login attempts.
 * Returns true if the request is allowed, false if rate-limited.
 */
export function checkLoginRateLimit(ip: string, nowMs = Date.now()): boolean {
  pruneExpired(nowMs);
  const recent = attemptsByIp.get(ip) ?? [];
  return recent.length < MAX_ATTEMPTS;
}

export function recordFailedLogin(ip: string, nowMs = Date.now()): void {
  pruneExpired(nowMs);
  const recent = attemptsByIp.get(ip) ?? [];
  recent.push(nowMs);
  attemptsByIp.set(ip, recent);
}

export function clearLoginFailures(ip: string): void {
  attemptsByIp.delete(ip);
}
