import { Star } from 'lucide-react';

export default function StarRating({ value = 0, onChange, size = 'sm' }) {
  const starSize = size === 'lg' ? 'w-6 h-6' : size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  const interactive = typeof onChange === 'function';

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onChange(star)}
            className={interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
          >
            <Star
              className={`${starSize} ${
                filled ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
