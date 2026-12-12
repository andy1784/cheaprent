import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { RentalSearchCache } from '@/lib/rentcast/cache';
import { RentCastClient, RentCastError } from '@/lib/rentcast/client';
import { parseRentalSearchParams, RentalSearchInputError } from '@/lib/rentcast/search-input';
import { RentalSearchService } from '@/lib/rentcast/search-service';
import type { RentalSearchCacheBinding } from '@/lib/rentcast/types';

interface CheapRentBindings {
  RENTCAST_API_KEY?: string;
  RENTAL_SEARCH_CACHE?: RentalSearchCacheBinding;
}

export const GET: APIRoute = async ({ request }) => {
  try {
    const input = parseRentalSearchParams(new URL(request.url).searchParams);
    const bindings = env as CheapRentBindings;
    if (!bindings.RENTCAST_API_KEY?.trim()) {
      return json({ error: 'Rental search is temporarily unavailable.' }, 503);
    }

    const service = new RentalSearchService({
      client: new RentCastClient({ apiKey: bindings.RENTCAST_API_KEY }),
      ...(bindings.RENTAL_SEARCH_CACHE
        ? { cache: new RentalSearchCache(bindings.RENTAL_SEARCH_CACHE) }
        : {}),
    });
    const result = await service.search(input);
    return json(result, 200);
  } catch (error) {
    if (error instanceof RentalSearchInputError) return json({ error: error.message }, 400);
    if (error instanceof RentCastError) {
      const status = error.code === 'timeout' ? 504 : error.code === 'rate_limited' ? 503 : 502;
      const headers = error.code === 'rate_limited' ? { 'Retry-After': '30' } : undefined;
      return json({ error: error.message }, status, headers);
    }
    console.error(JSON.stringify({ event: 'rental_search_failure', category: 'internal' }));
    return json({ error: 'Rental search failed. Please try again.' }, 500);
  }
};

function json(body: unknown, status: number, headers?: Record<string, string>): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      ...headers,
    },
  });
}
