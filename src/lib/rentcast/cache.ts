import type { RentalSearchCacheBinding } from './types';

const CACHE_TTL_SECONDS = 120;
const CACHE_KEY_PREFIX = 'rentcast:listings:v1:';

export class RentalSearchCache {
  constructor(private readonly binding: RentalSearchCacheBinding) {}

  async get<T>(query: URLSearchParams): Promise<T | null> {
    const key = await this.key(query);
    const value = await this.binding.get(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return null;
    }
  }

  async set<T>(query: URLSearchParams, value: T): Promise<void> {
    const key = await this.key(query);
    await this.binding.put(key, JSON.stringify(value), { expirationTtl: CACHE_TTL_SECONDS });
  }

  private async key(query: URLSearchParams): Promise<string> {
    const canonical = [...query.entries()]
      .sort(
        ([keyA, valueA], [keyB, valueB]) =>
          keyA.localeCompare(keyB) || valueA.localeCompare(valueB),
      )
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
    const hash = [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
    return `${CACHE_KEY_PREFIX}${hash}`;
  }
}
