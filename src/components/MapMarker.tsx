import { formatMoney } from './listing-format';
export function MapMarker({
  price,
  selected,
  label,
  onClick,
}: {
  price: number;
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`map-price-marker${selected ? ' is-selected' : ''}`}
      aria-label={`${label}, ${formatMoney(price)} per month`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {formatMoney(price)}
    </button>
  );
}
