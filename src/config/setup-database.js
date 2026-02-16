const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

/**
 * Auto Database Setup
 * This script automatically:
 * 1. Creates the database if it doesn't exist
 * 2. Runs migrations to create tables
 * 3. Optionally seeds sample data
 */

async function setupDatabase() {
  const dbName = process.env.DB_NAME || 'cooking_space';
  const dbUser = process.env.DB_USER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || 'postgres';
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = process.env.DB_PORT || 5432;

  // First, connect to postgres database to check if our database exists
  const adminClient = new Client({
    host: dbHost,
    port: dbPort,
    database: 'postgres', // Connect to default postgres database
    user: dbUser,
    password: dbPassword,
  });

  try {
    console.log('🔍 Checking database setup...');
    await adminClient.connect();

    // Check if database exists
    const checkDb = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (checkDb.rows.length === 0) {
      console.log(`📦 Database "${dbName}" not found. Creating...`);
      await adminClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Database "${dbName}" created successfully!`);
    } else {
      console.log(`✅ Database "${dbName}" already exists.`);
    }

    await adminClient.end();

    // Now connect to the actual database and check tables
    const dbClient = new Client({
      host: dbHost,
      port: dbPort,
      database: dbName,
      user: dbUser,
      password: dbPassword,
    });

    await dbClient.connect();

    // Check if tables exist
    const checkTables = await dbClient.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('users', 'kitchens', 'bookings')
    `);

    if (checkTables.rows.length < 3) {
      console.log('📋 Tables not found. Running migrations...');
      await runMigrations(dbClient);
      console.log('✅ Migrations completed successfully!');
      
      // Always seed default accounts
      console.log('🌱 Ensuring default accounts exist...');
      await seedDatabase(dbClient);
      console.log('✅ Default accounts ready!');
    } else {
      console.log('✅ All tables exist.');
      
      // Check if default accounts exist, if not, create them
      const checkDefaultAccounts = await dbClient.query(
        `SELECT COUNT(*) FROM users WHERE email IN ('admin@cookingspace.com', 'owner@example.com', 'chef@example.com')`
      );
      
      if (parseInt(checkDefaultAccounts.rows[0].count) < 3) {
        console.log('🌱 Creating missing default accounts...');
        await seedDatabase(dbClient);
        console.log('✅ Default accounts ready!');
      }
    }

    await dbClient.end();
    console.log('🎉 Database setup complete!\n');

  } catch (error) {
    console.error('❌ Database setup error:', error.message);
    throw error;
  }
}

async function runMigrations(client) {
  // Create Users table
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL CHECK (role IN ('CHEF', 'KITCHEN_OWNER', 'ADMIN')),
      phone VARCHAR(20),
      is_suspended BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Kitchens table
  await client.query(`
    CREATE TABLE IF NOT EXISTS kitchens (
      id SERIAL PRIMARY KEY,
      owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      location VARCHAR(255) NOT NULL,
      description TEXT,
      hourly_rate DECIMAL(10, 2) NOT NULL,
      available_from TIME NOT NULL DEFAULT '08:00',
      available_to TIME NOT NULL DEFAULT '20:00',
      is_verified BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Bookings table
  await client.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      kitchen_id INTEGER REFERENCES kitchens(id) ON DELETE CASCADE,
      chef_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      start_time TIMESTAMP NOT NULL,
      end_time TIMESTAMP NOT NULL,
      total_price DECIMAL(10, 2) NOT NULL,
      status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  await client.query('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_kitchens_owner ON kitchens(owner_id)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_kitchens_verified ON kitchens(is_verified)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_bookings_kitchen ON bookings(kitchen_id)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_bookings_chef ON bookings(chef_id)');
  await client.query('CREATE INDEX IF NOT EXISTS idx_bookings_times ON bookings(start_time, end_time)');
}

async function seedDatabase(client) {
  const bcrypt = require('bcryptjs');
  
  // Hash password
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Insert sample users
  await client.query(`
    INSERT INTO users (email, password, name, role, phone)
    VALUES 
      ('admin@cookingspace.com', $1, 'Admin User', 'ADMIN', '555-0100'),
      ('owner@example.com', $1, 'Kitchen Owner', 'KITCHEN_OWNER', '555-0101'),
      ('chef@example.com', $1, 'Professional Chef', 'CHEF', '555-0102')
    ON CONFLICT (email) DO NOTHING
  `, [hashedPassword]);

  // Get owner ID
  const ownerResult = await client.query(
    `SELECT id FROM users WHERE email = 'owner@example.com'`
  );
  const ownerId = ownerResult.rows[0]?.id;

  if (ownerId) {
    // Insert sample kitchens
    await client.query(`
      INSERT INTO kitchens (owner_id, name, description, location, hourly_rate, available_from, available_to, is_verified)
      VALUES 
        ($1, 'Downtown Commercial Kitchen', 'Fully equipped commercial kitchen in the heart of downtown', 'New York, NY', 50.00, '08:00', '20:00', true),
        ($1, 'Artisan Bakery Space', 'Professional bakery with stone ovens and proofing rooms', 'Brooklyn, NY', 40.00, '06:00', '18:00', true),
        ($1, 'Gourmet Test Kitchen', 'High-end kitchen perfect for recipe testing and small events', 'Manhattan, NY', 60.00, '09:00', '21:00', false)
      ON CONFLICT DO NOTHING
    `, [ownerId]);
  }

  console.log('\n📋 Sample Credentials:');
  console.log('   Admin: admin@cookingspace.com / password123');
  console.log('   Kitchen Owner: owner@example.com / password123');
  console.log('   Chef: chef@example.com / password123\n');
}

module.exports = { setupDatabase };
