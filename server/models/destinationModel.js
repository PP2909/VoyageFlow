const mongoose = require('mongoose');

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    region: { type: String, default: '', trim: true },
    description: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    category: { type: String, required: true, trim: true },
    bestSeason: { type: String, required: true, trim: true },
    highlights: { type: [String], default: [] },
    averageBudget: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const Destination = mongoose.model('Destination', destinationSchema);

function formatDestination(doc, packageCount) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    name: obj.name,
    country: obj.country,
    region: obj.region || '',
    description: obj.description,
    images: obj.images || [],
    category: obj.category,
    bestSeason: obj.bestSeason,
    highlights: obj.highlights || [],
    averageBudget: Number(obj.averageBudget || 0),
    isFeatured: Boolean(obj.isFeatured),
    packageCount: packageCount !== undefined ? packageCount : obj.packageCount,
    createdBy: obj.createdBy ? String(obj.createdBy) : null,
    createdAt: obj.createdAt,
  };
}

async function list({ search, category, season, featured, sort = 'featured' } = {}) {
  const Package = mongoose.model('Package');
  const query = {};

  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { country: regex }, { description: regex }, { region: regex }];
  }
  if (category && category !== 'All') {
    query.category = category;
  }
  if (season && season !== 'All') {
    query.bestSeason = new RegExp(season.trim(), 'i');
  }
  if (featured === true || featured === 'true') {
    query.isFeatured = true;
  }

  let sortSpec = { isFeatured: -1, createdAt: 1 };
  if (sort === 'name') sortSpec = { name: 1 };
  else if (sort === 'budget_asc') sortSpec = { averageBudget: 1 };
  else if (sort === 'newest') sortSpec = { createdAt: -1 };

  const [docs, pkgCounts] = await Promise.all([
    Destination.find(query).sort(sortSpec),
    Package.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$destinationId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(pkgCounts.map((c) => [String(c._id), c.count]));
  return docs.map((d) => formatDestination(d, countMap.get(String(d._id)) || 0));
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const Package = mongoose.model('Package');
  const [doc, count] = await Promise.all([
    Destination.findById(id),
    Package.countDocuments({ destinationId: id, status: 'active' }),
  ]);
  return formatDestination(doc, count);
}

async function create(data) {
  const doc = await Destination.create({
    name: data.name.trim(),
    country: data.country.trim(),
    region: (data.region || '').trim(),
    description: data.description.trim(),
    images: data.images || [],
    category: data.category.trim(),
    bestSeason: data.bestSeason.trim(),
    highlights: data.highlights || [],
    averageBudget: Number(data.averageBudget || 0),
    isFeatured: Boolean(data.isFeatured),
    createdBy: data.createdBy || null,
  });
  return formatDestination(doc, 0);
}

async function update(id, data) {
  const doc = await Destination.findById(id);
  if (!doc) return null;

  if (data.name !== undefined) doc.name = data.name.trim();
  if (data.country !== undefined) doc.country = data.country.trim();
  if (data.region !== undefined) doc.region = data.region.trim();
  if (data.description !== undefined) doc.description = data.description.trim();
  if (data.images !== undefined) doc.images = data.images;
  if (data.category !== undefined) doc.category = data.category.trim();
  if (data.bestSeason !== undefined) doc.bestSeason = data.bestSeason.trim();
  if (data.highlights !== undefined) doc.highlights = data.highlights;
  if (data.averageBudget !== undefined) doc.averageBudget = Number(data.averageBudget);
  if (data.isFeatured !== undefined) doc.isFeatured = Boolean(data.isFeatured);

  await doc.save();
  return findById(id);
}

async function remove(id) {
  const Package = mongoose.model('Package');
  const SavedDestination = mongoose.model('SavedDestination');
  const doc = await Destination.findByIdAndDelete(id);
  if (!doc) return false;
  await Promise.all([
    Package.deleteMany({ destinationId: id }),
    SavedDestination.deleteMany({ destinationId: id }),
  ]);
  return true;
}

module.exports = {
  Destination,
  list,
  findById,
  create,
  update,
  remove,
};
