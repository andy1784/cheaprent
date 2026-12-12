import { ListingCard } from './ListingCard';
import type { ListingOrigin, RentalListing } from './listing-types';
export function ListingGrid({
  listings,
  origin,
  selectedId,
  compact,
  onSelect,
  onFavorite,
  language,
}: {
  listings: RentalListing[];
  origin?: ListingOrigin;
  selectedId: string | null;
  compact: boolean;
  onSelect: (listing: RentalListing) => void;
  onFavorite: (listing: RentalListing) => Promise<string>;
  language: 'en' | 'es';
}) {
  if (!listings.length)
    return (
      <div className="listing-empty" role="status">
        <span className="empty-search-mark" aria-hidden="true">
          ⌕
        </span>
        <h3>
          {language === 'es'
            ? 'No hay alquileres con estos filtros'
            : 'No rentals match these filters'}
        </h3>
        <p>
          {language === 'es'
            ? 'Prueba cambiar las habitaciones, los baños o el tipo de propiedad.'
            : 'Try adjusting the bedrooms, bathrooms, or property type for this page.'}
        </p>
      </div>
    );
  return (
    <div className="listing-grid">
      {listings.map((listing) => (
        <ListingCard
          key={listing.id}
          listing={listing}
          origin={origin}
          compact={compact}
          selected={selectedId === listing.id}
          onSelect={() => onSelect(listing)}
          onFavorite={onFavorite}
          language={language}
        />
      ))}
    </div>
  );
}
