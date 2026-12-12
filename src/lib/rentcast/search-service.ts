import { z } from 'zod';
import { RentalSearchCache } from './cache';
import { RentCastClient, type RentCastListingsPage } from './client';
import { toRentCastQuery, type RentalSearchInput } from './search-input';
import type { RentalListing, RentalSearchResult, RentalSortOrder } from './types';

const cachedPageSchema = z.object({
  listings: z.array(
    z.object({
      id: z.string(),
      formattedAddress: z.string().nullable(),
      addressLine1: z.string().nullable(),
      addressLine2: z.string().nullable(),
      city: z.string().nullable(),
      state: z.string().nullable(),
      zipCode: z.string().nullable(),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
      propertyType: z.string().nullable(),
      bedrooms: z.number().nullable(),
      bathrooms: z.number().nullable(),
      squareFootage: z.number().nullable(),
      status: z.enum(['Active', 'Inactive']),
      price: z.number(),
      listingType: z.string().nullable(),
      listedDate: z.string().nullable(),
      lastSeenDate: z.string().nullable(),
      daysOnMarket: z.number().nullable(),
      mlsName: z.string().nullable(),
      mlsNumber: z.string().nullable(),
    }),
  ),
  totalCount: z.number().int().nonnegative().nullable(),
});

export interface RentalSearchServiceOptions {
  client: RentCastClient;
  cache?: RentalSearchCache;
  logger?: (event: {
    event: string;
    cache: 'hit' | 'miss' | 'unavailable';
    itemCount: number;
    durationMs: number;
  }) => void;
}

export class RentalSearchService {
  private readonly logger: NonNullable<RentalSearchServiceOptions['logger']>;

  constructor(private readonly options: RentalSearchServiceOptions) {
    this.logger = options.logger ?? ((event) => console.info(JSON.stringify(event)));
  }

  async search(input: RentalSearchInput): Promise<RentalSearchResult> {
    const startedAt = Date.now();
    const providerQuery = toRentCastQuery(input);
    let page: RentCastListingsPage | null = null;
    let cacheStatus: 'hit' | 'miss' | 'unavailable' = 'unavailable';

    if (this.options.cache) {
      try {
        const cached = await this.options.cache.get<unknown>(providerQuery);
        if (cached !== null) {
          const parsed = cachedPageSchema.safeParse(cached);
          if (parsed.success) {
            page = parsed.data;
            cacheStatus = 'hit';
          } else {
            cacheStatus = 'miss';
          }
        } else {
          cacheStatus = 'miss';
        }
      } catch {
        cacheStatus = 'unavailable';
      }
    }

    if (!page) {
      page = await this.options.client.getLongTermRentalListings(providerQuery);
      if (this.options.cache) {
        try {
          await this.options.cache.set(providerQuery, page);
        } catch {
          // KV cache errors must not turn a successful provider search into a failed search.
        }
      }
    }

    const listings = sortListings(page.listings, input.sort);
    this.logger({
      event: 'cheaprent_rental_search',
      cache: cacheStatus,
      itemCount: listings.length,
      durationMs: Math.max(0, Date.now() - startedAt),
    });

    return {
      listings,
      pagination: {
        limit: input.limit,
        offset: input.offset,
        totalCount: page.totalCount,
        hasMore:
          page.totalCount === null
            ? page.listings.length === input.limit
            : input.offset + page.listings.length < page.totalCount,
        sort: input.sort,
        sortScope: 'page',
      },
      source: 'RentCast',
      cached: cacheStatus === 'hit',
    };
  }
}

function sortListings(listings: RentalListing[], sort: RentalSortOrder): RentalListing[] {
  const direction = sort === 'price_asc' ? 1 : -1;
  return [...listings].sort(
    (left, right) => direction * (left.price - right.price) || left.id.localeCompare(right.id),
  );
}
