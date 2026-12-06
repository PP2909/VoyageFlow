const bookingModel = require('../models/bookingModel');
const packageModel = require('../models/packageModel');
const tripModel = require('../models/tripModel');
const AppError = require('../utils/AppError');
const { assertDateRange, assertObjectId, toPositiveInt } = require('../utils/validators');

async function listBookings(req, res, next) {
  try {
    const { scope = 'my', status } = req.query;

    if (scope === 'admin') {
      if (req.user.role !== 'admin') {
        throw new AppError('Admin access required.', 403);
      }
      const bookings = await bookingModel.list({ status });
      return res.json({ success: true, bookings });
    }

    if (scope === 'provider') {
      if (req.user.role !== 'provider' && req.user.role !== 'admin') {
        throw new AppError('Provider access required.', 403);
      }
      const bookings = await bookingModel.list({
        providerId: req.user.role === 'provider' ? req.user.id : undefined,
        status,
      });
      return res.json({ success: true, bookings });
    }

    const bookings = await bookingModel.list({ userId: req.user.id, status });
    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
}

async function getBooking(req, res, next) {
  try {
    assertObjectId(req.params.id, 'booking ID');
    const booking = await bookingModel.findById(req.params.id);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    const isOwner = String(booking.userId) === String(req.user.id);
    const isProvider = req.user.role === 'provider' && String(booking.providerId) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isProvider && !isAdmin) {
      throw new AppError('You do not have permission to view this booking.', 403);
    }

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const {
      packageId,
      tripId,
      startDate,
      endDate,
      travellers,
      travellerDetails,
      specialRequests,
      payNow = false,
      paymentMethod = 'Sandbox Test Card',
    } = req.body;

    if (!packageId) {
      throw new AppError('Package ID is required.', 400);
    }
    assertObjectId(packageId, 'package ID');
    assertDateRange(startDate, endDate);
    const numTravellers = toPositiveInt(travellers || 1, 'Travellers');

    const pkg = await packageModel.findById(packageId);
    if (!pkg || pkg.status !== 'active') {
      throw new AppError('Selected package is not available for booking.', 400);
    }

    if (tripId) {
      assertObjectId(tripId, 'trip ID');
      const trip = await tripModel.findById(tripId);
      if (!trip || (String(trip.userId) !== String(req.user.id) && req.user.role !== 'admin')) {
        throw new AppError('Invalid linked trip.', 400);
      }
    }

    const availability = await packageModel.getDateAvailability(pkg.id, startDate, endDate);
    if (numTravellers > availability.remainingForRange) {
      throw new AppError(
        `Only ${availability.remainingForRange} spot(s) remaining for these dates (requested ${numTravellers}).`,
        409
      );
    }

    const total = Number((pkg.price * numTravellers).toFixed(2));
    const paymentStatus = payNow ? 'Paid (Test)' : 'Unpaid';
    const paymentRef = payNow
      ? `SBX-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
      : '';

    const booking = await bookingModel.create({
      userId: req.user.id,
      packageId: pkg.id,
      tripId: tripId || null,
      startDate,
      endDate,
      travellers: numTravellers,
      travellerDetails: Array.isArray(travellerDetails) ? travellerDetails : [],
      specialRequests: specialRequests || '',
      unitPrice: pkg.price,
      total,
      status: 'Pending',
      paymentStatus,
      paymentMethod: payNow ? String(paymentMethod).slice(0, 50) : 'Pay Later / Request',
      paymentRef,
    });

    res.status(201).json({
      success: true,
      message: payNow
        ? 'Booking request submitted with simulated test payment.'
        : 'Booking request submitted successfully.',
      booking,
    });
  } catch (err) {
    next(err);
  }
}

async function simulatePayment(req, res, next) {
  try {
    assertObjectId(req.params.id, 'booking ID');
    const booking = await bookingModel.findById(req.params.id);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (String(booking.userId) !== String(req.user.id) && req.user.role !== 'admin') {
      throw new AppError('You do not have permission to pay for this booking.', 403);
    }
    if (['Cancelled', 'Rejected'].includes(booking.status)) {
      throw new AppError(`Cannot process test payment for a ${booking.status} booking.`, 400);
    }
    if (booking.paymentStatus === 'Paid (Test)') {
      throw new AppError('Test payment has already been completed for this booking.', 400);
    }

    const { paymentMethod = 'Sandbox Test Card' } = req.body;
    const paymentRef = `SBX-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const updated = await bookingModel.updateStatus(booking.id, {
      paymentStatus: 'Paid (Test)',
      paymentMethod: String(paymentMethod).slice(0, 50),
      paymentRef,
    });

    res.json({
      success: true,
      message: 'Mock sandbox payment succeeded. No real card details were collected or stored.',
      booking: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    assertObjectId(req.params.id, 'booking ID');
    const booking = await bookingModel.findById(req.params.id);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    const { status, providerNote } = req.body;
    const validStatuses = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];
    if (!validStatuses.includes(status)) {
      throw new AppError('Invalid booking status.', 400);
    }

    const isOwner = String(booking.userId) === String(req.user.id);
    const isProvider = req.user.role === 'provider' && String(booking.providerId) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';

    if (isAdmin) {
      // Admin can perform any valid transition
    } else if (isProvider) {
      if (!['Confirmed', 'Rejected', 'Completed'].includes(status)) {
        throw new AppError('Providers can only confirm, reject, or complete bookings.', 403);
      }
      if (status === 'Confirmed' && booking.status !== 'Pending') {
        throw new AppError('Only Pending bookings can be confirmed.', 400);
      }
      if (status === 'Rejected' && booking.status !== 'Pending') {
        throw new AppError('Only Pending bookings can be rejected.', 400);
      }
      if (status === 'Completed' && booking.status !== 'Confirmed') {
        throw new AppError('Only Confirmed bookings can be marked as completed.', 400);
      }
    } else if (isOwner) {
      if (status !== 'Cancelled') {
        throw new AppError('Travellers can only cancel their own bookings.', 403);
      }
      if (!['Pending', 'Confirmed'].includes(booking.status)) {
        throw new AppError(`Bookings with status "${booking.status}" cannot be cancelled.`, 400);
      }
    } else {
      throw new AppError('You do not have permission to update this booking.', 403);
    }

    let nextPaymentStatus = booking.paymentStatus;
    if (['Cancelled', 'Rejected'].includes(status) && booking.paymentStatus === 'Paid (Test)') {
      nextPaymentStatus = 'Refunded (Test)';
    }

    const updated = await bookingModel.updateStatus(booking.id, {
      status,
      paymentStatus: nextPaymentStatus,
      providerNote: providerNote !== undefined ? String(providerNote).trim() : booking.providerNote,
    });

    res.json({
      success: true,
      message: `Booking status updated to ${status}.`,
      booking: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listBookings,
  getBooking,
  createBooking,
  simulatePayment,
  updateBookingStatus,
};
