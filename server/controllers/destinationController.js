const destinationModel = require('../models/destinationModel');
const packageModel = require('../models/packageModel');
const savedModel = require('../models/savedModel');
const AppError = require('../utils/AppError');
const { assertObjectId, normalizeStringArray } = require('../utils/validators');

const DEFAULT_DEST_IMAGE =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80';

async function listDestinations(req, res, next) {
  try {
    const { search, category, season, featured, sort } = req.query;
    const destinations = await destinationModel.list({ search, category, season, featured, sort });

    let savedIds = new Set();
    if (req.user) {
      const saved = await savedModel.listByUser(req.user.id);
      savedIds = new Set(saved.map((d) => String(d.id)));
    }

    const enriched = destinations.map((d) => ({
      ...d,
      isSaved: savedIds.has(String(d.id)),
    }));

    res.json({ success: true, destinations: enriched });
  } catch (err) {
    next(err);
  }
}

async function getDestination(req, res, next) {
  try {
    assertObjectId(req.params.id, 'destination ID');
    const destination = await destinationModel.findById(req.params.id);
    if (!destination) {
      throw new AppError('Destination not found.', 404);
    }

    const [packages, isSaved] = await Promise.all([
      packageModel.list({ destinationId: destination.id }),
      req.user ? savedModel.isSaved(req.user.id, destination.id) : false,
    ]);

    res.json({
      success: true,
      destination: { ...destination, isSaved },
      packages,
    });
  } catch (err) {
    next(err);
  }
}

async function createDestination(req, res, next) {
  try {
    const { name, country, region, description, images, category, bestSeason, highlights, averageBudget, isFeatured } =
      req.body;

    if (!name || !country || !description || !category || !bestSeason) {
      throw new AppError('Name, country, description, category, and best season are required.', 400);
    }

    const parsedImages = normalizeStringArray(images);
    const destination = await destinationModel.create({
      name,
      country,
      region,
      description,
      images: parsedImages.length ? parsedImages : [DEFAULT_DEST_IMAGE],
      category,
      bestSeason,
      highlights: normalizeStringArray(highlights),
      averageBudget: Number(averageBudget || 0),
      isFeatured: Boolean(isFeatured),
      createdBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Destination created successfully.',
      destination,
    });
  } catch (err) {
    next(err);
  }
}

async function updateDestination(req, res, next) {
  try {
    assertObjectId(req.params.id, 'destination ID');
    const existing = await destinationModel.findById(req.params.id);
    if (!existing) {
      throw new AppError('Destination not found.', 404);
    }

    const { name, country, region, description, images, category, bestSeason, highlights, averageBudget, isFeatured } =
      req.body;

    const updated = await destinationModel.update(req.params.id, {
      name,
      country,
      region,
      description,
      images: images !== undefined ? normalizeStringArray(images) : undefined,
      category,
      bestSeason,
      highlights: highlights !== undefined ? normalizeStringArray(highlights) : undefined,
      averageBudget,
      isFeatured,
    });

    res.json({
      success: true,
      message: 'Destination updated successfully.',
      destination: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteDestination(req, res, next) {
  try {
    assertObjectId(req.params.id, 'destination ID');
    const removed = await destinationModel.remove(req.params.id);
    if (!removed) {
      throw new AppError('Destination not found.', 404);
    }
    res.json({ success: true, message: 'Destination deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

async function listSavedDestinations(req, res, next) {
  try {
    const saved = await savedModel.listByUser(req.user.id);
    res.json({ success: true, destinations: saved });
  } catch (err) {
    next(err);
  }
}

async function toggleSavedDestination(req, res, next) {
  try {
    assertObjectId(req.params.id, 'destination ID');
    const destination = await destinationModel.findById(req.params.id);
    if (!destination) {
      throw new AppError('Destination not found.', 404);
    }
    const result = await savedModel.toggle(req.user.id, destination.id);
    res.json({
      success: true,
      saved: result.saved,
      message: result.saved ? 'Destination saved to your wishlist.' : 'Destination removed from saved items.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listDestinations,
  getDestination,
  createDestination,
  updateDestination,
  deleteDestination,
  listSavedDestinations,
  toggleSavedDestination,
};
