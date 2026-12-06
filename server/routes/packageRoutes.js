const express = require('express');
const packageController = require('../controllers/packageController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, packageController.listPackages);
router.get('/:id/availability', packageController.checkAvailability);
router.get('/:id', optionalAuth, packageController.getPackage);

router.post('/', authenticate, authorizeRoles('provider', 'admin'), packageController.createPackage);
router.put('/:id', authenticate, authorizeRoles('provider', 'admin'), packageController.updatePackage);
router.delete('/:id', authenticate, authorizeRoles('provider', 'admin'), packageController.deletePackage);

module.exports = router;
