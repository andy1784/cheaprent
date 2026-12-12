import { z } from 'zod';
import type { RentalListing, RentCastListing } from './types';

const nullableString = z.string().nullable().optional();
const nullableNumber = z.number().nullable().optional();

const rentCastListingSchema = z.object({
  id: z.string().min(1),
  formattedAddress: nullableString,
  addressLine1: nullableString,
  addressLine2: nullableString,
  city: nullableString,
  state: nullableString,
  zipCode: nullableString,
  county: nullableString,
  latitude: nullableNumber,
  longitude: nullableNumber,
  propertyType: nullableString,
  bedrooms: nullableNumber,
  bathrooms: nullableNumber,
  squareFootage: nullableNumber,
  lotSize: nullableNumber,
  yearBuilt: nullableNumber,
  status: z.enum(['Active', 'Inactive']),
  price: z.number().nonnegative(),
  listingType: nullableString,
  listedDate: nullableString,
  removedDate: nullableString,
  createdDate: nullableString,
  lastSeenDate: nullableString,
  daysOnMarket: nullableNumber,
  mlsName: nullableString,
  mlsNumber: nullableString,
});

function nullable<T>(value: T | null | undefined): T | null {
  return value ?? null;
}

export function normalizeRentCastListing(input: RentCastListing): RentalListing {
  return {
    id: input.id,
    formattedAddress: nullable(input.formattedAddress),
    addressLine1: nullable(input.addressLine1),
    addressLine2: nullable(input.addressLine2),
    city: nullable(input.city),
    state: nullable(input.state),
    zipCode: nullable(input.zipCode),
    latitude: nullable(input.latitude),
    longitude: nullable(input.longitude),
    propertyType: nullable(input.propertyType),
    bedrooms: nullable(input.bedrooms),
    bathrooms: nullable(input.bathrooms),
    squareFootage: nullable(input.squareFootage),
    status: input.status,
    price: input.price,
    listingType: nullable(input.listingType),
    listedDate: nullable(input.listedDate),
    lastSeenDate: nullable(input.lastSeenDate),
    daysOnMarket: nullable(input.daysOnMarket),
    mlsName: nullable(input.mlsName),
    mlsNumber: nullable(input.mlsNumber),
  };
}

export function normalizeRentCastResponse(payload: unknown): RentalListing[] {
  const parsed = z.array(rentCastListingSchema).safeParse(payload);
  if (!parsed.success) {
    throw new Error('RentCast returned a listing response with an unexpected shape.');
  }
  return parsed.data
    .filter((listing) => listing.status === 'Active')
    .map((listing) => normalizeRentCastListing(listing));
}
