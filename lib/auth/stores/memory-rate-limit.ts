import type { RateLimitStore } from "@/lib/auth/email-challenges";

type Entry = { windowStart: number; count: number };

export class MemoryRateLimitStore implements RateLimitStore {
  private readonly entries = new Map<string, Entry>();
  private readonly now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  async hit(key: string, windowSeconds: number): Promise<number> {
    const now = this.now();
    const entry = this.entries.get(key);

    if (!entry || now - entry.windowStart >= windowSeconds * 1000) {
      this.entries.set(key, { windowStart: now, count: 1 });
      return 1;
    }

    entry.count += 1;
    return entry.count;
  }

  async prune(olderThanIso: string): Promise<number> {
    const threshold = Date.parse(olderThanIso);
    let removed = 0;

    for (const [key, entry] of this.entries) {
      if (entry.windowStart < threshold) {
        this.entries.delete(key);
        removed += 1;
      }
    }

    return removed;
  }
}
