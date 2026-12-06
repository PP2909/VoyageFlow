import { Link } from 'react-router-dom';
import { MapPin, Calendar, Bookmark, ArrowRight } from 'lucide-react';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80';

export default function DestinationCard({ destination, onToggleSave, showSave = true }) {
  const image = destination.images?.[0] || FALLBACK_IMG;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col">
      <div className="relative h-52 overflow-hidden bg-slate-200">
        <img
          src={image}
          alt={destination.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMG;
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-sm">
          {destination.category}
        </span>
        {showSave && onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleSave(destination.id);
            }}
            className={`absolute top-3 right-3 p-2 rounded-full shadow-sm transition-colors ${
              destination.isSaved
                ? 'bg-amber-500 text-white'
                : 'bg-white/90 text-slate-700 hover:bg-white hover:text-amber-600'
            }`}
            title={destination.isSaved ? 'Remove from saved' : 'Save destination'}
          >
            <Bookmark className="w-4 h-4" fill={destination.isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
        <div className="absolute bottom-3 left-3 right-3 text-white">
          <h3 className="font-display font-bold text-xl leading-tight">{destination.name}</h3>
          <p className="text-xs text-slate-200 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5" /> {destination.country}
            {destination.region ? ` • ${destination.region}` : ''}
          </p>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <p className="text-sm text-slate-600 line-clamp-2 mb-3">{destination.description}</p>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
          <Calendar className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span className="truncate">Best: {destination.bestSeason}</span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            {destination.packageCount || 0} {destination.packageCount === 1 ? 'package' : 'packages'} available
          </span>
          <Link
            to={`/destinations/${destination.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Explore <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
