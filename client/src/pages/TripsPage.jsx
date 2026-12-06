import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, Users, MapPin, Trash2, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function TripsPage() {
  const { showToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api
      .getTrips()
      .then((res) => setTrips(res.trips))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteTrip(deleteTarget.id);
      setTrips((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      showToast('Trip deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your trips..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Trip Planner & Itineraries</h1>
          <p className="text-slate-600 mt-1">
            Organize destinations, dates, companions, and day-by-day activities.
          </p>
        </div>
        <Link
          to="/trips/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> Create New Trip
        </Link>
      </div>

      {trips.length === 0 ? (
        <EmptyState
          title="No trips planned yet"
          description="Start building your first trip itinerary by choosing a destination and travel dates."
          action={
            <Link
              to="/trips/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Plan Your First Trip
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map((trip) => (
            <div
              key={trip.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="h-36 bg-slate-200 relative overflow-hidden">
                <img
                  src={
                    trip.destinationImages?.[0] ||
                    'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=80'
                  }
                  alt={trip.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3">
                  <StatusBadge status={trip.status} />
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs font-semibold text-teal-700 flex items-center gap-1 mb-1">
                  <MapPin className="w-3.5 h-3.5" /> {trip.destinationName}
                  {trip.destinationCountry ? `, ${trip.destinationCountry}` : ''}
                </p>
                <h2 className="font-bold text-lg text-slate-900 mb-2">{trip.title}</h2>

                <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {trip.startDate} → {trip.endDate}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {trip.travellers} {trip.travellers === 1 ? 'traveller' : 'travellers'} •{' '}
                    {trip.itemCount || 0} itinerary items
                  </p>
                </div>

                <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(trip)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete trip"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link
                    to={`/trips/${trip.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-50 text-teal-800 hover:bg-teal-700 hover:text-white text-xs font-semibold transition-colors"
                  >
                    Open Itinerary <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Trip?"
        message={`Are you sure you want to delete "${deleteTarget?.title}" and all its itinerary items?`}
        confirmLabel="Delete Trip"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
