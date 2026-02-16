const { verifyToken } = require('../utils/jwt');
const { unauthorized, forbidden } = require('../utils/responses');
const { query } = require('../config/database');

/**
 * Middleware to authenticate user via JWT
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorized(res, 'No token provided');
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = verifyToken(token);

    // Get user from database
    const result = await query(
      'SELECT id, email, name, role, is_suspended FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return unauthorized(res, 'User not found');
    }

    const user = result.rows[0];

    // Check if user is suspended
    if (user.is_suspended) {
      return forbidden(res, 'Your account has been suspended');
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return unauthorized(res, 'Invalid or expired token');
  }
};

/**
 * Middleware to check if user has required role
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return unauthorized(res, 'Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      return forbidden(res, `Access restricted to ${roles.join(', ')} only`);
    }

    next();
  };
};

/**
 * Middleware to check if user is admin
 */
const isAdmin = authorize('ADMIN');

/**
 * Middleware to check if user is kitchen owner
 */
const isKitchenOwner = authorize('KITCHEN_OWNER');

/**
 * Middleware to check if user is chef
 */
const isChef = authorize('CHEF');

module.exports = {
  authenticate,
  authorize,
  isAdmin,
  isKitchenOwner,
  isChef,
};
