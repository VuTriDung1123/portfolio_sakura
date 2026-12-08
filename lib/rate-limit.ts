export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_STORE_ENTRIES = 10_000;
const CLEANUP_INTERVAL_MS = 60_000;

const globalForRateLimit = globalThis as unknown as {
  __sakuraRateLimitStore?: Map<string, Bucket>;
  __sakuraRateLimitLastCleanup?: number;
};

const store =
  globalForRateLimit.__sakuraRateLimitStore ??
  (globalForRateLimit.__sakuraRateLimitStore = new Map<string, Bucket>());

function cleanupExpired(now: number) {
  const last = globalForRateLimit.__sakuraRateLimitLastCleanup ?? 0;
  if (now - last < CLEANUP_INTERVAL_MS && store.size < MAX_STORE_ENTRIES) {
    return;
  }
  globalForRateLimit.__sakuraRateLimitLastCleanup = now;
  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
  // Evict oldest keys if still above cap to guard against memory exhaustion
  while (store.size >= MAX_STORE_ENTRIES) {
    const firstKey = store.keys().next().value;
    if (firstKey === undefined) break;
    store.delete(firstKey);
  }
}

/**
 * In-memory fixed-window rate limiter.
 * Note: In multi-instance serverless deployments (e.g. Vercel), each instance
 * keeps its own memory map; pair with Upstash Redis or Vercel WAF for global enforcement.
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now);

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + config.windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, config.maxRequests - 1),
      retryAfterSeconds: Math.ceil(config.windowMs / 1000),
    };
  }

  if (existing.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

type HeaderSource = Headers | Record<string, string | string[] | undefined> | undefined;

function readHeader(source: HeaderSource, name: string): string | null {
  if (!source) return null;
  if (source instanceof Headers) {
    return source.get(name);
  }
  const lower = name.toLowerCase();
  const value = source[lower] ?? source[name];
  if (Array.isArray(value)) return value[0] ?? null;
  return typeof value === "string" ? value : null;
}

export function getClientIp(source: HeaderSource): string {
  const forwarded = readHeader(source, "x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && first.length <= 64) return first;
  }
  const realIp = readHeader(source, "x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;
  const cfIp = readHeader(source, "cf-connecting-ip")?.trim();
  if (cfIp && cfIp.length <= 64) return cfIp;
  return "unknown";
}
