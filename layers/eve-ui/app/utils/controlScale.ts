export function normalizeControlScale(value: unknown, fallback = 1): number {
  if (value === null || value === undefined) {
    return fallback
  }

  const text = String(value).trim()

  if (!text) {
    return fallback
  }

  const parsed = Number(text)

  if (!Number.isFinite(parsed)) {
    return fallback
  }

  return Math.min(1.5, Math.max(0.8, parsed))
}
