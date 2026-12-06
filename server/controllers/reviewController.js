const reviewModel = require('../models/reviewModel');
const bookingModel = require('../models/bookingModel');
const packageModel = require('../models/packageModel');
const AppError = require('../utils/AppError');
const { assertObjectId } = require('../utils/validators');

async function listReviews(req, res, next) {
  try {
    const { packageId, userId } = req.query;
    const reviews = await reviewModel.list({ packageId, userId });
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
}

async function createReview(req, res, next) {
  try {
    const { packageId, bookingId, rating, title = '', comment } = req.body;

    if (!packageId) {
      throw new AppError('Package ID is required.', 400);
    }
    assertObjectId(packageId, 'package ID');
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      throw new AppError('Rating must be an integer between 1 and 5.', 400);
    }
    if (!comment || String(comment).trim().length < 5) {
      throw new AppError('Please write a review comment (at least 5 characters).', 400);
    }

    const pkg = await packageModel.findById(packageId);
    if (!pkg) {
      throw new AppError('Package not found.', 404);
    }

    const userBookings = await bookingModel.list({ userId: req.user.id });
    let eligibleBooking = null;

    if (bookingId) {
      assertObjectId(bookingId, 'booking ID');
      eligibleBooking = userBookings.find(
        (b) =>
          String(b.id) === String(bookingId) &&
          String(b.packageId) === String(pkg.id) &&
          b.status === 'Completed'
      );
    } else {
      eligibleBooking = userBookings.find(
        (b) => String(b.packageId) === String(pkg.id) && b.status === 'Completed' && !b.hasReview
      );
    }

    if (!eligibleBooking) {
      throw new AppError(
        'You can only review packages from a completed booking that has not yet been reviewed.',
        403
      );
    }

    const existingReview = await reviewModel.findByBookingAndUser(eligibleBooking.id, req.user.id);
    if (existingReview) {
      throw new AppError('You have already submitted a review for this booking.', 409);
    }

    const review = await reviewModel.create({
      userId: req.user.id,
      packageId: pkg.id,
      bookingId: eligibleBooking.id,
      rating: numRating,
      title,
      comment,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you! Your review has been published.',
      review,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteReview(req, res, next) {
  try {
    assertObjectId(req.params.id, 'review ID');
    const review = await reviewModel.findById(req.params.id);
    if (!review) {
      throw new AppError('Review not found.', 404);
    }
    if (req.user.role !== 'admin' && String(review.userId) !== String(req.user.id)) {
      throw new AppError('You do not have permission to delete this review.', 403);
    }

    await reviewModel.remove(review.id);
    res.json({ success: true, message: 'Review deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listReviews,
  createReview,
  deleteReview,
};
