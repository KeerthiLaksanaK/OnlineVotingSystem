import mongoose from 'mongoose';

/**
 * One-time server-side vote intent: couples voter+election briefly for validation,
 * consumed atomically with ballot insert. Not a ballot — no candidate stored here.
 */
const voteIntentSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    voterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Voter', required: true, index: true },
    electionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Election', required: true, index: true },
    used: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

voteIntentSchema.index({ voterId: 1, electionId: 1 });

export const VoteIntent = mongoose.model('VoteIntent', voteIntentSchema);
