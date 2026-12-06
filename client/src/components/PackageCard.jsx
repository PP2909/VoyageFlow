import { Link } from 'react-router-dom';
import { Clock, Users, MapPin, Star } from 'lucide-react';
import { formatINR } from '../utils/currency';

const FALLBACK_PKG_IMG =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80';

export default function PackageCard({ pkg }) {
  const image = pkg.images?.[0] || FALLBACK_PKG_IMG;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col">
      <div className="relative h-48 overflow-hidden bg-slate-200">
        <img
          src={image}
          alt={pkg.title}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_PKG_IMG;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-700 text-white shadow-sm">
          {pkg.type}
        </span>
        {pkg.avgRating > 0 && (
          <span className="absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 flex items-center gap-1 shadow-sm">
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            {pkg.avgRating} ({pkg.reviewCount})
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center gap-1 text-xs font-medium text-teal-700 mb-1">
          <MapPin className="w-3.5 h-3.5" />
          <span>{pkg.destinationName}, {pkg.destinationCountry}</span>
        </div>

        <h3 className="font-bold text-base text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2 mb-2">
          {pkg.title}
        </h3>
        <p className="text-sm text-slate-600 line-clamp-2 mb-3">{pkg.description}</p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-4">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {pkg.durationDays} {pkg.durationDays === 1 ? 'Day' : 'Days'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            {pkg.availableSeats} / {pkg.capacity} spots
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-slate-900">{formatINR(pkg.price)}</span>
            <span className="text-xs text-slate-500"> / person</span>
          </div>
          <Link
            to={`/packages/${pkg.id}`}
            className="px-3.5 py-2 rounded-xl bg-teal-50 text-teal-800 hover:bg-teal-700 hover:text-white text-xs font-semibold transition-colors"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
