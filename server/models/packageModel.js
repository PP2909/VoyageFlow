const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Tour Package', 'Hotel', 'Activity'], default: 'Tour Package' },
    description: { type: String, required: true, trim: true },
    inclusions: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
    durationDays: { type: Number, default: 3, min: 1 },
    capacity: { type: Number, default: 10, min: 1 },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive', 'draft'], default: 'active' },
  },
  { timestamps: true }
);

packageSchema.index({ destinationId: 1 });
packageSchema.index({ providerId: 1 });

const Package = mongoose.model('Package', packageSchema);

async function enrichPackages(docs) {
  if (!docs.length) return [];
  const Booking = mongoose.model('Booking');
  const Review = mongoose.model('Review');
  const pkgIds = docs.map((d) => d._id);

  const [bookingSums, reviewStats] = await Promise.all([
    Booking.aggregate([
      { $match: { packageId: { $in: pkgIds }, status: { $in: ['Pending', 'Confirmed'] } } },
      { $group: { _id: '$packageId', bookedSeats: { $sum: '$travellers' } } },
    ]),
    Review.aggregate([
      { $match: { packageId: { $in: pkgIds } } },
      { $group: { _id: '$packageId', avgRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
    ]),
  ]);

  const bookedMap = new Map(bookingSums.map((b) => [String(b._id), b.bookedSeats]));
  const reviewMap = new Map(reviewStats.map((r) => [String(r._id), r]));

  return docs.map((doc) => {
    const obj = doc.toObject ? doc.toObject() : doc;
    const provider = obj.providerId && typeof obj.providerId === 'object' ? obj.providerId : null;
    const dest = obj.destinationId && typeof obj.destinationId === 'object' ? obj.destinationId : null;
    const idStr = String(obj._id);
    const capacity = Number(obj.capacity || 0);
    const bookedSeats = Number(bookedMap.get(idStr) || 0);
    const rev = reviewMap.get(idStr);

    return {
      id: idStr,
      providerId: provider ? String(provider._id) : String(obj.providerId),
      providerName: provider?.name || '',
      providerCompany: provider?.companyName || provider?.name || '',
      destinationId: dest ? String(dest._id) : String(obj.destinationId),
      destinationName: dest?.name || '',
      destinationCountry: dest?.country || '',
      title: obj.title,
      type: obj.type,
      description: obj.description,
      inclusions: obj.inclusions || [],
      price: Number(obj.price),
      durationDays: Number(obj.durationDays),
      capacity,
      bookedSeats,
      availableSeats: Math.max(0, capacity - bookedSeats),
      images: obj.images || [],
      status: obj.status,
      avgRating: rev?.avgRating ? Number(Number(rev.avgRating).toFixed(1)) : 0,
      reviewCount: Number(rev?.reviewCount || 0),
      createdAt: obj.createdAt,
    };
  });
}

async function list({
  search,
  destinationId,
  type,
  status,
  providerId,
  maxPrice,
  minPrice,
  sort = 'newest',
  includeInactive = false,
} = {}) {
  const Destination = mongoose.model('Destination');
  const query = {};

  if (!includeInactive) {
    query.status = 'active';
  } else if (status && status !== 'all') {
    query.status = status;
  }

  if (destinationId && mongoose.Types.ObjectId.isValid(destinationId)) {
    query.destinationId = destinationId;
  }
  if (type && type !== 'All') {
    query.type = type;
  }
  if (providerId && mongoose.Types.ObjectId.isValid(providerId)) {
    query.providerId = providerId;
  }
  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    query.price = { ...(query.price || {}), $gte: Number(minPrice) };
  }
  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    query.price = { ...(query.price || {}), $lte: Number(maxPrice) };
  }

  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    const matchingDests = await Destination.find({ $or: [{ name: regex }, { country: regex }] }).select('_id');
    const matchingDestIds = matchingDests.map((d) => d._id);
    query.$or = [
      { title: regex },
      { description: regex },
      ...(matchingDestIds.length ? [{ destinationId: { $in: matchingDestIds } }] : []),
    ];
  }

  let sortSpec = { createdAt: -1 };
  if (sort === 'price_asc') sortSpec = { price: 1 };
  else if (sort === 'price_desc') sortSpec = { price: -1 };

  const docs = await Package.find(query)
    .populate('providerId', 'name companyName')
    .populate('destinationId', 'name country')
    .sort(sortSpec);

  const enriched = await enrichPackages(docs);
  if (sort === 'rating') {
    enriched.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
  }
  return enriched;
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Package.findById(id)
    .populate('providerId', 'name companyName')
    .populate('destinationId', 'name country');
  if (!doc) return null;
  const [formatted] = await enrichPackages([doc]);
  return formatted;
}

async function getDateAvailability(packageId, startDate, endDate) {
  const pkg = await findById(packageId);
  if (!pkg) return null;

  const Booking = mongoose.model('Booking');
  const agg = await Booking.aggregate([
    {
      $match: {
        packageId: new mongoose.Types.ObjectId(packageId),
        status: { $in: ['Pending', 'Confirmed'] },
        startDate: { $lte: endDate },
        endDate: { $gte: startDate },
      },
    },
    { $group: { _id: null, overlapping: { $sum: '$travellers' } } },
  ]);

  const bookedForRange = Number(agg[0]?.overlapping || 0);
  return {
    capacity: pkg.capacity,
    bookedForRange,
    remainingForRange: Math.max(0, pkg.capacity - bookedForRange),
  };
}

async function create(data) {
  const doc = await Package.create({
    providerId: data.providerId,
    destinationId: data.destinationId,
    title: data.title.trim(),
    type: data.type || 'Tour Package',
    description: data.description.trim(),
    inclusions: data.inclusions || [],
    price: Number(data.price),
    durationDays: Number(data.durationDays || 3),
    capacity: Number(data.capacity || 10),
    images: data.images || [],
    status: data.status || 'active',
  });
  return findById(doc._id);
}

async function update(id, data) {
  const doc = await Package.findById(id);
  if (!doc) return null;

  if (data.destinationId !== undefined) doc.destinationId = data.destinationId;
  if (data.title !== undefined) doc.title = data.title.trim();
  if (data.type !== undefined) doc.type = data.type;
  if (data.description !== undefined) doc.description = data.description.trim();
  if (data.inclusions !== undefined) doc.inclusions = data.inclusions;
  if (data.price !== undefined) doc.price = Number(data.price);
  if (data.durationDays !== undefined) doc.durationDays = Number(data.durationDays);
  if (data.capacity !== undefined) doc.capacity = Number(data.capacity);
  if (data.images !== undefined) doc.images = data.images;
  if (data.status !== undefined) doc.status = data.status;

  await doc.save();
  return findById(id);
}

async function remove(id) {
  const Booking = mongoose.model('Booking');
  const Review = mongoose.model('Review');
  const doc = await Package.findByIdAndDelete(id);
  if (!doc) return false;
  await Promise.all([
    Booking.deleteMany({ packageId: id }),
    Review.deleteMany({ packageId: id }),
  ]);
  return true;
}

module.exports = {
  Package,
  list,
  findById,
  getDateAvailability,
  create,
  update,
  remove,
};
