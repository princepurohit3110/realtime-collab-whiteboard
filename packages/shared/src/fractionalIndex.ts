const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const MID_CHAR = BASE62[Math.floor(BASE62.length / 2)] ?? 'V';

/**
 * Generates a lexicographically ordered fractional index string between `a` and `b`.
 * Either `a` or `b` may be null/undefined to represent the start or end.
 */
export function generateKeyBetween(a?: string | null, b?: string | null): string {
  if (a != null && b != null && a >= b) {
    throw new Error(`Invalid fractional index bounds: "${a}" >= "${b}"`);
  }

  let i = 0;
  let result = '';

  while (true) {
    const ca = a && i < a.length ? BASE62.indexOf(a[i]!) : 0;
    const cb = b && i < b.length ? BASE62.indexOf(b[i]!) : BASE62.length;

    if (ca === -1 || cb === -1) {
      throw new Error('Fractional index contains non-base62 characters');
    }

    if (cb - ca > 1) {
      const mid = Math.floor((ca + cb) / 2);
      result += BASE62[mid]!;
      return result;
    }

    if (a && i < a.length) {
      result += a[i]!;
    } else {
      result += BASE62[0]!;
    }

    if (b && i < b.length && cb - ca === 1) {
      // Prefix of `a` equals `b` up to `i`, and `b[i]` is `a[i] + 1`;
      // extend beyond `a` so the key stays strictly < `b`.
      let j = i + 1;
      while (true) {
        const nextA = a && j < a.length ? BASE62.indexOf(a[j]!) : 0;
        if (BASE62.length - nextA > 1) {
          const mid = Math.floor((nextA + BASE62.length) / 2);
          return result + BASE62[mid]!;
        }
        result += a && j < a.length ? a[j]! : MID_CHAR;
        j++;
      }
    }

    i++;
  }
}

export function sortElementsByZIndex<T extends { zIndex: string; id: string }>(
  elements: T[],
): T[] {
  return [...elements].sort((a, b) => {
    if (a.zIndex < b.zIndex) return -1;
    if (a.zIndex > b.zIndex) return 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
