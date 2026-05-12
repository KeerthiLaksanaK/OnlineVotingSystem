import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    electionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Election', required: true, index: true },
    voteCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const Candidate = mongoose.model('Candidate', candidateSchema);
