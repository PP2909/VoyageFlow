const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', bookingController.listBookings);
router.post('/', bookingController.createBooking);
router.get('/:id', bookingController.getBooking);
router.post('/:id/pay', bookingController.simulatePayment);
router.patch('/:id/status', bookingController.updateBookingStatus);

module.exports = router;
