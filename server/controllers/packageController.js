const packageModel = require('../models/packageModel');
const destinationModel = require('../models/destinationModel');
const reviewModel = require('../models/reviewModel');
const AppError = require('../utils/AppError');
const { assertDateRange, assertObjectId, normalizeStringArray } = require('../utils/validators');

const DEFAULT_PKG_IMAGE =
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80';

async function listPackages(req, res, next) {
  try {
    const { search, destinationId, type, status, providerId, minPrice, maxPrice, sort, includeInactive } = req.query;

    const allowInactive =
      includeInactive === 'true' &&
      req.user &&
      (req.user.role === 'admin' || (req.user.role === 'provider' && String(providerId) === String(req.user.id)));

    const packages = await packageModel.list({
      search,
      destinationId,
      type,
      status,
      providerId,
      minPrice,
      maxPrice,
      sort,
      includeInactive: allowInactive,
    });

    res.json({ success: true, packages });
  } catch (err) {
    next(err);
  }
}

async function getPackage(req, res, next) {
  try {
    assertObjectId(req.params.id, 'package ID');
    const pkg = await packageModel.findById(req.params.id);
    if (!pkg) {
      throw new AppError('Package or service not found.', 404);
    }
    if (
      pkg.status !== 'active' &&
      (!req.user || (req.user.role !== 'admin' && String(req.user.id) !== String(pkg.providerId)))
    ) {
      throw new AppError('This package is currently unavailable.', 404);
    }

    const reviews = await reviewModel.list({ packageId: pkg.id });
    res.json({ success: true, package: pkg, reviews });
  } catch (err) {
    next(err);
  }
}

async function checkAvailability(req, res, next) {
  try {
    assertObjectId(req.params.id, 'package ID');
    const { startDate, endDate } = req.query;
    assertDateRange(startDate, endDate);

    const availability = await packageModel.getDateAvailability(req.params.id, startDate, endDate);
    if (!availability) {
      throw new AppError('Package not found.', 404);
    }

    res.json({ success: true, availability });
  } catch (err) {
    next(err);
  }
}

async function createPackage(req, res, next) {
  try {
    const { destinationId, title, type, description, inclusions, price, durationDays, capacity, images, status } =
      req.body;

    if (!destinationId || !title || !description || price === undefined) {
      throw new AppError('Destination, title, description, and price are required.', 400);
    }
    assertObjectId(destinationId, 'destination ID');

    const dest = await destinationModel.findById(destinationId);
    if (!dest) {
      throw new AppError('Selected destination does not exist.', 404);
    }

    const numPrice = Number(price);
    const numCapacity = Number(capacity || 10);
    const numDuration = Number(durationDays || 3);

    if (Number.isNaN(numPrice) || numPrice < 0) {
      throw new AppError('Price must be a valid non-negative number.', 400);
    }
    if (!Number.isInteger(numCapacity) || numCapacity < 1) {
      throw new AppError('Capacity must be at least 1.', 400);
    }
    if (!Number.isInteger(numDuration) || numDuration < 1) {
      throw new AppError('Duration must be at least 1 day.', 400);
    }

    const parsedImages = normalizeStringArray(images);
    const pkg = await packageModel.create({
      providerId: req.user.id,
      destinationId,
      title,
      type: type || 'Tour Package',
      description,
      inclusions: normalizeStringArray(inclusions),
      price: numPrice,
      durationDays: numDuration,
      capacity: numCapacity,
      images: parsedImages.length ? parsedImages : [DEFAULT_PKG_IMAGE],
      status: status || 'active',
    });

    res.status(201).json({
      success: true,
      message: 'Package created successfully.',
      package: pkg,
    });
  } catch (err) {
    next(err);
  }
}

async function updatePackage(req, res, next) {
  try {
    assertObjectId(req.params.id, 'package ID');
    const existing = await packageModel.findById(req.params.id);
    if (!existing) {
      throw new AppError('Package not found.', 404);
    }
    if (req.user.role !== 'admin' && String(existing.providerId) !== String(req.user.id)) {
      throw new AppError('You do not have permission to edit this package.', 403);
    }

    const { destinationId, title, type, description, inclusions, price, durationDays, capacity, images, status } =
      req.body;

    if (destinationId !== undefined) {
      assertObjectId(destinationId, 'destination ID');
      if (!(await destinationModel.findById(destinationId))) {
        throw new AppError('Selected destination does not exist.', 404);
      }
    }
    if (price !== undefined && (Number.isNaN(Number(price)) || Number(price) < 0)) {
      throw new AppError('Price must be a valid non-negative number.', 400);
    }
    if (capacity !== undefined && (!Number.isInteger(Number(capacity)) || Number(capacity) < 1)) {
      throw new AppError('Capacity must be at least 1.', 400);
    }

    const updated = await packageModel.update(req.params.id, {
      destinationId,
      title,
      type,
      description,
      inclusions: inclusions !== undefined ? normalizeStringArray(inclusions) : undefined,
      price,
      durationDays,
      capacity,
      images: images !== undefined ? normalizeStringArray(images) : undefined,
      status,
    });

    res.json({
      success: true,
      message: 'Package updated successfully.',
      package: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deletePackage(req, res, next) {
  try {
    assertObjectId(req.params.id, 'package ID');
    const existing = await packageModel.findById(req.params.id);
    if (!existing) {
      throw new AppError('Package not found.', 404);
    }
    if (req.user.role !== 'admin' && String(existing.providerId) !== String(req.user.id)) {
      throw new AppError('You do not have permission to delete this package.', 403);
    }

    await packageModel.remove(req.params.id);
    res.json({ success: true, message: 'Package deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listPackages,
  getPackage,
  checkAvailability,
  createPackage,
  updatePackage,
  deletePackage,
};
