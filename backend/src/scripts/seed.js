import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Election } from '../models/Election.js';
import { Candidate } from '../models/Candidate.js';
import { Voter } from '../models/Voter.js';

const SALT_ROUNDS = 12;

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected. Seeding...');

  // Clear existing demo data
  await Election.deleteMany({});
  await Candidate.deleteMany({});
  await Voter.deleteMany({ role: 'voter' });

  const now = new Date();
  const start = new Date(now.getTime() - 60 * 60 * 1000);       // 1 hour ago
  const end   = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

  // Elections
  const [e1, e2] = await Election.insertMany([
    {
      title: 'Student Council President 2025',
      description: 'Vote for the next Student Council President.',
      startDate: start,
      endDate: end,
      isActive: true,
    },
    {
      title: 'Best Sports Team Award',
      description: 'Choose the best performing sports team of the year.',
      startDate: start,
      endDate: end,
      isActive: true,
    },
  ]);

  // Candidates
  await Candidate.insertMany([
    { name: 'Alice Johnson',  electionId: e1._id, voteCount: 0 },
    { name: 'Bob Smith',      electionId: e1._id, voteCount: 0 },
    { name: 'Carol Williams', electionId: e1._id, voteCount: 0 },
    { name: 'Team Alpha',     electionId: e2._id, voteCount: 0 },
    { name: 'Team Bravo',     electionId: e2._id, voteCount: 0 },
    { name: 'Team Charlie',   electionId: e2._id, voteCount: 0 },
  ]);

  // Demo voters
  const hash = await bcrypt.hash('password123', SALT_ROUNDS);
  await Voter.insertMany([
    { name: 'Demo Voter 1', voterId: 'voter1', password: hash, role: 'voter' },
    { name: 'Demo Voter 2', voterId: 'voter2', password: hash, role: 'voter' },
    { name: 'Demo Voter 3', voterId: 'voter3', password: hash, role: 'voter' },
  ]);

  // Admin
  const adminHash = await bcrypt.hash('admin123', SALT_ROUNDS);
  await Voter.findOneAndUpdate(
    { voterId: 'admin' },
    { $set: { name: 'Administrator', voterId: 'admin', password: adminHash, role: 'admin', votedElections: [] } },
    { upsert: true }
  );

  console.log('✅ Seed complete!');
  console.log('----------------------------');
  console.log('Admin   → voterId: admin   | password: admin123');
  console.log('Voter 1 → voterId: voter1  | password: password123');
  console.log('Voter 2 → voterId: voter2  | password: password123');
  console.log('Voter 3 → voterId: voter3  | password: password123');
  console.log('----------------------------');
  console.log('Elections created:');
  console.log(' • Student Council President 2025 (3 candidates)');
  console.log(' • Best Sports Team Award (3 candidates)');

  await mongoose.disconnect();
}

seed().catch((e) => { console.error(e); process.exit(1); });
