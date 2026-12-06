const userModel = require('../models/userModel');
const { User } = userModel;
const { Destination } = require('../models/destinationModel');
const { Package } = require('../models/packageModel');
const { Trip } = require('../models/tripModel');
const { Booking } = require('../models/bookingModel');
const { Review } = require('../models/reviewModel');
const AppError = require('../utils/AppError');
const { assertObjectId } = require('../utils/validators');

async function getReports(req, res, next) {
  try {
    const [
      usersByRole,
      destinationCount,
      packagesByStatus,
      bookingsByStatus,
      paidRevAgg,
      reviewAgg,
      tripCount,
      topDestinations,
    ] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Destination.countDocuments(),
      Package.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Booking.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 }, volume: { $sum: '$total' } } },
      ]),
      Booking.aggregate([
        { $match: { paymentStatus: 'Paid (Test)' } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Review.aggregate([
        { $group: { _id: null, count: { $sum: 1 }, avg: { $avg: '$rating' } } },
      ]),
      Trip.countDocuments(),
      Destination.aggregate([
        {
          $lookup: {
            from: 'packages',
            localField: '_id',
            foreignField: 'destinationId',
            as: 'pkgs',
          },
        },
        {
          $lookup: {
            from: 'bookings',
            localField: 'pkgs._id',
            foreignField: 'packageId',
            as: 'bks',
          },
        },
        {
          $project: {
            id: '$_id',
            name: 1,
            country: 1,
            booking_count: { $size: '$bks' },
            total_value: { $sum: '$bks.total' },
          },
        },
        { $sort: { booking_count: -1, total_value: -1 } },
        { $limit: 5 },
      ]),
    ]);

    res.json({
      success: true,
      reports: {
        usersByRole: usersByRole.map((u) => ({ role: u._id, count: u.count })),
        destinationCount,
        packagesByStatus: packagesByStatus.map((p) => ({ status: p._id, count: p.count })),
        bookingsByStatus: bookingsByStatus.map((b) => ({
          status: b._id,
          count: b.count,
          volume: b.volume,
        })),
        simulatedPaidRevenue: Number(paidRevAgg[0]?.total || 0),
        reviewCount: Number(reviewAgg[0]?.count || 0),
        avgRating: Number(Number(reviewAgg[0]?.avg || 0).toFixed(1)),
        tripCount,
        topDestinations: topDestinations.map((d) => ({
          id: String(d._id),
          name: d.name,
          country: d.country,
          booking_count: d.booking_count,
          total_value: d.total_value,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { role, search } = req.query;
    const users = await userModel.listAll({ role, search });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    assertObjectId(req.params.id, 'user ID');
    if (String(req.params.id) === String(req.user.id)) {
      throw new AppError('You cannot modify your own admin role or active status here.', 400);
    }

    const { role, isActive } = req.body;
    if (role !== undefined && !['admin', 'traveller', 'provider'].includes(role)) {
      throw new AppError('Invalid role specified.', 400);
    }

    const updated = await userModel.adminUpdateUser(req.params.id, { role, isActive });
    if (!updated) {
      throw new AppError('User not found.', 404);
    }

    res.json({
      success: true,
      message: 'User updated successfully.',
      user: updated,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getReports,
  listUsers,
  updateUser,
};
