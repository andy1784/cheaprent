import { formatListingDate, formatMoney, listingAddress } from './listing-format';
import type { RentalListing } from './listing-types';
export function ListingDetails({
  listing,
  onClose,
  language,
}: {
  listing: RentalListing;
  onClose: () => void;
  language: 'en' | 'es';
}) {
  const updated = formatListingDate(listing.lastSeenDate);
  const facts = [
    listing.bedrooms === 0
      ? 'Studio'
      : listing.bedrooms === null
        ? null
        : `${listing.bedrooms} beds`,
    listing.bathrooms === null ? null : `${listing.bathrooms} baths`,
    listing.propertyType,
    listing.squareFootage === null ? null : `${listing.squareFootage.toLocaleString()} sq ft`,
  ].filter((v): v is string => Boolean(v));
  const es = language === 'es';
  return (
    <section
      className="listing-details"
      aria-label={es ? 'Detalles del alquiler seleccionado' : 'Selected rental details'}
    >
      <div className="listing-details-heading">
        <div>
          <p className="detail-eyebrow">{es ? 'ANUNCIO DE RENTCAST' : 'RENTCAST LISTING'}</p>
          <h3>{listingAddress(listing)}</h3>
        </div>
        <button
          type="button"
          className="icon-action"
          onClick={onClose}
          aria-label={es ? 'Cerrar detalles' : 'Close listing details'}
        >
          ×
        </button>
      </div>
      <strong className="listing-price">
        {formatMoney(listing.price)} <span>{es ? '/ mes' : '/ month'}</span>
      </strong>
      <p className="listing-facts">
        {facts.join(' · ') || (es ? 'Detalles no disponibles' : 'Property details unavailable')}
      </p>
      <p className="listing-update">
        {updated
          ? `${es ? 'Actualizado' : 'Updated'} ${updated}`
          : es
            ? 'Fecha no disponible'
            : 'Update date unavailable'}
        {listing.mlsName
          ? ` · ${listing.mlsName}${listing.mlsNumber ? ` · MLS ${listing.mlsNumber}` : ''}`
          : ''}
      </p>
      <p className="listing-source-note">
        {es
          ? 'RentCast no incluye el enlace directo al anuncio.'
          : 'A direct listing page is not included in RentCast data.'}
      </p>
    </section>
  );
}
