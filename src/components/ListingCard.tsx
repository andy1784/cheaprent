import { useState } from 'react';
import { formatListingDate, formatMoney, listingAddress, listingDistance } from './listing-format';
import type { ListingOrigin, RentalListing } from './listing-types';
export function ListingCard({
  listing,
  origin,
  compact,
  selected,
  onSelect,
  onFavorite,
  language,
}: {
  listing: RentalListing;
  origin?: ListingOrigin;
  compact: boolean;
  selected: boolean;
  onSelect: () => void;
  onFavorite: (listing: RentalListing) => Promise<string>;
  language: 'en' | 'es';
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'error'>('idle');
  const updated = formatListingDate(listing.lastSeenDate);
  const distance = listingDistance(listing, origin);
  const facts = [
    listing.bedrooms === 0 ? 'Studio' : listing.bedrooms === null ? null : `${listing.bedrooms} bd`,
    listing.bathrooms === null ? null : `${listing.bathrooms} ba`,
    listing.propertyType,
    !compact && listing.squareFootage !== null
      ? `${listing.squareFootage.toLocaleString()} sq ft`
      : null,
    distance === null ? null : `${distance.toFixed(1)} mi away`,
  ].filter((v): v is string => Boolean(v));
  async function toggleFavorite() {
    if (state === 'busy') return;
    setState('busy');
    const response = await onFavorite(listing);
    setState(response === 'saved' ? 'saved' : response === 'removed' ? 'idle' : 'error');
  }
  const es = language === 'es';
  return (
    <article
      className={`listing-card${compact ? ' listing-card-compact' : ''}${selected ? ' is-selected' : ''}`}
    >
      <button
        className="listing-card-main"
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
      >
        <span className="listing-card-topline">
          <span className="listing-status">
            <i aria-hidden="true" />
            {es ? 'Anuncio activo' : 'Active listing'}
          </span>
          {updated && (
            <span className="listing-updated">
              {es ? 'Actualizado' : 'Updated'} {updated}
            </span>
          )}
        </span>
        <strong className="listing-price">
          {formatMoney(listing.price)} <span>{es ? '/ mes' : '/ mo'}</span>
        </strong>
        <h3>{listingAddress(listing)}</h3>
        <p className="listing-facts">
          {facts.join(' · ') || (es ? 'Detalles no disponibles' : 'Property details unavailable')}
        </p>
      </button>
      <div className="listing-card-actions">
        <button
          type="button"
          className={`favorite-button${state === 'saved' ? ' is-favorite' : ''}`}
          aria-label={
            state === 'saved'
              ? es
                ? 'Quitar de favoritos'
                : 'Remove from favorites'
              : es
                ? 'Guardar en favoritos'
                : 'Save to favorites'
          }
          aria-pressed={state === 'saved'}
          disabled={state === 'busy'}
          onClick={() => void toggleFavorite()}
        >
          <span aria-hidden="true">{state === 'saved' ? '♥' : '♡'}</span>
          {state === 'busy'
            ? es
              ? 'Guardando…'
              : 'Saving…'
            : state === 'saved'
              ? es
                ? 'Guardado'
                : 'Saved'
              : es
                ? 'Guardar'
                : 'Save'}
        </button>
        {state === 'error' && (
          <span className="favorite-error" role="status">
            {es ? 'Inicia sesión para guardar' : 'Sign in to save'}
          </span>
        )}
        {listing.mlsName && <span className="listing-source">{listing.mlsName}</span>}
      </div>
    </article>
  );
}
