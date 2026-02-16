const kitchenService = require('../services/kitchenService');
const { success, error, notFound } = require('../utils/responses');

/**
 * Create a new kitchen
 */
const createKitchen = async (req, res) => {
  try {
    const kitchen = await kitchenService.createKitchen(req.user.id, req.body);
    
    // Emit socket event to notify admin about new kitchen
    if (req.app.get('io')) {
      const io = req.app.get('io');
      io.emit('kitchen:created', {
        message: 'New kitchen listing created',
        kitchen: {
          ...kitchen,
          owner_name: req.user.name,
          owner_email: req.user.email
        },
      });
    }
    
    return success(res, kitchen, 'Kitchen created successfully', 201);
  } catch (err) {
    console.error('Create kitchen error:', err);
    return error(res, err.message, 400);
  }
};

/**
 * Get all kitchens
 */
const getAllKitchens = async (req, res) => {
  console.log('>>> getAllKitchens controller called');
  console.log('>>> req.user:', req.user);
  
  try {
    const filters = {};
    
    // Public view: only show verified kitchens
    if (!req.user || req.user.role === 'CHEF') {
      filters.isVerified = true;
      console.log('>>> Setting filter: isVerified = true');
    }
    
    // Kitchen owners see only their kitchens
    if (req.user && req.user.role === 'KITCHEN_OWNER') {
      filters.ownerId = req.user.id;
      console.log('>>> Setting filter: ownerId =', req.user.id);
    }

    console.log('>>> Calling kitchenService.getAllKitchens with filters:', filters);
    const kitchens = await kitchenService.getAllKitchens(filters);
    console.log('>>> Kitchens retrieved:', kitchens.length);
    
    return success(res, kitchens, 'Kitchens retrieved successfully');
  } catch (err) {
    console.error('Get kitchens error:', err);
    return error(res, err.message);
  }
};

/**
 * Get kitchen by ID
 */
const getKitchenById = async (req, res) => {
  try {
    const kitchen = await kitchenService.getKitchenById(req.params.id);
    return success(res, kitchen, 'Kitchen retrieved successfully');
  } catch (err) {
    console.error('Get kitchen error:', err);
    return notFound(res, err.message);
  }
};

/**
 * Update kitchen
 */
const updateKitchen = async (req, res) => {
  try {
    const kitchen = await kitchenService.updateKitchen(
      req.params.id,
      req.user.id,
      req.body
    );
    return success(res, kitchen, 'Kitchen updated successfully');
  } catch (err) {
    console.error('Update kitchen error:', err);
    return error(res, err.message, 400);
  }
};

/**
 * Delete kitchen
 */
const deleteKitchen = async (req, res) => {
  try {
    const result = await kitchenService.deleteKitchen(req.params.id, req.user.id);
    return success(res, result, 'Kitchen deleted successfully');
  } catch (err) {
    console.error('Delete kitchen error:', err);
    return error(res, err.message, 400);
  }
};

module.exports = {
  createKitchen,
  getAllKitchens,
  getKitchenById,
  updateKitchen,
  deleteKitchen,
};
