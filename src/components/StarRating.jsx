import { Star } from 'lucide-react';
export default function StarRating({ value = 0, onChange, size = 22 }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} aria-label={`${n} stars`}
          className={onChange ? 'transition hover:scale-125' : 'cursor-default'}>
          <Star size={size} className={n <= Math.round(value) ? 'fill-lane text-lane' : 'text-asphalt/25'} />
        </button>
      ))}
    </div>
  );
}
