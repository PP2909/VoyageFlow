import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Bookmark,
  Compass,
  DollarSign,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PackageCard from '../components/PackageCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/currency';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80';

export default function DestinationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [destination, setDestination] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDestination(id)
      .then((res) => {
        if (!active) return;
        setDestination(res.destination);
        setPackages(res.packages || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user, showToast]);

  const handleToggleSave = async () => {
    if (!user) {
      showToast('Please log in to save destinations.', 'info');
      navigate('/login');
      return;
    }
    try {
      const res = await api.toggleSavedDestination(destination.id);
      setDestination((prev) => ({ ...prev, isSaved: res.saved }));
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading destination guide..." />;
  if (!destination) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Destination not found"
          description="The destination you requested may have been removed."
          action={
            <Link to="/destinations" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold">
              Back to Destinations
            </Link>
          }
        />
      </div>
    );
  }

  const mainImg = destination.images?.[0] || FALLBACK_IMG;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/destinations"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Destinations
      </Link>

      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 h-72 sm:h-96 shadow-lg">
        <img
          src={mainImg}
          alt={destination.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMG;
          }}
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/30 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-teal-600/90 text-xs font-semibold mb-2">
              {destination.category}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold">{destination.name}</h1>
            <p className="text-slate-200 flex items-center gap-1.5 mt-1 text-sm">
              <MapPin className="w-4 h-4 text-teal-400" />
              {destination.country}
              {destination.region ? ` • ${destination.region}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleToggleSave}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                destination.isSaved
                  ? 'bg-amber-500 text-white'
                  : 'bg-white/95 text-slate-900 hover:bg-white'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={destination.isSaved ? 'currentColor' : 'none'} />
              {destination.isSaved ? 'Saved' : 'Save Destination'}
            </button>
            <Link
              to={`/trips/new?destinationId=${destination.id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <Compass className="w-4 h-4" /> Plan a Trip Here
            </Link>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 mb-3">Overview</h2>
            <p className="text-slate-600 leading-relaxed">{destination.description}</p>

            {destination.highlights?.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Top Highlights
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {destination.highlights.map((hl) => (
                    <div
                      key={hl}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-teal-50/70 border border-teal-100 text-sm text-slate-800"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {destination.images?.length > 1 && (
            <div className="grid grid-cols-2 gap-4">
              {destination.images.map((imgUrl, i) => (
                <img
                  key={i}
                  src={imgUrl}
                  alt={`${destination.name} view ${i + 1}`}
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_IMG;
                  }}
                  className="rounded-2xl h-48 w-full object-cover border border-slate-200"
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Travel Snapshot</h3>
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Best Time to Visit</p>
                <p className="text-sm font-semibold text-slate-900">{destination.bestSeason}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <DollarSign className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">Estimated Trip Budget</p>
                <p className="text-sm font-semibold text-slate-900">
                  {destination.averageBudget ? `~${formatINR(destination.averageBudget)} / person` : 'Flexible'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Packages in Destination */}
      <section className="mt-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Packages & Services in {destination.name}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Curated tours, stays, and experiences ready to book.
            </p>
          </div>
        </div>

        {packages.length === 0 ? (
          <EmptyState
            title="No active packages here yet"
            description="You can still plan a custom day-by-day itinerary for this destination!"
            action={
              <Link
                to={`/trips/new?destinationId=${destination.id}`}
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold"
              >
                Create Custom Trip
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
