import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Users, ArrowRight, Star } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/currency';

const STATUS_TABS = ['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getBookings({ scope: 'my', status: statusFilter })
      .then((res) => setBookings(res.bookings))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [statusFilter, showToast]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await api.updateBookingStatus(cancelTarget.id, { status: 'Cancelled' });
      setBookings((prev) => prev.map((b) => (b.id === cancelTarget.id ? res.booking : b)));
      showToast('Booking cancelled.');
      setCancelTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">My Bookings</h1>
          <p className="text-slate-600 mt-1">
            Track booking status, test payment receipts, and completed trip reviews.
          </p>
        </div>
        <Link
          to="/packages"
          className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold self-start"
        >
          Browse Packages
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              statusFilter === tab
                ? 'bg-teal-700 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description="Explore our packages and request your next travel experience."
          action={
            <Link to="/packages" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold">
              Explore Packages
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-md">
                    {b.bookingRef}
                  </span>
                  <StatusBadge status={b.status} />
                  <StatusBadge status={b.paymentStatus} />
                </div>
                <h2 className="font-bold text-lg text-slate-900">{b.packageTitle}</h2>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {b.startDate} → {b.endDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {b.travellers} traveller(s)
                  </span>
                  <span className="font-semibold text-slate-900">{formatINR(b.total)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {b.status === 'Completed' && !b.hasReview && (
                  <Link
                    to={`/reviews?bookingId=${b.id}&packageId=${b.packageId}`}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Star className="w-3.5 h-3.5" /> Leave Review
                  </Link>
                )}
                {['Pending', 'Confirmed'].includes(b.status) && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(b)}
                    className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                )}
                <Link
                  to={`/bookings/${b.id}`}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  Details <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking?"
        message={`Cancel booking ${cancelTarget?.bookingRef} for "${cancelTarget?.packageTitle}"?`}
        confirmLabel="Confirm Cancellation"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
