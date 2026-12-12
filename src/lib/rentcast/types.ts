export type RentCastPropertyType =
  'Single Family' | 'Condo' | 'Townhouse' | 'Manufactured' | 'Multi-Family' | 'Apartment';

/** Fields documented on RentCast's Rental Listings response schema. */
export interface RentCastListing {
  id: string;
  formattedAddress?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  county?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  propertyType?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  squareFootage?: number | null;
  lotSize?: number | null;
  yearBuilt?: number | null;
  status: 'Active' | 'Inactive';
  price: number;
  listingType?: string | null;
  listedDate?: string | null;
  removedDate?: string | null;
  createdDate?: string | null;
  lastSeenDate?: string | null;
  daysOnMarket?: number | null;
  mlsName?: string | null;
  mlsNumber?: string | null;
}

/** Public application fields only. RentCast's agent/office contacts are intentionally omitted. */
export interface RentalListing {
  id: string;
  formattedAddress: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  latitude: number | null;
  longitude: number | null;
  propertyType: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  squareFootage: number | null;
  status: 'Active' | 'Inactive';
  price: number;
  listingType: string | null;
  listedDate: string | null;
  lastSeenDate: string | null;
  daysOnMarket: number | null;
  mlsName: string | null;
  mlsNumber: string | null;
}

export type RentalSortOrder = 'price_asc' | 'price_desc';

export interface RentalSearchResult {
  listings: RentalListing[];
  pagination: {
    limit: number;
    offset: number;
    totalCount: number | null;
    hasMore: boolean;
    sort: RentalSortOrder;
    sortScope: 'page';
  };
  source: 'RentCast';
  cached: boolean;
}

export interface RentalSearchCacheBinding {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options: { expirationTtl: number }): Promise<void>;
}
