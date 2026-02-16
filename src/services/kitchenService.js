const { query } = require('../config/database');

/**
 * Create a new kitchen
 */
const createKitchen = async (ownerId, kitchenData) => {
  const { name, location, description, hourlyRate, availableFrom, availableTo } = kitchenData;

  const result = await query(
    `INSERT INTO kitchens (owner_id, name, location, description, hourly_rate, available_from, available_to)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [ownerId, name, location, description, hourlyRate, availableFrom, availableTo]
  );

  return result.rows[0];
};

/**
 * Get all kitchens with optional filters
 */
const getAllKitchens = async (filters = {}) => {
  console.log('>>> kitchenService.getAllKitchens called with filters:', filters);
  
  let queryText = `
    SELECT k.*, u.name as owner_name, u.email as owner_email
    FROM kitchens k
    JOIN users u ON k.owner_id = u.id
    WHERE 1=1
  `;
  const params = [];
  let paramIndex = 1;

  // Filter by verification status
  if (filters.isVerified !== undefined) {
    queryText += ` AND k.is_verified = $${paramIndex}`;
    params.push(filters.isVerified);
    paramIndex++;
  }

  // Filter by owner
  if (filters.ownerId) {
    queryText += ` AND k.owner_id = $${paramIndex}`;
    params.push(filters.ownerId);
    paramIndex++;
  }

  queryText += ' ORDER BY k.created_at DESC';

  console.log('>>> Executing query:', queryText);
  console.log('>>> With params:', params);
  
  const result = await query(queryText, params);
  
  console.log('>>> Query result rows:', result.rows.length);
  
  return result.rows;
};

/**
 * Get kitchen by ID
 */
const getKitchenById = async (id) => {
  const result = await query(
    `SELECT k.*, u.name as owner_name, u.email as owner_email
     FROM kitchens k
     JOIN users u ON k.owner_id = u.id
     WHERE k.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw new Error('Kitchen not found');
  }

  return result.rows[0];
};

/**
 * Update kitchen
 */
const updateKitchen = async (id, ownerId, updateData) => {
  // First, verify ownership
  const kitchen = await query(
    'SELECT owner_id FROM kitchens WHERE id = $1',
    [id]
  );

  if (kitchen.rows.length === 0) {
    throw new Error('Kitchen not found');
  }

  if (kitchen.rows[0].owner_id !== ownerId) {
    throw new Error('You are not authorized to update this kitchen');
  }

  // Build update query dynamically
  const fields = [];
  const values = [];
  let paramIndex = 1;

  Object.keys(updateData).forEach((key) => {
    if (updateData[key] !== undefined) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      fields.push(`${snakeKey} = $${paramIndex}`);
      values.push(updateData[key]);
      paramIndex++;
    }
  });

  if (fields.length === 0) {
    throw new Error('No fields to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE kitchens SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
    values
  );

  return result.rows[0];
};

/**
 * Delete kitchen
 */
const deleteKitchen = async (id, ownerId) => {
  // First, verify ownership
  const kitchen = await query(
    'SELECT owner_id FROM kitchens WHERE id = $1',
    [id]
  );

  if (kitchen.rows.length === 0) {
    throw new Error('Kitchen not found');
  }

  if (kitchen.rows[0].owner_id !== ownerId) {
    throw new Error('You are not authorized to delete this kitchen');
  }

  await query('DELETE FROM kitchens WHERE id = $1', [id]);
  return { message: 'Kitchen deleted successfully' };
};

/**
 * Verify kitchen (Admin only)
 */
const verifyKitchen = async (id, isVerified) => {
  const result = await query(
    'UPDATE kitchens SET is_verified = $1 WHERE id = $2 RETURNING *',
    [isVerified, id]
  );

  if (result.rows.length === 0) {
    throw new Error('Kitchen not found');
  }

  return result.rows[0];
};

module.exports = {
  createKitchen,
  getAllKitchens,
  getKitchenById,
  updateKitchen,
  deleteKitchen,
  verifyKitchen,
};
