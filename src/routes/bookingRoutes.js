const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate, isChef, authorize } = require('../middleware/auth');
const {
  createBookingValidation,
  updateBookingStatusValidation,
} = require('../middleware/validator');

// Protected routes
router.post('/', authenticate, isChef, createBookingValidation, bookingController.createBooking);
router.get('/my', authenticate, authorize('CHEF', 'KITCHEN_OWNER'), bookingController.getMyBookings);
router.patch('/:id/status', authenticate, authorize('CHEF', 'KITCHEN_OWNER'), updateBookingStatusValidation, bookingController.updateBookingStatus);

module.exports = router;
