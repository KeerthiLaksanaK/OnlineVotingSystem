import mongoose from 'mongoose';

/**
 * Connect to MongoDB. Voting transactions require a replica set.
 * Use MongoDB Atlas or initialize a local replica set for development.
 */
export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}
