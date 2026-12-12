export interface RentCastUsageEvent {
  outcome: 'success' | 'failure';
  httpStatus: number | null;
  durationMs: number;
  itemCount: number | null;
  errorCode?: string;
}

/** Structured Worker log with no API key, request URL, location, or user identifiers. */
export function logRentCastUsage(event: RentCastUsageEvent): void {
  console.info(
    JSON.stringify({
      event: 'rentcast_api_request',
      provider: 'rentcast',
      operation: 'long_term_rental_listings',
      ...event,
    }),
  );
}
