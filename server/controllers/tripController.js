const tripModel = require('../models/tripModel');
const itineraryModel = require('../models/itineraryModel');
const destinationModel = require('../models/destinationModel');
const bookingModel = require('../models/bookingModel');
const AppError = require('../utils/AppError');
const { assertDateRange, assertObjectId, normalizeStringArray, toPositiveInt } = require('../utils/validators');

function assertTripAccess(trip, user) {
  if (!trip) {
    throw new AppError('Trip not found.', 404);
  }
  if (user.role !== 'admin' && String(trip.userId) !== String(user.id)) {
    throw new AppError('You do not have permission to access this trip.', 403);
  }
}

async function listMyTrips(req, res, next) {
  try {
    const trips = await tripModel.listByUser(req.user.id);
    res.json({ success: true, trips });
  } catch (err) {
    next(err);
  }
}

async function getTrip(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    const trip = await tripModel.findById(req.params.id);
    assertTripAccess(trip, req.user);

    const [items, allBookings] = await Promise.all([
      itineraryModel.listByTrip(trip.id),
      bookingModel.list({ userId: trip.userId }),
    ]);
    const bookings = allBookings.filter((b) => String(b.tripId) === String(trip.id));

    res.json({
      success: true,
      trip,
      itineraryItems: items,
      bookings,
    });
  } catch (err) {
    next(err);
  }
}

async function createTrip(req, res, next) {
  try {
    const { destinationId, destinationName, title, startDate, endDate, travellers, travellerNames, budget, notes } =
      req.body;

    if (!title || String(title).trim().length < 2) {
      throw new AppError('Trip title is required.', 400);
    }
    assertDateRange(startDate, endDate);
    const numTravellers = toPositiveInt(travellers || 1, 'Travellers');

    let resolvedDestName = destinationName || '';
    if (destinationId) {
      assertObjectId(destinationId, 'destination ID');
      const dest = await destinationModel.findById(destinationId);
      if (!dest) {
        throw new AppError('Selected destination does not exist.', 404);
      }
      resolvedDestName = dest.name;
    }

    if (!resolvedDestName.trim()) {
      throw new AppError('Please select or enter a destination.', 400);
    }

    const trip = await tripModel.create({
      userId: req.user.id,
      destinationId: destinationId || null,
      destinationName: resolvedDestName,
      title,
      startDate,
      endDate,
      travellers: numTravellers,
      travellerNames: normalizeStringArray(travellerNames),
      budget: Number(budget || 0),
      notes,
    });

    res.status(201).json({
      success: true,
      message: 'Trip created successfully.',
      trip,
    });
  } catch (err) {
    next(err);
  }
}

async function updateTrip(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    const existing = await tripModel.findById(req.params.id);
    assertTripAccess(existing, req.user);

    const { destinationId, destinationName, title, startDate, endDate, travellers, travellerNames, budget, notes, status } =
      req.body;

    const nextStart = startDate !== undefined ? startDate : existing.startDate;
    const nextEnd = endDate !== undefined ? endDate : existing.endDate;
    assertDateRange(nextStart, nextEnd);

    if (travellers !== undefined) {
      toPositiveInt(travellers, 'Travellers');
    }

    let resolvedDestName = destinationName;
    if (destinationId !== undefined && destinationId) {
      assertObjectId(destinationId, 'destination ID');
      const dest = await destinationModel.findById(destinationId);
      if (!dest) throw new AppError('Selected destination does not exist.', 404);
      if (resolvedDestName === undefined) resolvedDestName = dest.name;
    }

    const updated = await tripModel.update(existing.id, {
      destinationId,
      destinationName: resolvedDestName,
      title,
      startDate: nextStart,
      endDate: nextEnd,
      travellers,
      travellerNames: travellerNames !== undefined ? normalizeStringArray(travellerNames) : undefined,
      budget,
      notes,
      status,
    });

    res.json({
      success: true,
      message: 'Trip updated successfully.',
      trip: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteTrip(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    const existing = await tripModel.findById(req.params.id);
    assertTripAccess(existing, req.user);

    await tripModel.remove(existing.id);
    res.json({ success: true, message: 'Trip deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

async function addItineraryItem(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    const trip = await tripModel.findById(req.params.id);
    assertTripAccess(trip, req.user);

    const { dayNumber, title, location, time, category, notes } = req.body;
    if (!title || !String(title).trim()) {
      throw new AppError('Activity title is required.', 400);
    }
    const day = toPositiveInt(dayNumber || 1, 'Day number');

    const item = await itineraryModel.create({
      tripId: trip.id,
      dayNumber: day,
      title,
      location,
      time,
      category,
      notes,
    });

    res.status(201).json({
      success: true,
      message: 'Itinerary item added.',
      item,
    });
  } catch (err) {
    next(err);
  }
}

async function updateItineraryItem(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    assertObjectId(req.params.itemId, 'itinerary item ID');
    const trip = await tripModel.findById(req.params.id);
    assertTripAccess(trip, req.user);

    const existingItem = await itineraryModel.findById(req.params.itemId);
    if (!existingItem || String(existingItem.tripId) !== String(trip.id)) {
      throw new AppError('Itinerary item not found for this trip.', 404);
    }

    const { dayNumber, title, location, time, category, notes, sortOrder } = req.body;
    if (dayNumber !== undefined) {
      toPositiveInt(dayNumber, 'Day number');
    }

    const updated = await itineraryModel.update(existingItem.id, {
      dayNumber,
      title,
      location,
      time,
      category,
      notes,
      sortOrder,
    });

    res.json({
      success: true,
      message: 'Itinerary item updated.',
      item: updated,
    });
  } catch (err) {
    next(err);
  }
}

async function reorderItineraryItems(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    const trip = await tripModel.findById(req.params.id);
    assertTripAccess(trip, req.user);

    const { items } = req.body;
    if (!Array.isArray(items)) {
      throw new AppError('Items array is required for reordering.', 400);
    }

    const updatedItems = await itineraryModel.reorder(trip.id, items);
    res.json({
      success: true,
      message: 'Itinerary order saved.',
      itineraryItems: updatedItems,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteItineraryItem(req, res, next) {
  try {
    assertObjectId(req.params.id, 'trip ID');
    assertObjectId(req.params.itemId, 'itinerary item ID');
    const trip = await tripModel.findById(req.params.id);
    assertTripAccess(trip, req.user);

    const existingItem = await itineraryModel.findById(req.params.itemId);
    if (!existingItem || String(existingItem.tripId) !== String(trip.id)) {
      throw new AppError('Itinerary item not found for this trip.', 404);
    }

    await itineraryModel.remove(existingItem.id);
    res.json({ success: true, message: 'Itinerary item removed.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyTrips,
  getTrip,
  createTrip,
  updateTrip,
  deleteTrip,
  addItineraryItem,
  updateItineraryItem,
  reorderItineraryItems,
  deleteItineraryItem,
};
