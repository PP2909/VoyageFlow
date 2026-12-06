const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Package', required: true },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', default: null },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    travellers: { type: Number, required: true, min: 1 },
    travellerDetails: { type: [mongoose.Schema.Types.Mixed], default: [] },
    specialRequests: { type: String, default: '', trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'],
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid (Test)', 'Refunded (Test)'],
      default: 'Unpaid',
    },
    paymentMethod: { type: String, default: 'Sandbox Simulator' },
    paymentRef: { type: String, default: '' },
    providerNote: { type: String, default: '' },
  },
  { timestamps: true }
);

bookingSchema.index({ userId: 1 });
bookingSchema.index({ packageId: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

function generateBookingRef() {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const num = Math.floor(100 + Math.random() * 900);
  return `TRV-${year}-${rand}${num}`;
}

async function enrichBookings(docs) {
  if (!docs.length) return [];
  const Review = mongoose.model('Review');
  const bookingIds = docs.map((d) => d._id);
  const reviewed = await Review.find({ bookingId: { $in: bookingIds } }).select('bookingId');
  const reviewedSet = new Set(reviewed.map((r) => String(r.bookingId)));

  return docs.map((doc) => {
    const obj = doc.toObject ? doc.toObject() : doc;
    const user = obj.userId && typeof obj.userId === 'object' ? obj.userId : null;
    const pkg = obj.packageId && typeof obj.packageId === 'object' ? obj.packageId : null;
    const provider = pkg?.providerId && typeof pkg.providerId === 'object' ? pkg.providerId : null;
    const dest = pkg?.destinationId && typeof pkg.destinationId === 'object' ? pkg.destinationId : null;
    const trip = obj.tripId && typeof obj.tripId === 'object' ? obj.tripId : null;

    return {
      id: String(obj._id),
      bookingRef: obj.bookingRef,
      userId: user ? String(user._id) : String(obj.userId),
      travellerName: user?.name || '',
      travellerEmail: user?.email || '',
      packageId: pkg ? String(pkg._id) : String(obj.packageId),
      packageTitle: pkg?.title || '',
      packageType: pkg?.type || '',
      packageImages: pkg?.images || [],
      providerId: provider ? String(provider._id) : pkg?.providerId ? String(pkg.providerId) : '',
      providerName: provider?.name || '',
      providerCompany: provider?.companyName || provider?.name || '',
      destinationId: dest ? String(dest._id) : pkg?.destinationId ? String(pkg.destinationId) : '',
      destinationName: dest?.name || '',
      tripId: trip ? String(trip._id) : obj.tripId ? String(obj.tripId) : null,
      tripTitle: trip?.title || '',
      startDate: obj.startDate,
      endDate: obj.endDate,
      travellers: Number(obj.travellers),
      travellerDetails: obj.travellerDetails || [],
      specialRequests: obj.specialRequests || '',
      unitPrice: Number(obj.unitPrice),
      total: Number(obj.total),
      status: obj.status,
      paymentStatus: obj.paymentStatus,
      paymentMethod: obj.paymentMethod || 'Sandbox Simulator',
      paymentRef: obj.paymentRef || '',
      providerNote: obj.providerNote || '',
      hasReview: reviewedSet.has(String(obj._id)),
      createdAt: obj.createdAt,
    };
  });
}

async function list({ userId, providerId, status } = {}) {
  const Package = mongoose.model('Package');
  const query = {};

  if (userId) query.userId = userId;
  if (status && status !== 'All') query.status = status;

  if (providerId) {
    const providerPackages = await Package.find({ providerId }).select('_id');
    query.packageId = { $in: providerPackages.map((p) => p._id) };
  }

  const docs = await Booking.find(query)
    .populate('userId', 'name email')
    .populate({
      path: 'packageId',
      select: 'title type images providerId destinationId',
      populate: [
        { path: 'providerId', select: 'name companyName' },
        { path: 'destinationId', select: 'name country' },
      ],
    })
    .populate('tripId', 'title')
    .sort({ createdAt: -1 });

  return enrichBookings(docs);
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Booking.findById(id)
    .populate('userId', 'name email')
    .populate({
      path: 'packageId',
      select: 'title type images providerId destinationId',
      populate: [
        { path: 'providerId', select: 'name companyName' },
        { path: 'destinationId', select: 'name country' },
      ],
    })
    .populate('tripId', 'title');
  if (!doc) return null;
  const [formatted] = await enrichBookings([doc]);
  return formatted;
}

async function create(data) {
  const Trip = mongoose.model('Trip');
  const doc = await Booking.create({
    bookingRef: data.bookingRef || generateBookingRef(),
    userId: data.userId,
    packageId: data.packageId,
    tripId: data.tripId || null,
    startDate: data.startDate,
    endDate: data.endDate,
    travellers: Number(data.travellers),
    travellerDetails: data.travellerDetails || [],
    specialRequests: (data.specialRequests || '').trim(),
    unitPrice: Number(data.unitPrice),
    total: Number(data.total),
    status: data.status || 'Pending',
    paymentStatus: data.paymentStatus || 'Unpaid',
    paymentMethod: data.paymentMethod || 'Sandbox Simulator',
    paymentRef: data.paymentRef || '',
  });

  if (data.tripId) {
    await Trip.updateOne({ _id: data.tripId, status: 'planning' }, { $set: { status: 'booked' } });
  }

  return findById(doc._id);
}

async function updateStatus(id, { status, paymentStatus, paymentMethod, paymentRef, providerNote }) {
  const doc = await Booking.findById(id);
  if (!doc) return null;

  if (status !== undefined) doc.status = status;
  if (paymentStatus !== undefined) doc.paymentStatus = paymentStatus;
  if (paymentMethod !== undefined) doc.paymentMethod = paymentMethod;
  if (paymentRef !== undefined) doc.paymentRef = paymentRef;
  if (providerNote !== undefined) doc.providerNote = providerNote;

  await doc.save();
  return findById(id);
}

module.exports = {
  Booking,
  list,
  findById,
  create,
  updateStatus,
};
