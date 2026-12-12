import type { ListingOrigin, RentalListing } from './listing-types';
export function listingAddress(listing: RentalListing): string {
  return (
    listing.formattedAddress ||
    [listing.addressLine1, listing.addressLine2, listing.city, listing.state, listing.zipCode]
      .filter(Boolean)
      .join(', ') ||
    'Address unavailable'
  );
}
export function listingDistance(listing: RentalListing, origin?: ListingOrigin): number | null {
  if (
    !origin ||
    listing.latitude === null ||
    listing.longitude === null ||
    !Number.isFinite(listing.latitude) ||
    !Number.isFinite(listing.longitude)
  )
    return null;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(listing.latitude - origin.latitude);
  const dLng = radians(listing.longitude - origin.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(origin.latitude)) *
      Math.cos(radians(listing.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return 3958.7613 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
export function formatMoney(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}
export function formatListingDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(
        date,
      );
}
