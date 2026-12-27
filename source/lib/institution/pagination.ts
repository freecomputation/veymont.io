/** Normalize untrusted positions, then clamp to the final page of the filtered set. */
export function pageOffset(value: unknown, total: number, size: number): number {
  if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(size) || size < 1) throw new Error('Invalid pagination bounds');
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : 0;
  const requested = Number.isSafeInteger(n) && n >= 0 ? n : 0;
  return Math.min(requested, Math.max(0, Math.floor((total - 1) / size) * size));
}

export function pageSize(value: unknown, fallback = 40, maximum = 100): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : fallback;
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, maximum) : fallback;
}
