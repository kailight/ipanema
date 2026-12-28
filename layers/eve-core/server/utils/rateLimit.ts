/**
 * Small in-memory rate limiter for securityLevel 9.
 *
 * Enough to slow down password guessing and check-in spam on a single process.
 * It is intentionally not shared or persisted: a restart clears it, and a
 * multi-instance deployment would need a shared store. Both limits are called
 * out in AGENTS.md so the gap is not forgotten.
 */
interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()
const MAX_BUCKETS = 5000

function pruneExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key)
    }
  }
}

/** Returns true when the call is allowed, false when the limit is reached. */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()

  if (buckets.size > MAX_BUCKETS) {
    pruneExpired(now)
  }

  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (bucket.count >= limit) {
    return false
  }

  bucket.count += 1
  return true
}

/** Clears a bucket after a successful request, e.g. a correct sign-in. */
export function resetRateLimit(key: string) {
  buckets.delete(key)
}
