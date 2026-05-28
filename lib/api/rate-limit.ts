import "server-only";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 15;

type Bucket = { count: number; resetAt: number };

const globalStore = globalThis as typeof globalThis & {
  __sadicoRateLimit?: Map<string, Bucket>;
};

function getStore() {
  if (!globalStore.__sadicoRateLimit) {
    globalStore.__sadicoRateLimit = new Map();
  }
  return globalStore.__sadicoRateLimit;
}

export async function checkRateLimit(identifier: string): Promise<{
  success: boolean;
  retryAfter?: number;
}> {
  const store = getStore();
  const now = Date.now();
  const bucket = store.get(identifier);

  if (!bucket || now >= bucket.resetAt) {
    store.set(identifier, { count: 1, resetAt: now + WINDOW_MS });
    return { success: true };
  }

  if (bucket.count >= MAX_REQUESTS) {
    return {
      success: false,
      retryAfter: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  bucket.count += 1;
  return { success: true };
}
