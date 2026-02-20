type RateLimitConfig = {
    interval: number; // in milliseconds
    uniqueTokenPerInterval: number; // Max number of unique tokens (IPs) per interval
};

export class RateLimiter {
    private tokenCache: Map<string, number[]>;
    private config: RateLimitConfig;

    constructor(config: RateLimitConfig) {
        this.config = config;
        this.tokenCache = new Map();
    }

    check(limit: number, token: string): Promise<boolean> {
        return new Promise((resolve) => {
            const now = Date.now();
            const windowStart = now - this.config.interval;

            const timestamps = this.tokenCache.get(token) || [];

            // Filter out timestamps outside the current window
            const validTimestamps = timestamps.filter((ts) => ts > windowStart);

            if (validTimestamps.length >= limit) {
                resolve(false);
                return;
            }

            validTimestamps.push(now);

            // LRU Logic: Delete and re-set to move to the end (most recently used)
            this.tokenCache.delete(token);
            this.tokenCache.set(token, validTimestamps);

            // Cleanup: If cache grows too large, delete the oldest entry (first in Map)
            if (this.tokenCache.size > this.config.uniqueTokenPerInterval) {
                const oldestKey = this.tokenCache.keys().next().value;
                if (oldestKey) {
                    this.tokenCache.delete(oldestKey);
                }
            }

            resolve(true);
        });
    }
}

export const limiter = new RateLimiter({
    interval: 60 * 1000, // 60 seconds
    uniqueTokenPerInterval: 500,
});
