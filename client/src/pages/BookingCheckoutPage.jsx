import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Users,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatINR } from '../utils/currency';

export default function BookingCheckoutPage() {
  const { packageId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState(null);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState('2027-02-10');
  const [endDate, setEndDate] = useState('2027-02-14');
  const [travellers, setTravellers] = useState(2);
  const [tripId, setTripId] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [payNow, setPayNow] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('Sandbox Test Card');

  const [availability, setAvailability] = useState(null);
  const [availError, setAvailError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.getPackage(packageId), api.getTrips()])
      .then(([pkgRes, tripRes]) => {
        setPkg(pkgRes.package);
        setTrips(tripRes.trips || []);
        // Set default endDate based on durationDays
        const start = new Date('2027-02-10T00:00:00Z');
        const end = new Date(start);
        end.setUTCDate(start.getUTCDate() + Math.max(1, pkgRes.package.durationDays || 1));
        setEndDate(end.toISOString().slice(0, 10));
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [packageId, showToast]);

  useEffect(() => {
    if (!pkg || !startDate || !endDate) return;
    if (new Date(endDate) < new Date(startDate)) {
      setAvailError('End date must be on or after start date.');
      setAvailability(null);
      return;
    }
    setAvailError('');
    api
      .checkAvailability(pkg.id, { startDate, endDate })
      .then((res) => setAvailability(res.availability))
      .catch((err) => setAvailError(err.message));
  }, [pkg, startDate, endDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (availError) {
      showToast(availError, 'error');
      return;
    }
    if (availability && travellers > availability.remainingForRange) {
      showToast(`Only ${availability.remainingForRange} spot(s) available for these dates.`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const companionNames = (user?.savedTravellers || [])
        .slice(0, Math.max(0, travellers - 1))
        .map((c) => ({ name: c.name, relation: c.relation }));
      const travellerDetails = [{ name: user?.name || 'Primary Traveller', relation: 'Primary' }, ...companionNames];

      const res = await api.createBooking({
        packageId: pkg.id,
        tripId: tripId ? Number(tripId) : null,
        startDate,
        endDate,
        travellers: Number(travellers),
        travellerDetails,
        specialRequests,
        payNow,
        paymentMethod,
      });

      showToast(res.message);
      navigate(`/bookings/${res.booking.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing booking checkout..." />;
  if (!pkg) return null;

  const estimatedTotal = (pkg.price * Number(travellers || 1)).toFixed(2);
  const insufficientCapacity =
    availability && Number(travellers) > availability.remainingForRange;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to={`/packages/${pkg.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Package Details
      </Link>

      <h1 className="font-display text-3xl font-bold text-slate-900 mb-2">
        Booking Request & Test Checkout
      </h1>
      <p className="text-slate-600 text-sm mb-8">
        Confirm dates, validate availability, and choose your simulated payment option.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
          {/* Dates & Travellers */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-teal-700" /> Travel Dates & Group Size
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">End Date</label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Travellers</label>
                <input
                  type="number"
                  min="1"
                  max={pkg.capacity}
                  required
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            {availError ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {availError}
              </div>
            ) : availability ? (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  insufficientCapacity
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Availability for {startDate} to {endDate}:{' '}
                  <strong>{availability.remainingForRange}</strong> of {availability.capacity} spots remaining.
                </span>
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Link to Existing Trip Itinerary (Optional)
              </label>
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">-- Do not link to a trip --</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.startDate} → {t.endDate})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Special Requests / Notes
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Dietary needs, room preferences, airport pickup notes..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Sandbox Payment Simulation */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-teal-700" /> Payment Simulation (Sandbox)
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold uppercase">
                Test Mode Only
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                This student demo simulates payment authorization without collecting or storing real
                card numbers, CVVs, or banking credentials.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPayNow(true)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  payNow
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-bold text-slate-900">Simulate Instant Test Payment</p>
                <p className="text-xs text-slate-500 mt-0.5">Marks payment as Paid (Test) immediately</p>
              </button>

              <button
                type="button"
                onClick={() => setPayNow(false)}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  !payNow
                    ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-bold text-slate-900">Request Booking First (Pay Later)</p>
                <p className="text-xs text-slate-500 mt-0.5">Submit as Unpaid and pay after confirmation</p>
              </button>
            </div>

            {payNow && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Simulated Sandbox Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Sandbox Test Card">Sandbox Test Card (No Card Input Needed)</option>
                  <option value="Sandbox UPI Test">Sandbox UPI Test Mode</option>
                  <option value="Sandbox Demo Wallet">Sandbox Demo Wallet</option>
                </select>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || Boolean(availError) || insufficientCapacity}
            className="w-full py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm shadow-sm disabled:opacity-50 transition-colors"
          >
            {submitting
              ? 'Submitting Booking...'
              : payNow
              ? `Submit Booking & Simulate Test Payment (${formatINR(estimatedTotal)})`
              : `Submit Booking Request (${formatINR(estimatedTotal)})`}
          </button>
        </form>

        {/* Summary Sidebar */}
        <div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm sticky top-24 space-y-4">
            <img
              src={pkg.images?.[0]}
              alt={pkg.title}
              className="w-full h-40 object-cover rounded-xl bg-slate-200"
            />
            <div>
              <span className="text-xs font-semibold text-teal-700">{pkg.type}</span>
              <h3 className="font-bold text-slate-900">{pkg.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {pkg.destinationName}, {pkg.destinationCountry}
              </p>
            </div>

            <hr className="border-slate-100" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Price per traveller</span>
                <span>{formatINR(pkg.price)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Travellers
                </span>
                <span>× {travellers}</span>
              </div>
              <hr className="border-slate-100" />
              <div className="flex justify-between font-bold text-base text-slate-900">
                <span>Total (Test)</span>
                <span>{formatINR(estimatedTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
