/**
 * Connects Mongoose to MongoDB. If MONGO_URI is empty, an in-memory MongoDB
 * is started instead so the app runs without installing a database.
 * @module config/db
 */
const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Opens the database connection.
 * @returns {Promise<{uri: string, inMemory: boolean}>} The URI used and whether it is in memory.
 */
async function connectDB() {
  let uri = process.env.MONGO_URI;
  let inMemory = false;
  if (!uri) {
    // Loaded lazily so production installs do not need the dev helper.
    // eslint-disable-next-line global-require
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('hms');
    inMemory = true;
  }
  await mongoose.connect(uri);
  return { uri, inMemory };
}

/**
 * Closes the connection and stops the in-memory server if one was started.
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
