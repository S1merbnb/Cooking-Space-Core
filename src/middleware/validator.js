const { body, param, validationResult } = require('express-validator');
const { validationError } = require('../utils/responses');

/**
 * Middleware to handle validation results
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return validationError(res, errors.array());
  }
  next();
};

/**
 * Registration validation rules
 */
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required'),
  body('role')
    .isIn(['CHEF', 'KITCHEN_OWNER', 'ADMIN'])
    .withMessage('Role must be CHEF, KITCHEN_OWNER, or ADMIN'),
  validate,
];

/**
 * Login validation rules
 */
const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  validate,
];

/**
 * Kitchen creation validation rules
 */
const createKitchenValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Kitchen name is required'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required'),
  body('description')
    .optional()
    .trim(),
  body('hourlyRate')
    .isFloat({ min: 0 })
    .withMessage('Hourly rate must be a positive number'),
  body('availableFrom')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    .withMessage('Available from must be in HH:MM or HH:MM:SS format'),
  body('availableTo')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    .withMessage('Available to must be in HH:MM or HH:MM:SS format'),
  validate,
];

/**
 * Kitchen update validation rules
 */
const updateKitchenValidation = [
  param('id').isInt().withMessage('Kitchen ID must be an integer'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Kitchen name cannot be empty'),
  body('location')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Location cannot be empty'),
  body('description')
    .optional()
    .trim(),
  body('hourlyRate')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Hourly rate must be a positive number'),
  body('availableFrom')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    .withMessage('Available from must be in HH:MM or HH:MM:SS format'),
  body('availableTo')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/)
    .withMessage('Available to must be in HH:MM or HH:MM:SS format'),
  validate,
];

/**
 * Booking creation validation rules
 */
const createBookingValidation = [
  body('kitchenId')
    .isInt()
    .withMessage('Kitchen ID must be an integer'),
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid ISO 8601 date'),
  body('endTime')
    .isISO8601()
    .withMessage('End time must be a valid ISO 8601 date')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.startTime)) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  validate,
];

/**
 * Booking status update validation rules
 */
const updateBookingStatusValidation = [
  param('id').isInt().withMessage('Booking ID must be an integer'),
  body('status')
    .isIn(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'])
    .withMessage('Status must be PENDING, APPROVED, REJECTED, or CANCELLED'),
  validate,
];

/**
 * ID parameter validation
 */
const idValidation = [
  param('id').isInt().withMessage('ID must be an integer'),
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  createKitchenValidation,
  updateKitchenValidation,
  createBookingValidation,
  updateBookingStatusValidation,
  idValidation,
};
