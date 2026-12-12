import React from 'react';
import { Star } from 'lucide-react';

/**
 * "★ 4.6 (12)" — a seller's or rider's average from delivered orders.
 * Renders nothing until somebody has rated: a new shop showing "0.0" reads as
 * a bad shop, when the truth is that nobody has said yet.
 */
export default function RatingBadge({ rating, className = '' }) {
  if (!rating || !(rating.count > 0) || rating.average == null) return null;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[12px] font-bold text-amber-700 ${className}`}
      aria-label={`${rating.average} out of 5 from ${rating.count} ratings`}
    >
      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
      {rating.average.toFixed(1)}
      <span className="text-gray-400 font-semibold">({rating.count})</span>
    </span>
  );
}
