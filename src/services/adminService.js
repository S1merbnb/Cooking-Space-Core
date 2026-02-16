const { query } = require('../config/database');

/**
 * Suspend or unsuspend user
 */
const suspendUser = async (userId, isSuspended) => {
  const result = await query(
    'UPDATE users SET is_suspended = $1 WHERE id = $2 RETURNING id, email, name, role, is_suspended',
    [isSuspended, userId]
  );

  if (result.rows.length === 0) {
    throw new Error('User not found');
  }

  return result.rows[0];
};

/**
 * Get all users
 */
const getAllUsers = async () => {
  const result = await query(
    'SELECT id, email, name, role, is_suspended, created_at FROM users ORDER BY created_at DESC'
  );

  return result.rows;
};

/**
 * Get platform statistics
 */
const getStatistics = async () => {
  const stats = {};

  // Total users by role
  const userStats = await query(`
    SELECT role, COUNT(*) as count
    FROM users
    GROUP BY role
  `);
  stats.usersByRole = userStats.rows;

  // Total kitchens
  const kitchenStats = await query(`
    SELECT 
      COUNT(*) as total,
      COUNT(*) FILTER (WHERE is_verified = true) as verified,
      COUNT(*) FILTER (WHERE is_verified = false) as unverified
    FROM kitchens
  `);
  stats.kitchens = kitchenStats.rows[0];

  // Total bookings by status
  const bookingStats = await query(`
    SELECT status, COUNT(*) as count
    FROM bookings
    GROUP BY status
  `);
  stats.bookingsByStatus = bookingStats.rows;

  // Total revenue (from approved bookings)
  const revenueStats = await query(`
    SELECT COALESCE(SUM(total_price), 0) as total_revenue
    FROM bookings
    WHERE status = 'APPROVED'
  `);
  stats.totalRevenue = revenueStats.rows[0].total_revenue;

  return stats;
};

module.exports = {
  suspendUser,
  getAllUsers,
  getStatistics,
};
