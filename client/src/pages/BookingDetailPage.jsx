import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Users,
  CreditCard,
  CheckCircle2,
  MapPin,
  Star,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/currency';

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api
      .getBooking(id)
      .then((res) => setBooking(res.booking))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, showToast]);

  const handleSimulatePayment = async () => {
    setPaying(true);
    try {
      const res = await api.simulatePayment(booking.id, { paymentMethod: 'Sandbox Test Card' });
      setBooking(res.booking);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleCancelBooking = async () => {
    setCancelling(true);
    try {
      const res = await api.updateBookingStatus(booking.id, { status: 'Cancelled' });
      setBooking(res.booking);
      setCancelOpen(false);
      showToast('Booking cancelled.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading booking details..." />;
  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          title="Booking not found"
          action={
            <Link to="/my-bookings" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold">
              Back to My Bookings
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = booking.userId === user?.id;
  const canCancel = isOwner && ['Pending', 'Confirmed'].includes(booking.status);
  const canPay =
    isOwner &&
    booking.paymentStatus === 'Unpaid' &&
    !['Cancelled', 'Rejected'].includes(booking.status);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/my-bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Bookings
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-700 uppercase tracking-wider mb-1">
              <CheckCircle2 className="w-4 h-4" /> Booking Reference
            </div>
            <h1 className="font-mono text-2xl sm:text-3xl font-bold text-slate-900">
              {booking.bookingRef}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Created on {new Date(booking.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={booking.status} />
            <StatusBadge status={booking.paymentStatus} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Package & Destination
            </h2>
            <Link
              to={`/packages/${booking.packageId}`}
              className="block font-bold text-lg text-slate-900 hover:text-teal-700"
            >
              {booking.packageTitle}
            </Link>
            <p className="text-sm text-slate-600 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-teal-600" /> {booking.destinationName} •{' '}
              {booking.packageType}
            </p>
            <p className="text-sm text-slate-600 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" /> {booking.startDate} → {booking.endDate}
            </p>
            <p className="text-sm text-slate-600 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-slate-400" /> {booking.travellers} traveller(s)
            </p>
            {booking.tripId && (
              <Link
                to={`/trips/${booking.tripId}`}
                className="inline-block text-xs font-semibold text-teal-700 hover:underline mt-1"
              >
                View Linked Trip Itinerary: {booking.tripTitle} →
              </Link>
            )}
          </div>

          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2.5 text-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Sandbox Payment Summary
            </h2>
            <div className="flex justify-between text-slate-600">
              <span>Unit Price</span>
              <span>{formatINR(booking.unitPrice)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Travellers</span>
              <span>× {booking.travellers}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t border-slate-200">
              <span>Total</span>
              <span>{formatINR(booking.total)}</span>
            </div>
            <div className="pt-2 text-xs text-slate-500 space-y-1">
              <p>
                <strong>Method:</strong> {booking.paymentMethod}
              </p>
              {booking.paymentRef && (
                <p>
                  <strong>Test Payment Ref:</strong>{' '}
                  <span className="font-mono">{booking.paymentRef}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {(booking.specialRequests || booking.providerNote) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {booking.specialRequests && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold uppercase text-slate-500 mb-1">Your Requests</p>
                <p className="text-sm text-slate-700">{booking.specialRequests}</p>
              </div>
            )}
            {booking.providerNote && (
              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
                <p className="text-xs font-bold uppercase text-teal-800 mb-1">Partner Note</p>
                <p className="text-sm text-teal-900">{booking.providerNote}</p>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
          {canPay && (
            <button
              type="button"
              onClick={handleSimulatePayment}
              disabled={paying}
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              {paying ? 'Processing Sandbox Pay...' : 'Simulate Test Payment Now'}
            </button>
          )}

          {booking.status === 'Completed' && isOwner && !booking.hasReview && (
            <Link
              to={`/reviews?bookingId=${booking.id}&packageId=${booking.packageId}`}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Star className="w-4 h-4" /> Write a Review
            </Link>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="px-5 py-2.5 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-sm font-semibold inline-flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" /> Cancel Booking
            </button>
          )}
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Cancel this booking?"
        message={`Are you sure you want to cancel booking ${booking.bookingRef}? If you simulated payment, it will be marked Refunded (Test).`}
        confirmLabel="Yes, Cancel Booking"
        loading={cancelling}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
