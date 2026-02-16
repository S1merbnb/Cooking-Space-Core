const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { idValidation } = require('../middleware/validator');
const { body } = require('express-validator');
const { validate } = require('../middleware/validator');

// All admin routes require authentication and admin role
router.use(authenticate, isAdmin);

// Kitchen management
router.get('/kitchens', adminController.getAllKitchens);
router.patch(
  '/kitchens/:id/verify',
  idValidation,
  body('isVerified').isBoolean().withMessage('isVerified must be a boolean'),
  validate,
  adminController.verifyKitchen
);

// Booking management
router.get('/bookings', adminController.getAllBookings);

// User management
router.get('/users', adminController.getAllUsers);
router.patch(
  '/users/:id/suspend',
  idValidation,
  body('isSuspended').isBoolean().withMessage('isSuspended must be a boolean'),
  validate,
  adminController.suspendUser
);

// Statistics
router.get('/statistics', adminController.getStatistics);

module.exports = router;
