/**
 * Entry point: loads .env, connects to MongoDB, seeds the in-memory database
 * and starts the HTTP server.
 * @module server
 */
require('dotenv').config();
const createApp = require('./app');
const { connectDB } = require('./config/db');
const { seedDatabase } = require('./seed/seed');

const PORT = Number(process.env.PORT) || 5050;

/**
 * Starts the API.
 * @returns {Promise<void>}
 */
async function start() {
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = 'dev-only-secret-change-me';
    console.warn('JWT_SECRET is not set. Using a development secret.');
  }
  const { uri, inMemory } = await connectDB();
  console.log(`MongoDB connected (${inMemory ? 'in-memory' : uri})`);
  if (inMemory || process.env.SEED_ON_START === 'true') {
    await seedDatabase();
    console.log('Demo data loaded. Log in with the accounts listed in README.md');
  }
  createApp().listen(PORT, () => console.log(`HMS API running on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
