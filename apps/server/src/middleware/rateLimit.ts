interface Bucket {
  tokens: number;
  lastRefill: number;
}

/**
 * Simple per-socket token-bucket rate limiter for op submissions.
 */
export class SocketRateLimiter {
  private buckets = new Map<string, Bucket>();
  private readonly maxTokens: number;
  private readonly refillPerSecond: number;

  constructor(maxOpsPerSecond = 60) {
    this.maxTokens = maxOpsPerSecond;
    this.refillPerSecond = maxOpsPerSecond;
  }

  allow(socketId: string, cost = 1): boolean {
    const now = Date.now();
    let bucket = this.buckets.get(socketId);

    if (!bucket) {
      bucket = { tokens: this.maxTokens, lastRefill: now };
      this.buckets.set(socketId, bucket);
    } else {
      const elapsedSec = (now - bucket.lastRefill) / 1000;
      bucket.tokens = Math.min(
        this.maxTokens,
        bucket.tokens + elapsedSec * this.refillPerSecond,
      );
      bucket.lastRefill = now;
    }

    if (bucket.tokens < cost) {
      return false;
    }

    bucket.tokens -= cost;
    return true;
  }

  remove(socketId: string): void {
    this.buckets.delete(socketId);
  }
}
