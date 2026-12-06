const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '', trim: true },
    comment: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

reviewSchema.index({ packageId: 1 });

const Review = mongoose.model('Review', reviewSchema);

function formatReview(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  const user = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
  const pkg = obj.packageId && typeof obj.packageId === 'object' ? obj.packageId : null;
  const dest = pkg?.destinationId && typeof pkg.destinationId === 'object' ? pkg.destinationId : null;

  return {
    id: String(obj._id),
    userId: user ? String(user._id) : String(obj.userId),
    userName: user?.name || '',
    userCity: user?.city || '',
    packageId: pkg ? String(pkg._id) : String(obj.packageId),
    packageTitle: pkg?.title || '',
    destinationName: dest?.name || '',
    bookingId: obj.bookingId ? String(obj.bookingId) : null,
    rating: Number(obj.rating),
    title: obj.title || '',
    comment: obj.comment,
    createdAt: obj.createdAt,
  };
}

async function list({ packageId, userId } = {}) {
  const query = {};
  if (packageId && mongoose.Types.ObjectId.isValid(packageId)) query.packageId = packageId;
  if (userId && mongoose.Types.ObjectId.isValid(userId)) query.userId = userId;

  const docs = await Review.find(query)
    .populate('userId', 'name city')
    .populate({
      path: 'packageId',
      select: 'title destinationId',
      populate: { path: 'destinationId', select: 'name' },
    })
    .sort({ createdAt: -1 });

  return docs.map(formatReview);
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Review.findById(id)
    .populate('userId', 'name city')
    .populate({
      path: 'packageId',
      select: 'title destinationId',
      populate: { path: 'destinationId', select: 'name' },
    });
  return formatReview(doc);
}

async function findByBookingAndUser(bookingId, userId) {
  const doc = await Review.findOne({ bookingId, userId });
  return formatReview(doc);
}

async function create({ userId, packageId, bookingId = null, rating, title = '', comment }) {
  const doc = await Review.create({
    userId,
    packageId,
    bookingId,
    rating: Number(rating),
    title: title.trim(),
    comment: comment.trim(),
  });
  return findById(doc._id);
}

async function remove(id) {
  const doc = await Review.findByIdAndDelete(id);
  return Boolean(doc);
}

module.exports = {
  Review,
  list,
  findById,
  findByBookingAndUser,
  create,
  remove,
};
