import { useMemo, useState } from 'react';
import { createSupabaseClient } from '@/lib/supabase/client';
import { ListingDetails } from './ListingDetails';
import { ListingGrid } from './ListingGrid';
import { ListingMap } from './ListingMap';
import { Pagination } from './Pagination';
import { SearchToolbar, type ListingFilters } from './SearchToolbar';
import { listingDistance } from './listing-format';
import type {
  ListingOrigin,
  ListingSort,
  RentalListing,
  RentalSearchResponse,
} from './listing-types';
export function ListingResults({
  result,
  origin,
  language,
  onPage,
  onSort,
}: {
  result: RentalSearchResponse;
  origin?: ListingOrigin;
  language: 'en' | 'es';
  onPage: (offset: number) => void;
  onSort: (sort: 'price_asc' | 'price_desc') => void;
}) {
  const [view, setView] = useState<'list' | 'map'>('list');
  const [selected, setSelected] = useState<RentalListing | null>(null);
  const [sort, setSort] = useState<ListingSort>(result.pagination.sort);
  const [filters, setFilters] = useState<ListingFilters>({
    bedrooms: 'any',
    bathrooms: 'any',
    propertyType: 'any',
  });
  const filtered = useMemo(() => {
    const subset = result.listings.filter((l) => {
      const bed =
        filters.bedrooms === 'any' ||
        (filters.bedrooms === 'studio'
          ? l.bedrooms === 0
          : l.bedrooms !== null && l.bedrooms >= Number(filters.bedrooms));
      const bath =
        filters.bathrooms === 'any' ||
        (l.bathrooms !== null && l.bathrooms >= Number(filters.bathrooms));
      return (
        bed && bath && (filters.propertyType === 'any' || l.propertyType === filters.propertyType)
      );
    });
    return [...subset].sort((a, b) =>
      sort === 'price_asc'
        ? a.price - b.price
        : sort === 'price_desc'
          ? b.price - a.price
          : (listingDistance(a, origin) ?? Infinity) - (listingDistance(b, origin) ?? Infinity),
    );
  }, [filters, origin, result.listings, sort]);
  async function favorite(listing: RentalListing): Promise<string> {
    try {
      const supabase = createSupabaseClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) return 'Sign in to save listings.';
      const { data, error: readError } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('source', 'rentcast')
        .eq('listing_id', listing.id)
        .maybeSingle();
      if (readError) return 'Could not check saved listings.';
      if (data) {
        const { error } = await supabase.from('favorites').delete().eq('id', data.id);
        return error ? 'Could not remove this favorite.' : 'removed';
      }
      const { error } = await supabase
        .from('favorites')
        .insert({ user_id: user.id, source: 'rentcast', listing_id: listing.id });
      return error ? 'Could not save this listing.' : 'saved';
    } catch {
      return 'Sign in to save listings.';
    }
  }
  function changeSort(value: ListingSort) {
    setSort(value);
    if (value !== 'distance_asc') onSort(value);
  }
  const page = Math.floor(result.pagination.offset / result.pagination.limit) + 1;
  const pages =
    result.pagination.totalCount === null
      ? null
      : Math.ceil(result.pagination.totalCount / result.pagination.limit);
  return (
    <div className="listing-experience" lang={language}>
      <SearchToolbar
        count={filtered.length}
        sort={sort}
        filters={filters}
        onSortChange={changeSort}
        onFilterChange={setFilters}
        distanceAvailable={Boolean(origin)}
        language={language}
      />
      <div
        className="mobile-results-toggle"
        role="group"
        aria-label={language === 'es' ? 'Elegir vista' : 'Choose results view'}
      >
        <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>
          {language === 'es' ? 'Lista' : 'List'}
        </button>
        <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}>
          {language === 'es' ? 'Mapa' : 'Map'}
        </button>
      </div>
      <div className="listing-workspace">
        <section
          className={`listing-list-panel${view === 'map' ? ' mobile-hidden' : ''}`}
          aria-label="Rental listings"
        >
          <ListingGrid
            listings={filtered}
            origin={origin}
            selectedId={selected?.id ?? null}
            compact
            onSelect={setSelected}
            onFavorite={favorite}
            language={language}
          />
          {selected && (
            <ListingDetails
              listing={selected}
              onClose={() => setSelected(null)}
              language={language}
            />
          )}
          <Pagination
            page={page}
            totalPages={pages}
            hasPrevious={result.pagination.offset > 0}
            hasNext={result.pagination.hasMore}
            onPrevious={() =>
              onPage(Math.max(0, result.pagination.offset - result.pagination.limit))
            }
            onNext={() => onPage(result.pagination.offset + result.pagination.limit)}
            language={language}
          />
          <p className="results-attribution">
            {language === 'es'
              ? 'Datos de alquiler proporcionados por RentCast. La disponibilidad puede cambiar. El orden por precio se aplica en cada página; los resultados se ordenan por fecha de actualización. Esta fuente no incluye enlaces directos ni fotos.'
              : 'Rental data supplied by RentCast. Availability may change. Price sorting applies within each page; results are paginated by recently seen date. Direct listing URLs and photos are not provided by this source.'}
          </p>
        </section>
        <div className={`listing-map-wrap${view === 'list' ? ' mobile-hidden' : ''}`}>
          <ListingMap
            listings={filtered}
            origin={origin}
            selectedId={selected?.id ?? null}
            visible={view === 'map'}
            onSelect={(listing) => {
              setSelected(listing);
              setView('list');
            }}
          />
        </div>
      </div>
    </div>
  );
}
