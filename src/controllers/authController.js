const authService = require('../services/authService');
const { success, error } = require('../utils/responses');

/**
 * Register a new user
 */
const register = async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    const result = await authService.register(email, password, name, role);
    return success(res, result, 'User registered successfully', 201);
  } catch (err) {
    console.error('Registration error:', err);
    return error(res, err.message, 400);
  }
};

/**
 * Login user
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return success(res, result, 'Login successful');
  } catch (err) {
    console.error('Login error:', err);
    return error(res, err.message, 401);
  }
};

/**
 * Get user profile
 */
const getProfile = async (req, res) => {
  try {
    const profile = await authService.getProfile(req.user.id);
    return success(res, profile, 'Profile retrieved successfully');
  } catch (err) {
    console.error('Get profile error:', err);
    return error(res, err.message);
  }
};

module.exports = {
  register,
  login,
  getProfile,
};
