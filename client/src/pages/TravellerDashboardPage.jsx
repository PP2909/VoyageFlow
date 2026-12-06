import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  CalendarCheck,
  Bookmark,
  Star,
  Plus,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import DestinationCard from '../components/DestinationCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatINR } from '../utils/currency';

export default function TravellerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [savedDests, setSavedDests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getTrips(), api.getBookings({ scope: 'my' }), api.getSavedDestinations()])
      .then(([tripRes, bookRes, savedRes]) => {
        setTrips(tripRes.trips || []);
        setBookings(bookRes.bookings || []);
        setSavedDests((savedRes.destinations || []).map((d) => ({ ...d, isSaved: true })));
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleToggleSave = async (destId) => {
    try {
      const res = await api.toggleSavedDestination(destId);
      if (!res.saved) {
        setSavedDests((prev) => prev.filter((d) => d.id !== destId));
      }
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your travel dashboard..." />;

  const activeBookings = bookings.filter((b) => ['Pending', 'Confirmed'].includes(b.status));
  const pendingReviewBookings = bookings.filter((b) => b.status === 'Completed' && !b.hasReview);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="text-slate-600 mt-1">
            Manage your planned trips, active bookings, and saved destinations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/trips/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Plan New Trip
          </Link>
          <Link
            to="/packages"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
          >
            Explore Packages
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Planned Trips', value: trips.length, icon: Compass, color: 'bg-teal-50 text-teal-700' },
          { label: 'Active Bookings', value: activeBookings.length, icon: CalendarCheck, color: 'bg-emerald-50 text-emerald-700' },
          { label: 'Saved Destinations', value: savedDests.length, icon: Bookmark, color: 'bg-amber-50 text-amber-700' },
          { label: 'Ready to Review', value: pendingReviewBookings.length, icon: Star, color: 'bg-purple-50 text-purple-700' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center mb-3`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Pending Reviews Callout */}
      {pendingReviewBookings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-amber-900">Share your feedback on completed trips</h2>
            <p className="text-sm text-amber-800 mt-0.5">
              You have {pendingReviewBookings.length} completed booking(s) waiting for a review.
            </p>
          </div>
          <Link
            to={`/reviews?bookingId=${pendingReviewBookings[0].id}&packageId=${pendingReviewBookings[0].packageId}`}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold self-start"
          >
            Write Review Now
          </Link>
        </div>
      )}

      {/* Trips & Bookings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-slate-900">Your Trips</h2>
            <Link to="/trips" className="text-xs font-semibold text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          {trips.length === 0 ? (
            <p className="text-sm text-slate-500">No trips yet. Start by planning a trip!</p>
          ) : (
            <div className="space-y-3">
              {trips.slice(0, 4).map((t) => (
                <Link
                  key={t.id}
                  to={`/trips/${t.id}`}
                  className="block p-3.5 rounded-xl border border-slate-200 hover:border-teal-400 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-sm text-slate-900">{t.title}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-600" /> {t.destinationName} •{' '}
                    {t.startDate} → {t.endDate}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-slate-900">Recent Bookings</h2>
            <Link to="/my-bookings" className="text-xs font-semibold text-teal-700 hover:underline">
              View all
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500">No bookings submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 4).map((b) => (
                <Link
                  key={b.id}
                  to={`/bookings/${b.id}`}
                  className="block p-3.5 rounded-xl border border-slate-200 hover:border-teal-400 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-teal-700">{b.bookingRef}</span>
                    <div className="flex gap-1.5">
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                  </div>
                  <p className="font-semibold text-sm text-slate-900">{b.packageTitle}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {b.startDate} → {b.endDate} • {formatINR(b.total)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved Destinations */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-slate-900">Saved Destinations</h2>
          <Link
            to="/destinations"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline"
          >
            Discover more <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {savedDests.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
            Bookmark destinations while browsing to keep them handy here!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {savedDests.map((d) => (
              <DestinationCard key={d.id} destination={d} onToggleSave={handleToggleSave} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
