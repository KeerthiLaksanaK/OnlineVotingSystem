import mongoose from 'mongoose';

/**
 * Anonymous ballot: no voterId — cannot link a vote choice to an identity
 * from this collection alone.
 */
const ballotSchema = new mongoose.Schema(
  {
    electionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Election', required: true, index: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

ballotSchema.index({ electionId: 1, candidateId: 1 });

export const Ballot = mongoose.model('Ballot', ballotSchema);
