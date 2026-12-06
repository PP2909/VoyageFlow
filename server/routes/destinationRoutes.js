const express = require('express');
const destinationController = require('../controllers/destinationController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/saved', authenticate, destinationController.listSavedDestinations);
router.post('/:id/save', authenticate, destinationController.toggleSavedDestination);

router.get('/', optionalAuth, destinationController.listDestinations);
router.get('/:id', optionalAuth, destinationController.getDestination);

router.post('/', authenticate, authorizeRoles('admin', 'provider'), destinationController.createDestination);
router.put('/:id', authenticate, authorizeRoles('admin', 'provider'), destinationController.updateDestination);
router.delete('/:id', authenticate, authorizeRoles('admin'), destinationController.deleteDestination);

module.exports = router;
