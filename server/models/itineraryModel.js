const mongoose = require('mongoose');

const itineraryItemSchema = new mongoose.Schema(
  {
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true },
    dayNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    location: { type: String, default: '', trim: true },
    time: { type: String, default: '', trim: true },
    category: { type: String, default: 'Activity', trim: true },
    notes: { type: String, default: '', trim: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

itineraryItemSchema.index({ tripId: 1, dayNumber: 1, sortOrder: 1 });

const ItineraryItem = mongoose.model('ItineraryItem', itineraryItemSchema);

function formatItem(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    tripId: String(obj.tripId),
    dayNumber: Number(obj.dayNumber),
    title: obj.title,
    location: obj.location || '',
    time: obj.time || '',
    category: obj.category || 'Activity',
    notes: obj.notes || '',
    sortOrder: Number(obj.sortOrder),
    createdAt: obj.createdAt,
  };
}

async function listByTrip(tripId) {
  const docs = await ItineraryItem.find({ tripId }).sort({ dayNumber: 1, sortOrder: 1, createdAt: 1 });
  return docs.map(formatItem);
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await ItineraryItem.findById(id);
  return formatItem(doc);
}

async function create(data) {
  let nextOrder = data.sortOrder;
  if (nextOrder === undefined) {
    const last = await ItineraryItem.findOne({
      tripId: data.tripId,
      dayNumber: Number(data.dayNumber),
    }).sort({ sortOrder: -1 });
    nextOrder = last ? Number(last.sortOrder) + 1 : 0;
  }

  const doc = await ItineraryItem.create({
    tripId: data.tripId,
    dayNumber: Number(data.dayNumber),
    title: data.title.trim(),
    location: (data.location || '').trim(),
    time: (data.time || '').trim(),
    category: (data.category || 'Activity').trim(),
    notes: (data.notes || '').trim(),
    sortOrder: Number(nextOrder),
  });
  return formatItem(doc);
}

async function update(id, data) {
  const doc = await ItineraryItem.findById(id);
  if (!doc) return null;

  if (data.dayNumber !== undefined) doc.dayNumber = Number(data.dayNumber);
  if (data.title !== undefined) doc.title = data.title.trim();
  if (data.location !== undefined) doc.location = data.location.trim();
  if (data.time !== undefined) doc.time = data.time.trim();
  if (data.category !== undefined) doc.category = data.category.trim();
  if (data.notes !== undefined) doc.notes = data.notes.trim();
  if (data.sortOrder !== undefined) doc.sortOrder = Number(data.sortOrder);

  await doc.save();
  return formatItem(doc);
}

async function reorder(tripId, itemsOrder) {
  const ops = itemsOrder
    .filter((entry) => mongoose.Types.ObjectId.isValid(entry.id))
    .map((entry, idx) => ({
      updateOne: {
        filter: { _id: entry.id, tripId },
        update: {
          $set: {
            dayNumber: Number(entry.dayNumber),
            sortOrder: entry.sortOrder !== undefined ? Number(entry.sortOrder) : idx,
          },
        },
      },
    }));

  if (ops.length > 0) {
    await ItineraryItem.bulkWrite(ops);
  }
  return listByTrip(tripId);
}

async function remove(id) {
  const doc = await ItineraryItem.findByIdAndDelete(id);
  return Boolean(doc);
}

module.exports = {
  ItineraryItem,
  listByTrip,
  findById,
  create,
  update,
  reorder,
  remove,
};
