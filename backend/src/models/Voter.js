import mongoose from 'mongoose';

const ROLES = ['admin', 'voter'];

/**
 * Voter identity is stored here. Ballots never reference voterId — anonymity.
 * We track which elections this voter has used (one vote per election) via
 * votedElections (spec’s single hasVoted flag is insufficient for multiple elections).
 */
const voterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    voterId: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'voter' },
    votedElections: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Election' }],
  },
  { timestamps: true }
);

export const Voter = mongoose.model('Voter', voterSchema);
export const VOTER_ROLES = ROLES;
