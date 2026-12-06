import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  Building2,
  ArrowLeft,
  CalendarCheck,
  Star,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StarRating from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/currency';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1400&q=80';

export default function PackageDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [pkg, setPkg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getPackage(id)
      .then((res) => {
        if (!active) return;
        setPkg(res.package);
        setReviews(res.reviews || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, showToast]);

  if (loading) return <LoadingSpinner label="Loading package details..." />;
  if (!pkg) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Package not found"
          description="This package may be inactive or removed."
          action={
            <Link to="/packages" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold">
              Browse Packages
            </Link>
          }
        />
      </div>
    );
  }

  const image = pkg.images?.[0] || FALLBACK_IMG;

  const handleBookClick = () => {
    if (!user) {
      showToast('Please log in to request a booking.', 'info');
      navigate('/login', { state: { from: `/book/${pkg.id}` } });
      return;
    }
    navigate(`/book/${pkg.id}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/packages"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Packages
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Info & Reviews */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-3xl overflow-hidden border border-slate-200 bg-slate-200 h-72 sm:h-96 shadow-sm">
            <img
              src={image}
              alt={pkg.title}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMG;
              }}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold">
                {pkg.type}
              </span>
              <Link
                to={`/destinations/${pkg.destinationId}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-teal-700"
              >
                <MapPin className="w-3.5 h-3.5 text-teal-600" />
                {pkg.destinationName}, {pkg.destinationCountry}
              </Link>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {pkg.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-400" />
                Partner: <strong className="text-slate-800">{pkg.providerCompany}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {pkg.durationDays} {pkg.durationDays === 1 ? 'Day' : 'Days'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-slate-400" />
                Capacity: {pkg.capacity} travellers
              </span>
              {pkg.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <strong>{pkg.avgRating}</strong> ({pkg.reviewCount} reviews)
                </span>
              )}
            </div>

            <hr className="my-5 border-slate-100" />

            <h2 className="font-bold text-slate-900 mb-2">About This Experience</h2>
            <p className="text-slate-600 leading-relaxed">{pkg.description}</p>

            {pkg.inclusions?.length > 0 && (
              <div className="mt-6">
                <h3 className="font-bold text-slate-900 mb-3">What&apos;s Included</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {pkg.inclusions.map((inc) => (
                    <div
                      key={inc}
                      className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-100"
                    >
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>{inc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reviews Section */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">
                Verified Traveller Reviews ({reviews.length})
              </h2>
              {pkg.avgRating > 0 && (
                <div className="flex items-center gap-2">
                  <StarRating value={Math.round(pkg.avgRating)} />
                  <span className="text-sm font-bold text-slate-800">{pkg.avgRating} / 5</span>
                </div>
              )}
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No reviews yet. Travellers with a completed booking can submit a review!
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="border border-slate-100 rounded-xl p-4 bg-slate-50/70">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div>
                        <span className="font-semibold text-sm text-slate-900">{rev.userName}</span>
                        {rev.userCity && (
                          <span className="text-xs text-slate-500 ml-2">• {rev.userCity}</span>
                        )}
                      </div>
                      <StarRating value={rev.rating} />
                    </div>
                    {rev.title && <h4 className="font-semibold text-sm text-slate-800 mb-1">{rev.title}</h4>}
                    <p className="text-sm text-slate-600">{rev.comment}</p>
                    <p className="text-xs text-slate-400 mt-2">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking Card */}
        <div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-24">
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <span className="text-3xl font-bold text-slate-900">{formatINR(pkg.price)}</span>
                <span className="text-sm text-slate-500"> / person</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                {pkg.availableSeats} spots open
              </span>
            </div>

            <div className="space-y-3 text-sm text-slate-600 bg-slate-50 rounded-xl p-4 border border-slate-100 mb-5">
              <div className="flex justify-between">
                <span>Duration</span>
                <span className="font-semibold text-slate-900">{pkg.durationDays} days</span>
              </div>
              <div className="flex justify-between">
                <span>Max Capacity</span>
                <span className="font-semibold text-slate-900">{pkg.capacity} travellers</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Mode</span>
                <span className="font-semibold text-teal-700">Sandbox Test Checkout</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBookClick}
              disabled={pkg.status !== 'active'}
              className="w-full py-3.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <CalendarCheck className="w-4 h-4" />
              Book / Request This Package
            </button>

            <p className="text-xs text-slate-500 text-center mt-3">
              You can select travel dates, link an itinerary, and simulate payment on the next step.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
