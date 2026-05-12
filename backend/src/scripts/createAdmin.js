import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Voter } from '../models/Voter.js';

const SALT_ROUNDS = 12;

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Set MONGODB_URI in .env');
    process.exit(1);
  }
  const name = process.argv[2] || 'Administrator';
  const voterId = (process.argv[3] || 'admin').toLowerCase();
  const password = process.argv[4];
  if (!password) {
    console.error('Usage: node src/scripts/createAdmin.js [name] [voterId] <password>');
    process.exit(1);
  }

  await mongoose.connect(uri);
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  await Voter.findOneAndUpdate(
    { voterId },
    { $set: { name, voterId, password: hashed, role: 'admin', votedElections: [] } },
    { upsert: true, new: true }
  );
  console.log('Admin ready:', voterId);
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
