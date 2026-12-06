const mongoose = require('mongoose');

const savedDestinationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    destinationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
  },
  { timestamps: true }
);

savedDestinationSchema.index({ userId: 1, destinationId: 1 }, { unique: true });

const SavedDestination = mongoose.model('SavedDestination', savedDestinationSchema);

async function listByUser(userId) {
  const Package = mongoose.model('Package');
  const savedDocs = await SavedDestination.find({ userId })
    .populate('destinationId')
    .sort({ createdAt: -1 });

  const dests = savedDocs.filter((s) => s.destinationId);
  const destIds = dests.map((s) => s.destinationId._id);
  const pkgCounts = await Package.aggregate([
    { $match: { destinationId: { $in: destIds }, status: 'active' } },
    { $group: { _id: '$destinationId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(pkgCounts.map((c) => [String(c._id), c.count]));

  return dests.map((s) => {
    const d = s.destinationId;
    return {
      savedId: String(s._id),
      savedAt: s.createdAt,
      id: String(d._id),
      name: d.name,
      country: d.country,
      region: d.region || '',
      description: d.description,
      images: d.images || [],
      category: d.category,
      bestSeason: d.bestSeason,
      highlights: d.highlights || [],
      averageBudget: Number(d.averageBudget || 0),
      isFeatured: Boolean(d.isFeatured),
      packageCount: countMap.get(String(d._id)) || 0,
    };
  });
}

async function isSaved(userId, destinationId) {
  const existing = await SavedDestination.findOne({ userId, destinationId });
  return Boolean(existing);
}

async function toggle(userId, destinationId) {
  const existing = await SavedDestination.findOne({ userId, destinationId });
  if (existing) {
    await SavedDestination.deleteOne({ _id: existing._id });
    return { saved: false };
  }
  await SavedDestination.create({ userId, destinationId });
  return { saved: true };
}

module.exports = {
  SavedDestination,
  listByUser,
  isSaved,
  toggle,
};
