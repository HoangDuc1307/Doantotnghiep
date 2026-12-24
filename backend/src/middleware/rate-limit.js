// shortcut: counters are per process; use a shared store before running multiple API instances.
export function createRateLimit(limit, windowMs) {
  const counters = new Map();
  return (request, response, next) => {
    const now = Date.now();
    const key = request.user ? `user:${request.user.id}` : `ip:${request.ip}`;
    let counter = counters.get(key);
    if (counter && counter.expiresAt <= now) {
      counters.delete(key);
      counter = undefined;
    }
    if (!counter && counters.size >= 10_000) {
      for (const [id, entry] of counters) if (entry.expiresAt <= now) counters.delete(id);
    }
    if ((!counter && counters.size >= 10_000) || (counter && counter.count >= limit)) {
      response.set('Retry-After', String(Math.max(1, Math.ceil(((counter?.expiresAt ?? now + windowMs) - now) / 1000))));
      return response.status(429).json({ message: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau.' });
    }
    if (!counter) {
      counter = { count: 0, expiresAt: now + windowMs };
      counters.set(key, counter);
    }
    counter.count++;
    next();
  };
}

export const authRateLimit = createRateLimit(10, 15 * 60_000);
export const suggestRateLimit = createRateLimit(10, 60_000);
export const lookupRateLimit = createRateLimit(60, 60_000);
