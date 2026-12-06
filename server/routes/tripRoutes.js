const express = require('express');
const tripController = require('../controllers/tripController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', tripController.listMyTrips);
router.post('/', tripController.createTrip);
router.get('/:id', tripController.getTrip);
router.put('/:id', tripController.updateTrip);
router.delete('/:id', tripController.deleteTrip);

router.post('/:id/items', tripController.addItineraryItem);
router.put('/:id/items/reorder', tripController.reorderItineraryItems);
router.put('/:id/items/:itemId', tripController.updateItineraryItem);
router.delete('/:id/items/:itemId', tripController.deleteItineraryItem);

module.exports = router;
