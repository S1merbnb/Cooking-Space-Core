const kitchenService = require('../services/kitchenService');
const bookingService = require('../services/bookingService');
const adminService = require('../services/adminService');
const { success, error } = require('../utils/responses');

/**
 * Get all kitchens (including unverified)
 */
const getAllKitchens = async (req, res) => {
  try {
    const kitchens = await kitchenService.getAllKitchens();
    return success(res, kitchens, 'All kitchens retrieved successfully');
  } catch (err) {
    console.error('Admin get kitchens error:', err);
    return error(res, err.message);
  }
};

/**
 * Verify or reject kitchen
 */
const verifyKitchen = async (req, res) => {
  try {
    const { isVerified } = req.body;
    const kitchen = await kitchenService.verifyKitchen(req.params.id, isVerified);

    // Emit socket event for real-time notification
    if (req.app.get('io')) {
      const io = req.app.get('io');
      io.emit('kitchen:verified', {
        message: `Your kitchen "${kitchen.name}" has been ${isVerified ? 'verified' : 'rejected'}`,
        kitchen,
        ownerId: kitchen.owner_id,
        isVerified: isVerified
      });
    }

    return success(res, kitchen, `Kitchen ${isVerified ? 'verified' : 'rejected'} successfully`);
  } catch (err) {
    console.error('Verify kitchen error:', err);
    return error(res, err.message, 400);
  }
};

/**
 * Get all bookings
 */
const getAllBookings = async (req, res) => {
  try {
    const bookings = await bookingService.getAllBookings();
    return success(res, bookings, 'All bookings retrieved successfully');
  } catch (err) {
    console.error('Admin get bookings error:', err);
    return error(res, err.message);
  }
};

/**
 * Suspend or unsuspend user
 */
const suspendUser = async (req, res) => {
  try {
    const { isSuspended } = req.body;
    const user = await adminService.suspendUser(req.params.id, isSuspended);
    return success(res, user, `User ${isSuspended ? 'suspended' : 'unsuspended'} successfully`);
  } catch (err) {
    console.error('Suspend user error:', err);
    return error(res, err.message, 400);
  }
};

/**
 * Get all users
 */
const getAllUsers = async (req, res) => {
  try {
    const users = await adminService.getAllUsers();
    return success(res, users, 'All users retrieved successfully');
  } catch (err) {
    console.error('Get all users error:', err);
    return error(res, err.message);
  }
};

/**
 * Get platform statistics
 */
const getStatistics = async (req, res) => {
  try {
    const stats = await adminService.getStatistics();
    return success(res, stats, 'Statistics retrieved successfully');
  } catch (err) {
    console.error('Get statistics error:', err);
    return error(res, err.message);
  }
};

module.exports = {
  getAllKitchens,
  verifyKitchen,
  getAllBookings,
  suspendUser,
  getAllUsers,
  getStatistics,
};
