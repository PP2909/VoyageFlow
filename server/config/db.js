const mongoose = require('mongoose');
const env = require('./env');

let isConnected = false;

async function connectDb() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  isConnected = true;
  console.log(`Connected to MongoDB: ${mongoose.connection.name}`);
  return mongoose.connection;
}

module.exports = {
  connectDb,
  mongoose,
};
