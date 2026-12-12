import { z } from 'zod';
import type { RentCastPropertyType, RentalSortOrder } from './types';

const propertyTypes = [
  'Single Family',
  'Condo',
  'Townhouse',
  'Manufactured',
  'Multi-Family',
  'Apartment',
] as const satisfies readonly RentCastPropertyType[];

const optionalNumber = z.number().optional();

const searchSchema = z
  .object({
    zipCode: z
      .string()
      .regex(/^\d{5}$/)
      .optional(),
    city: z.string().trim().min(1).max(100).optional(),
    state: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/)
      .optional(),
    latitude: optionalNumber.pipe(z.number().min(-90).max(90).optional()),
    longitude: optionalNumber.pipe(z.number().min(-180).max(180).optional()),
    radius: z.number().min(0.1).max(100).optional(),
    minRent: z.number().int().min(0).max(100_000).optional(),
    maxRent: z.number().int().min(0).max(100_000).optional(),
    minBedrooms: z.number().int().min(0).max(20).optional(),
    propertyTypes: z.array(z.enum(propertyTypes)).max(propertyTypes.length),
    limit: z.number().int().min(1).max(100),
    offset: z.number().int().min(0).max(100_000),
    sort: z.enum(['price_asc', 'price_desc']),
  })
  .superRefine((value, ctx) => {
    const hasCoordinates = value.latitude !== undefined || value.longitude !== undefined;
    const completeCoordinates = value.latitude !== undefined && value.longitude !== undefined;
    const locationKinds =
      Number(Boolean(value.zipCode)) + Number(Boolean(value.city)) + Number(hasCoordinates);

    if (locationKinds !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['location'],
        message: 'Provide one ZIP, city, or coordinate location.',
      });
    }
    if (hasCoordinates && !completeCoordinates) {
      ctx.addIssue({
        code: 'custom',
        path: ['latitude'],
        message: 'Latitude and longitude are both required.',
      });
    }
    if (value.city && value.state === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['state'],
        message: 'Provide a two-letter state with the city.',
      });
    }
    if (value.radius !== undefined && !completeCoordinates) {
      ctx.addIssue({
        code: 'custom',
        path: ['radius'],
        message: 'A radius can only be used with GPS coordinates.',
      });
    }
    if (
      value.minRent !== undefined &&
      value.maxRent !== undefined &&
      value.minRent > value.maxRent
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['minRent'],
        message: 'Minimum rent must not exceed maximum rent.',
      });
    }
    if (value.offset % value.limit !== 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['offset'],
        message: 'Offset must be a multiple of the page size.',
      });
    }
  });

export interface RentalSearchInput {
  zipCode?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  minRent?: number;
  maxRent?: number;
  minBedrooms?: number;
  propertyTypes: RentCastPropertyType[];
  limit: number;
  offset: number;
  sort: RentalSortOrder;
}

function optionalQueryNumber(params: URLSearchParams, name: string): number | undefined {
  const value = params.get(name);
  if (value === null || value.trim() === '') return undefined;
  return Number(value);
}

export function parseRentalSearchParams(params: URLSearchParams): RentalSearchInput {
  const rawTypes = params.getAll('propertyType').flatMap((value) => value.split(/[|,]/));
  const result = searchSchema.safeParse({
    zipCode: params.get('zipCode')?.trim() || undefined,
    city: params.get('city')?.trim() || undefined,
    state: params.get('state')?.trim() || undefined,
    latitude: optionalQueryNumber(params, 'latitude'),
    longitude: optionalQueryNumber(params, 'longitude'),
    radius: optionalQueryNumber(params, 'radius'),
    minRent: optionalQueryNumber(params, 'minRent'),
    maxRent: optionalQueryNumber(params, 'maxRent'),
    minBedrooms: optionalQueryNumber(params, 'minBedrooms'),
    propertyTypes: [...new Set(rawTypes.map((value) => value.trim()).filter(Boolean))],
    limit: optionalQueryNumber(params, 'limit') ?? 20,
    offset: optionalQueryNumber(params, 'offset') ?? 0,
    sort: params.get('sort') ?? 'price_asc',
  });
  if (!result.success) {
    throw new RentalSearchInputError(result.error.issues[0]?.message ?? 'Invalid rental search.');
  }
  return result.data;
}

export class RentalSearchInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RentalSearchInputError';
  }
}

export function toRentCastQuery(input: RentalSearchInput): URLSearchParams {
  const params = new URLSearchParams();
  if (input.zipCode) params.set('zipCode', input.zipCode);
  if (input.city) {
    params.set('city', input.city);
    if (input.state) params.set('state', input.state.toUpperCase());
  }
  if (input.latitude !== undefined && input.longitude !== undefined) {
    params.set('latitude', String(input.latitude));
    params.set('longitude', String(input.longitude));
    params.set('radius', String(input.radius ?? 10));
  }
  if (input.minRent !== undefined || input.maxRent !== undefined) {
    params.set('price', `${input.minRent ?? '*'}:${input.maxRent ?? '*'}`);
  }
  if (input.minBedrooms !== undefined) {
    params.set('bedrooms', input.minBedrooms === 0 ? '0' : `${input.minBedrooms}:*`);
  }
  if (input.propertyTypes.length > 0) params.set('propertyType', input.propertyTypes.join('|'));
  params.set('status', 'Active');
  params.set('limit', String(input.limit));
  params.set('offset', String(input.offset));
  params.set('includeTotalCount', 'true');
  return params;
}
