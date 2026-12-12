import type { ChangeEvent } from 'react';
import { SortSelector } from './SortSelector';
import type { ListingSort } from './listing-types';
export interface ListingFilters {
  bedrooms: string;
  bathrooms: string;
  propertyType: string;
}
export function SearchToolbar({
  count,
  sort,
  filters,
  onSortChange,
  onFilterChange,
  distanceAvailable,
  language,
}: {
  count: number;
  sort: ListingSort;
  filters: ListingFilters;
  onSortChange: (value: ListingSort) => void;
  onFilterChange: (value: ListingFilters) => void;
  distanceAvailable: boolean;
  language: 'en' | 'es';
}) {
  const update = (key: keyof ListingFilters) => (event: ChangeEvent<HTMLSelectElement>) =>
    onFilterChange({ ...filters, [key]: event.currentTarget.value });
  const es = language === 'es';
  return (
    <div className="results-toolbar">
      <p className="results-count" aria-live="polite">
        {count} {count === 1 ? (es ? 'alquiler' : 'rental') : es ? 'alquileres' : 'rentals'}{' '}
        {es ? 'en esta página' : 'on this page'}
      </p>
      <div
        className="listing-filters"
        aria-label={es ? 'Filtrar alquileres en esta página' : 'Filter rentals on this page'}
      >
        <label className="listing-control">
          <span>{es ? 'Habitaciones' : 'Bedrooms'}</span>
          <select
            aria-label={es ? 'Filtrar por habitaciones' : 'Filter by bedrooms'}
            value={filters.bedrooms}
            onChange={update('bedrooms')}
          >
            <option value="any">{es ? 'Cualquiera' : 'Any'}</option>
            <option value="studio">{es ? 'Estudio' : 'Studio'}</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </label>
        <label className="listing-control">
          <span>{es ? 'Baños' : 'Bathrooms'}</span>
          <select
            aria-label={es ? 'Filtrar por baños' : 'Filter by bathrooms'}
            value={filters.bathrooms}
            onChange={update('bathrooms')}
          >
            <option value="any">{es ? 'Cualquiera' : 'Any'}</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
          </select>
        </label>
        <label className="listing-control">
          <span>{es ? 'Tipo' : 'Type'}</span>
          <select
            aria-label={es ? 'Filtrar por tipo' : 'Filter by property type'}
            value={filters.propertyType}
            onChange={update('propertyType')}
          >
            <option value="any">{es ? 'Cualquier tipo' : 'Any type'}</option>
            <option>Apartment</option>
            <option>Condo</option>
            <option>Multi-Family</option>
            <option>Single Family</option>
            <option>Townhouse</option>
            <option>Manufactured</option>
          </select>
        </label>
        <SortSelector
          value={sort}
          onChange={onSortChange}
          distanceAvailable={distanceAvailable}
          language={language}
        />
      </div>
    </div>
  );
}
