const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { generateToken } = require('../utils/jwt');

/**
 * Register a new user
 */
const register = async (email, password, name, role) => {
  // Check if user already exists
  const existingUser = await query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );

  if (existingUser.rows.length > 0) {
    throw new Error('User with this email already exists');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Insert user
  const result = await query(
    `INSERT INTO users (email, password, name, role) 
     VALUES ($1, $2, $3, $4) 
     RETURNING id, email, name, role, created_at`,
    [email, hashedPassword, name, role]
  );

  const user = result.rows[0];

  // Generate token
  const token = generateToken({ userId: user.id, role: user.role });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.created_at,
    },
    token,
  };
};

/**
 * Login user
 */
const login = async (email, password) => {
  // Find user
  const result = await query(
    'SELECT id, email, password, name, role, is_suspended FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    throw new Error('Invalid email or password');
  }

  const user = result.rows[0];

  // Check if user is suspended
  if (user.is_suspended) {
    throw new Error('Your account has been suspended');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    throw new Error('Invalid email or password');
  }

  // Generate token
  const token = generateToken({ userId: user.id, role: user.role });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    token,
  };
};

/**
 * Get user profile
 */
const getProfile = async (userId) => {
  const result = await query(
    'SELECT id, email, name, role, is_suspended, created_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new Error('User not found');
  }

  return result.rows[0];
};

module.exports = {
  register,
  login,
  getProfile,
};
