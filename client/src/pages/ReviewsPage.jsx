import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquarePlus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StarRating from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ReviewsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const preselectedBookingId = searchParams.get('bookingId') || '';

  const [reviews, setReviews] = useState([]);
  const [eligibleBookings, setEligibleBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedBookingId, setSelectedBookingId] = useState(preselectedBookingId);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const requests = [api.getReviews()];
    if (user) {
      requests.push(api.getBookings({ scope: 'my', status: 'Completed' }));
    }

    Promise.all(requests)
      .then(([revRes, bookRes]) => {
        setReviews(revRes.reviews || []);
        if (bookRes) {
          const unreviewed = (bookRes.bookings || []).filter((b) => !b.hasReview);
          setEligibleBookings(unreviewed);
          if (!preselectedBookingId && unreviewed.length > 0) {
            setSelectedBookingId(String(unreviewed[0].id));
          }
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user, preselectedBookingId, showToast]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    const booking = eligibleBookings.find((b) => String(b.id) === String(selectedBookingId));
    if (!booking) {
      showToast('Please select a completed booking to review.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createReview({
        packageId: booking.packageId,
        bookingId: booking.id,
        rating,
        title,
        comment,
      });
      setReviews((prev) => [res.review, ...prev]);
      setEligibleBookings((prev) => prev.filter((b) => b.id !== booking.id));
      setTitle('');
      setComment('');
      setRating(5);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await api.deleteReview(reviewId);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      showToast('Review deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading traveller reviews..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Verified Traveller Reviews
        </h1>
        <p className="text-slate-600 mt-1">
          Authentic feedback submitted by travellers after completing booked packages.
        </p>
      </div>

      {/* Write Review Form for Completed Bookings */}
      {user && eligibleBookings.length > 0 && (
        <form
          onSubmit={handleSubmitReview}
          className="bg-white rounded-2xl border border-teal-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-teal-700" /> Leave a Review for a Completed Trip
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Completed Booking
              </label>
              <select
                value={selectedBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {eligibleBookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.packageTitle} ({b.bookingRef})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Your Rating</label>
              <div className="pt-1.5">
                <StarRating value={rating} onChange={setRating} size="lg" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Headline (Optional)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Memorable experience and wonderful hospitality"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Your Review</label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you enjoyed, highlights, and tips for future travellers..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
          >
            {submitting ? 'Publishing...' : 'Publish Review'}
          </button>
        </form>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.map((rev) => (
          <div key={rev.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
              <div>
                <Link
                  to={`/packages/${rev.packageId}`}
                  className="font-bold text-base text-slate-900 hover:text-teal-700"
                >
                  {rev.packageTitle}
                </Link>
                <p className="text-xs text-slate-500">
                  {rev.destinationName} • Reviewed by <strong>{rev.userName}</strong>
                  {rev.userCity ? ` (${rev.userCity})` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StarRating value={rev.rating} />
                {(user?.role === 'admin' || user?.id === rev.userId) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(rev.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            {rev.title && <h3 className="font-semibold text-sm text-slate-800 mb-1">{rev.title}</h3>}
            <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
            <p className="text-xs text-slate-400 mt-3">
              {new Date(rev.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
