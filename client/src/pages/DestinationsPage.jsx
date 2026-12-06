import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import DestinationCard from '../components/DestinationCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const CATEGORIES = ['All', 'Beach', 'Mountain', 'Heritage', 'Adventure', 'Wellness', 'City'];

export default function DestinationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [season, setSeason] = useState(searchParams.get('season') || '');
  const [sort, setSort] = useState('featured');
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 250);
  const debouncedSeason = useDebounce(season, 250);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDestinations({
        search: debouncedSearch,
        category,
        season: debouncedSeason,
        sort,
      })
      .then((res) => {
        if (active) setDestinations(res.destinations);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, debouncedSeason, sort, user, showToast]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const handleToggleSave = async (destId) => {
    if (!user) {
      showToast('Please log in to save destinations.', 'info');
      navigate('/login');
      return;
    }
    try {
      const res = await api.toggleSavedDestination(destId);
      setDestinations((prev) =>
        prev.map((d) => (d.id === destId ? { ...d, isSaved: res.saved } : d))
      );
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Destination Catalogue
        </h1>
        <p className="text-slate-600 mt-2">
          Search destinations by name, best season to visit, or travel category.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-8 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search city, country, or keyword..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
            />
          </div>

          <div className="relative">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              placeholder="Filter by month/season (e.g. October, May)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-500 outline-none"
          >
            <option value="featured">Sort: Featured First</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="budget_asc">Sort: Budget (Low to High)</option>
            <option value="newest">Sort: Recently Added</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Searching destinations..." />
      ) : destinations.length === 0 ? (
        <EmptyState
          title="No destinations matched your filters"
          description="Try clearing the search term, season filter, or picking a different category."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSeason('');
                handleCategoryChange('All');
              }}
              className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {destinations.map((dest) => (
            <DestinationCard key={dest.id} destination={dest} onToggleSave={handleToggleSave} />
          ))}
        </div>
      )}
    </div>
  );
}
