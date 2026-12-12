import type { RentalListing } from '@/lib/rentcast/types';
export type { RentalListing };
export interface ListingOrigin {
  latitude: number;
  longitude: number;
}
export type ListingSort = 'price_asc' | 'price_desc' | 'distance_asc';
export interface RentalSearchResponse {
  listings: RentalListing[];
  pagination: {
    limit: number;
    offset: number;
    totalCount: number | null;
    hasMore: boolean;
    sort: 'price_asc' | 'price_desc';
  };
}
