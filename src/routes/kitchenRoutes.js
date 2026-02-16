const express = require('express');
const router = express.Router();
const kitchenController = require('../controllers/kitchenController');
const { authenticate, isKitchenOwner } = require('../middleware/auth');
const {
  createKitchenValidation,
  updateKitchenValidation,
  idValidation,
} = require('../middleware/validator');

// Public routes
router.get('/', (req, res, next) => {
  console.log('>>> Kitchen route "/" hit');
  next();
}, kitchenController.getAllKitchens);
router.get('/:id', idValidation, kitchenController.getKitchenById);

// Protected routes (Kitchen Owner only)
router.post('/', authenticate, isKitchenOwner, createKitchenValidation, kitchenController.createKitchen);
router.put('/:id', authenticate, isKitchenOwner, updateKitchenValidation, kitchenController.updateKitchen);
router.delete('/:id', authenticate, isKitchenOwner, idValidation, kitchenController.deleteKitchen);

module.exports = router;
