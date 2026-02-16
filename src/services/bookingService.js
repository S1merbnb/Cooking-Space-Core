const { query, transaction } = require('../config/database');

/**
 * Check for overlapping bookings
 */
const checkOverlappingBookings = async (kitchenId, startTime, endTime, excludeBookingId = null) => {
  let queryText = `
    SELECT id FROM bookings
    WHERE kitchen_id = $1
    AND status IN ('PENDING', 'APPROVED')
    AND (
      (start_time <= $2 AND end_time > $2) OR
      (start_time < $3 AND end_time >= $3) OR
      (start_time >= $2 AND end_time <= $3)
    )
  `;
  const params = [kitchenId, startTime, endTime];

  if (excludeBookingId) {
    queryText += ' AND id != $4';
    params.push(excludeBookingId);
  }

  const result = await query(queryText, params);
  return result.rows.length > 0;
};

/**
 * Calculate booking price
 */
const calculatePrice = (hourlyRate, startTime, endTime) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const hours = (end - start) / (1000 * 60 * 60);
  return (hours * hourlyRate).toFixed(2);
};

/**
 * Create a new booking
 */
const createBooking = async (chefId, bookingData) => {
  const { kitchenId, startTime, endTime } = bookingData;

  // Get kitchen details
  const kitchenResult = await query(
    'SELECT id, owner_id, hourly_rate, is_verified FROM kitchens WHERE id = $1',
    [kitchenId]
  );

  if (kitchenResult.rows.length === 0) {
    throw new Error('Kitchen not found');
  }

  const kitchen = kitchenResult.rows[0];

  // Check if kitchen is verified
  if (!kitchen.is_verified) {
    throw new Error('This kitchen is not yet verified and cannot be booked');
  }

  // Check if chef is trying to book their own kitchen
  if (kitchen.owner_id === chefId) {
    throw new Error('You cannot book your own kitchen');
  }

  // Validate time
  const start = new Date(startTime);
  const end = new Date(endTime);
  
  if (start < new Date()) {
    throw new Error('Cannot book in the past');
  }

  if (end <= start) {
    throw new Error('End time must be after start time');
  }

  // Check for overlapping bookings
  const hasOverlap = await checkOverlappingBookings(kitchenId, startTime, endTime);
  if (hasOverlap) {
    throw new Error('This time slot is already booked or has a pending booking');
  }

  // Calculate total price
  const totalPrice = calculatePrice(kitchen.hourly_rate, startTime, endTime);

  // Create booking
  const result = await query(
    `INSERT INTO bookings (kitchen_id, chef_id, start_time, end_time, total_price, status)
     VALUES ($1, $2, $3, $4, $5, 'PENDING')
     RETURNING *`,
    [kitchenId, chefId, startTime, endTime, totalPrice]
  );

  return result.rows[0];
};

/**
 * Get bookings for a user (chef or kitchen owner)
 */
const getUserBookings = async (userId, role) => {
  let queryText = `
    SELECT 
      b.*,
      k.name as kitchen_name,
      k.location as kitchen_location,
      chef.name as chef_name,
      chef.email as chef_email,
      owner.name as owner_name,
      owner.email as owner_email
    FROM bookings b
    JOIN kitchens k ON b.kitchen_id = k.id
    JOIN users chef ON b.chef_id = chef.id
    JOIN users owner ON k.owner_id = owner.id
    WHERE 
  `;

  if (role === 'CHEF') {
    queryText += 'b.chef_id = $1';
  } else if (role === 'KITCHEN_OWNER') {
    queryText += 'k.owner_id = $1';
  } else {
    throw new Error('Invalid role');
  }

  queryText += ' ORDER BY b.created_at DESC';

  const result = await query(queryText, [userId]);
  return result.rows;
};

/**
 * Get booking by ID
 */
const getBookingById = async (id) => {
  const result = await query(
    `SELECT 
      b.*,
      k.name as kitchen_name,
      k.location as kitchen_location,
      k.owner_id,
      u.name as chef_name,
      u.email as chef_email
    FROM bookings b
    JOIN kitchens k ON b.kitchen_id = k.id
    JOIN users u ON b.chef_id = u.id
    WHERE b.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw new Error('Booking not found');
  }

  return result.rows[0];
};

/**
 * Update booking status
 */
const updateBookingStatus = async (id, userId, role, newStatus) => {
  const booking = await getBookingById(id);

  // Authorization checks
  if (role === 'KITCHEN_OWNER') {
    // Kitchen owner can approve or reject
    if (booking.owner_id !== userId) {
      throw new Error('You are not authorized to update this booking');
    }
    if (!['APPROVED', 'REJECTED'].includes(newStatus)) {
      throw new Error('Kitchen owners can only approve or reject bookings');
    }
  } else if (role === 'CHEF') {
    // Chef can only cancel their own pending bookings
    if (booking.chef_id !== userId) {
      throw new Error('You are not authorized to update this booking');
    }
    if (newStatus !== 'CANCELLED') {
      throw new Error('Chefs can only cancel bookings');
    }
    if (booking.status !== 'PENDING') {
      throw new Error('Can only cancel pending bookings');
    }
  }

  // If approving, check for overlapping bookings again
  if (newStatus === 'APPROVED') {
    const hasOverlap = await checkOverlappingBookings(
      booking.kitchen_id,
      booking.start_time,
      booking.end_time,
      id
    );
    if (hasOverlap) {
      throw new Error('This time slot now has a conflicting booking');
    }
  }

  const result = await query(
    'UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *',
    [newStatus, id]
  );

  return result.rows[0];
};

/**
 * Get all bookings (Admin only)
 */
const getAllBookings = async () => {
  const result = await query(
    `SELECT 
      b.*,
      k.name as kitchen_name,
      k.location as kitchen_location,
      chef.name as chef_name,
      chef.email as chef_email,
      owner.name as owner_name,
      owner.email as owner_email
    FROM bookings b
    JOIN kitchens k ON b.kitchen_id = k.id
    JOIN users chef ON b.chef_id = chef.id
    JOIN users owner ON k.owner_id = owner.id
    ORDER BY b.created_at DESC`
  );

  return result.rows;
};

module.exports = {
  createBooking,
  getUserBookings,
  getBookingById,
  updateBookingStatus,
  getAllBookings,
};
