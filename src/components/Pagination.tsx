export function Pagination({
  page,
  totalPages,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  language,
}: {
  page: number;
  totalPages: number | null;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  language: 'en' | 'es';
}) {
  const es = language === 'es';
  return (
    <nav
      className="results-pagination"
      aria-label={es ? 'Páginas de alquileres' : 'Rental result pages'}
    >
      <button type="button" onClick={onPrevious} disabled={!hasPrevious}>
        {es ? 'Anterior' : 'Previous'}
      </button>
      <span aria-live="polite">
        {es ? 'Página' : 'Page'} {page}
        {totalPages ? ` ${es ? 'de' : 'of'} ${totalPages}` : ''}
      </span>
      <button type="button" onClick={onNext} disabled={!hasNext}>
        {es ? 'Siguiente' : 'Next'}
      </button>
    </nav>
  );
}
