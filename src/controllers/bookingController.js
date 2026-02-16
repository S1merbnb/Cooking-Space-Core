const bookingService = require('../services/bookingService');
const { success, error, notFound } = require('../utils/responses');

/**
 * Create a new booking
 */
const createBooking = async (req, res) => {
  try {
    const booking = await bookingService.createBooking(req.user.id, req.body);
    
    // Emit socket event for real-time notification
    if (req.app.get('io')) {
      const io = req.app.get('io');
      const fullBooking = await bookingService.getBookingById(booking.id);
      
      // Notify kitchen owner
      io.emit('booking:created', {
        message: 'New booking request received',
        booking: fullBooking,
        ownerId: fullBooking.owner_id
      });
    }
    
    return success(res, booking, 'Booking created successfully', 201);
  } catch (err) {
    console.error('Create booking error:', err);
    return error(res, err.message, 400);
  }
};

/**
 * Get user's bookings
 */
const getMyBookings = async (req, res) => {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id, req.user.role);
    return success(res, bookings, 'Bookings retrieved successfully');
  } catch (err) {
    console.error('Get bookings error:', err);
    return error(res, err.message);
  }
};

/**
 * Update booking status
 */
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await bookingService.updateBookingStatus(
      req.params.id,
      req.user.id,
      req.user.role,
      status
    );

    // Emit socket event for real-time notification
    if (req.app.get('io')) {
      const io = req.app.get('io');
      const fullBooking = await bookingService.getBookingById(booking.id);
      
      // Notify chef about status change
      io.emit('booking:statusChanged', {
        message: `Booking status updated to ${status}`,
        booking: fullBooking,
        chefId: fullBooking.chef_id,
        ownerId: fullBooking.owner_id,
        status: status
      });
    }

    return success(res, booking, 'Booking status updated successfully');
  } catch (err) {
    console.error('Update booking status error:', err);
    return error(res, err.message, 400);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  updateBookingStatus,
};
