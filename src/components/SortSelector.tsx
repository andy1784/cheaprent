import type { ListingSort } from './listing-types';
export function SortSelector({
  value,
  onChange,
  distanceAvailable,
  language,
}: {
  value: ListingSort;
  onChange: (value: ListingSort) => void;
  distanceAvailable: boolean;
  language: 'en' | 'es';
}) {
  return (
    <label className="listing-control">
      <span>{language === 'es' ? 'Ordenar' : 'Sort'}</span>
      <select
        aria-label={language === 'es' ? 'Ordenar alquileres' : 'Sort rental listings'}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value as ListingSort)}
      >
        <option value="price_asc">
          {language === 'es' ? 'Precio: menor a mayor' : 'Price: low to high'}
        </option>
        <option value="price_desc">
          {language === 'es' ? 'Precio: mayor a menor' : 'Price: high to low'}
        </option>
        {distanceAvailable && (
          <option value="distance_asc">
            {language === 'es' ? 'Distancia: más cerca' : 'Distance: nearest'}
          </option>
        )}
      </select>
    </label>
  );
}
