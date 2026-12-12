import { normalizeRentCastResponse } from './normalizer';
import type { RentalListing } from './types';
import { logRentCastUsage, type RentCastUsageEvent } from './usage-log';

const RENTCAST_ENDPOINT = 'https://api.rentcast.io/v1/listings/rental/long-term';
const REQUEST_TIMEOUT_MS = 8_000;

export type RentCastErrorCode =
  | 'misconfigured'
  | 'timeout'
  | 'rate_limited'
  | 'provider_auth'
  | 'upstream'
  | 'network'
  | 'invalid_response';

export class RentCastError extends Error {
  constructor(
    message: string,
    readonly code: RentCastErrorCode,
    readonly httpStatus: number | null = null,
  ) {
    super(message);
    this.name = 'RentCastError';
  }
}

export interface RentCastListingsPage {
  listings: RentalListing[];
  totalCount: number | null;
}

export interface RentCastClientOptions {
  apiKey: string;
  fetcher?: typeof fetch;
  logger?: (event: RentCastUsageEvent) => void;
  timeoutMs?: number;
}

export class RentCastClient {
  private readonly fetcher: typeof fetch;
  private readonly logger: (event: RentCastUsageEvent) => void;
  private readonly timeoutMs: number;

  constructor(private readonly options: RentCastClientOptions) {
    this.fetcher = options.fetcher ?? fetch;
    this.logger = options.logger ?? logRentCastUsage;
    this.timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  }

  async getLongTermRentalListings(query: URLSearchParams): Promise<RentCastListingsPage> {
    if (!this.options.apiKey.trim()) {
      throw new RentCastError('Rental search is not configured.', 'misconfigured');
    }

    const startedAt = Date.now();
    let httpStatus: number | null = null;
    let itemCount: number | null = null;
    let outcome: RentCastUsageEvent['outcome'] = 'failure';
    let errorCode: RentCastErrorCode = 'network';
    try {
      const response = await this.fetcher(`${RENTCAST_ENDPOINT}?${query.toString()}`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Api-Key': this.options.apiKey,
        },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      httpStatus = response.status;
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          errorCode = 'provider_auth';
          throw new RentCastError(
            'Rental data provider rejected its server credentials.',
            errorCode,
            response.status,
          );
        }
        if (response.status === 429) {
          errorCode = 'rate_limited';
          throw new RentCastError(
            'Rental search is temporarily rate limited.',
            errorCode,
            response.status,
          );
        }
        errorCode = 'upstream';
        throw new RentCastError(
          'Rental data provider is temporarily unavailable.',
          errorCode,
          response.status,
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        errorCode = 'invalid_response';
        throw new RentCastError(
          'Rental data provider returned invalid JSON.',
          errorCode,
          response.status,
        );
      }

      let listings: RentalListing[];
      try {
        listings = normalizeRentCastResponse(payload);
      } catch {
        errorCode = 'invalid_response';
        throw new RentCastError(
          'Rental data provider returned an unexpected response.',
          errorCode,
          response.status,
        );
      }
      itemCount = listings.length;
      outcome = 'success';
      return {
        listings,
        totalCount: parseTotalCount(response.headers.get('X-Total-Count')),
      };
    } catch (error) {
      if (error instanceof RentCastError) throw error;
      if (error instanceof Error && error.name === 'TimeoutError') {
        errorCode = 'timeout';
        throw new RentCastError('Rental search timed out. Please try again.', errorCode);
      }
      throw new RentCastError('Could not connect to the rental data provider.', errorCode);
    } finally {
      this.logger({
        outcome,
        httpStatus,
        durationMs: Math.max(0, Date.now() - startedAt),
        itemCount,
        ...(outcome === 'failure' ? { errorCode } : {}),
      });
    }
  }
}

function parseTotalCount(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : null;
}
