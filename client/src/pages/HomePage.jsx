import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Compass,
  CreditCard,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DestinationCard from '../components/DestinationCard';
import PackageCard from '../components/PackageCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getDestinations({ featured: 'true' }),
      api.getPackages({ sort: 'rating' }),
    ])
      .then(([destRes, pkgRes]) => {
        if (!active) return;
        setDestinations(destRes.destinations.slice(0, 4));
        setPackages(pkgRes.packages.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/destinations${searchQuery.trim() ? `?search=${encodeURIComponent(searchQuery.trim())}` : ''}`);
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
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-teal-950/65" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-semibold tracking-wide uppercase mb-5">
              <Sparkles className="w-3.5 h-3.5" /> Plan, Book & Manage Every Journey
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
              Discover Extraordinary Places. Build Your Perfect Itinerary.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Explore curated destinations, organize day-by-day travel itineraries, request or book
              verified partner packages, and manage everything from one smart travel workspace.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 bg-white p-2 rounded-2xl shadow-xl flex flex-col sm:flex-row gap-2 max-w-xl"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Santorini, Kyoto, Swiss Alps..."
                  className="w-full py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors shrink-0"
              >
                Explore Destinations
              </button>
            </form>

            <div className="mt-8 flex flex-wrap gap-6 text-xs sm:text-sm text-slate-300">
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-400" /> Curated Global Destinations
              </span>
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-400" /> Day-by-Day Itinerary Builder
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-400" /> Sandbox Test Checkout
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Compass,
              title: '1. Discover & Save',
              desc: 'Filter destinations by season and category, compare packages, and save your favourites.',
            },
            {
              icon: Calendar,
              title: '2. Plan Day-Wise Trips',
              desc: 'Create trips with fellow travellers and reorder day-by-day activities, notes, and timings.',
            },
            {
              icon: CreditCard,
              title: '3. Book & Simulate Pay',
              desc: 'Check real-time capacity, submit booking requests with mock payment, and track status.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start gap-4"
            >
              <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700 shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Loading featured destinations & packages..." />
      ) : (
        <>
          {/* Featured Destinations */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Featured Destinations
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Handpicked places with seasonal guides and local experiences.
                </p>
              </div>
              <Link
                to="/destinations"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                All destinations <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {destinations.map((dest) => (
                <DestinationCard
                  key={dest.id}
                  destination={dest}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          </section>

          {/* Popular Packages */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                  Top Packages & Services
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Tours, boutique stays, and guided activities from verified partners.
                </p>
              </div>
              <Link
                to="/packages"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
              >
                All packages <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {packages.map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          </section>
        </>
      )}

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div className="rounded-3xl bg-gradient-to-r from-teal-800 to-emerald-800 text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Ready to plan your next trip?
            </h2>
            <p className="text-teal-100 text-sm sm:text-base mt-2 max-w-xl">
              Sign in as a Traveller to create itineraries, or join as a Travel Partner to publish
              packages and manage bookings.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/trips"
              className="px-5 py-3 rounded-xl bg-white text-teal-900 font-semibold text-sm hover:bg-teal-50 transition-colors"
            >
              Open Trip Planner
            </Link>
            {!user && (
              <Link
                to="/register"
                className="px-5 py-3 rounded-xl border border-teal-300/50 text-white font-semibold text-sm hover:bg-teal-700 transition-colors"
              >
                Create Free Account
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
