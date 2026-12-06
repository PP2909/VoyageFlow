const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', default: null },
    destinationName: { type: String, default: '', trim: true },
    title: { type: String, required: true, trim: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    travellers: { type: Number, default: 1, min: 1 },
    travellerNames: { type: [String], default: [] },
    budget: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '', trim: true },
    status: { type: String, enum: ['planning', 'booked', 'completed'], default: 'planning' },
  },
  { timestamps: true }
);

tripSchema.index({ userId: 1 });

const Trip = mongoose.model('Trip', tripSchema);

async function enrichTrips(docs) {
  if (!docs.length) return [];
  const ItineraryItem = mongoose.model('ItineraryItem');
  const tripIds = docs.map((d) => d._id);

  const itemCounts = await ItineraryItem.aggregate([
    { $match: { tripId: { $in: tripIds } } },
    { $group: { _id: '$tripId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(itemCounts.map((c) => [String(c._id), c.count]));

  return docs.map((doc) => {
    const obj = doc.toObject ? doc.toObject() : doc;
    const dest = obj.destinationId && typeof obj.destinationId === 'object' ? obj.destinationId : null;
    return {
      id: String(obj._id),
      userId: String(obj.userId),
      destinationId: dest ? String(dest._id) : obj.destinationId ? String(obj.destinationId) : null,
      destinationName: dest?.name || obj.destinationName || '',
      destinationCountry: dest?.country || '',
      destinationImages: dest?.images || [],
      title: obj.title,
      startDate: obj.startDate,
      endDate: obj.endDate,
      travellers: Number(obj.travellers),
      travellerNames: obj.travellerNames || [],
      budget: Number(obj.budget || 0),
      notes: obj.notes || '',
      status: obj.status,
      itemCount: countMap.get(String(obj._id)) || 0,
      createdAt: obj.createdAt,
    };
  });
}

async function listByUser(userId) {
  const docs = await Trip.find({ userId })
    .populate('destinationId', 'name country images')
    .sort({ startDate: 1, createdAt: -1 });
  return enrichTrips(docs);
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Trip.findById(id).populate('destinationId', 'name country images');
  if (!doc) return null;
  const [formatted] = await enrichTrips([doc]);
  return formatted;
}

async function create(data) {
  const doc = await Trip.create({
    userId: data.userId,
    destinationId: data.destinationId || null,
    destinationName: (data.destinationName || '').trim(),
    title: data.title.trim(),
    startDate: data.startDate,
    endDate: data.endDate,
    travellers: Number(data.travellers || 1),
    travellerNames: data.travellerNames || [],
    budget: Number(data.budget || 0),
    notes: (data.notes || '').trim(),
    status: data.status || 'planning',
  });
  return findById(doc._id);
}

async function update(id, data) {
  const doc = await Trip.findById(id);
  if (!doc) return null;

  if (data.destinationId !== undefined) doc.destinationId = data.destinationId || null;
  if (data.destinationName !== undefined) doc.destinationName = data.destinationName.trim();
  if (data.title !== undefined) doc.title = data.title.trim();
  if (data.startDate !== undefined) doc.startDate = data.startDate;
  if (data.endDate !== undefined) doc.endDate = data.endDate;
  if (data.travellers !== undefined) doc.travellers = Number(data.travellers);
  if (data.travellerNames !== undefined) doc.travellerNames = data.travellerNames;
  if (data.budget !== undefined) doc.budget = Number(data.budget);
  if (data.notes !== undefined) doc.notes = data.notes.trim();
  if (data.status !== undefined) doc.status = data.status;

  await doc.save();
  return findById(id);
}

async function remove(id) {
  const ItineraryItem = mongoose.model('ItineraryItem');
  const doc = await Trip.findByIdAndDelete(id);
  if (!doc) return false;
  await ItineraryItem.deleteMany({ tripId: id });
  return true;
}

module.exports = {
  Trip,
  listByUser,
  findById,
  create,
  update,
  remove,
};
