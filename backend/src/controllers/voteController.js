import mongoose from 'mongoose';
import { Ballot } from '../models/Ballot.js';
import { Candidate } from '../models/Candidate.js';
import { Election } from '../models/Election.js';
import { VoteIntent } from '../models/VoteIntent.js';
import { Voter } from '../models/Voter.js';
import { AppError } from '../utils/errors.js';
import {
  generateVoteIntentOpaqueToken,
  hashOpaqueToken,
} from '../utils/tokens.js';
import { deactivateExpiredElections } from '../utils/electionExpiry.js';

const INTENT_TTL_MS = 10 * 60 * 1000; // 10 minutes

function emitResultsUpdate(req, electionId) {
  const io = req.app.get('io');
  if (io) {
    io.to(`election:${electionId}`).emit('results:update', { electionId: electionId.toString() });
  }
}

/**
 * Issue a one-time opaque token stored hashed server-side.
 * Revokes any previous unused intent for this voter+election (single active intent).
 */
export async function prepareVote(req, res, next) {
  try {
    await deactivateExpiredElections();
    const { electionId } = req.body;
    const voterId = req.user._id;

    const election = await Election.findById(electionId);
    if (!election || !election.isActive) throw new AppError('Election not available', 403);
    const now = new Date();
    if (now < election.startDate || now > election.endDate) {
      throw new AppError('Election is not open for voting', 403);
    }

    const voter = await Voter.findById(voterId);
    if (!voter) throw new AppError('Unauthorized', 401);
    if (voter.votedElections?.some((id) => id.equals(electionId))) {
      throw new AppError('Already voted in this election', 409);
    }

    await VoteIntent.deleteMany({ voterId, electionId, used: false });

    const plain = generateVoteIntentOpaqueToken();
    const tokenHash = hashOpaqueToken(plain);
    const expiresAt = new Date(Date.now() + INTENT_TTL_MS);
    await VoteIntent.create({ tokenHash, voterId, electionId, used: false, expiresAt });

    res.json({
      voteIntentToken: plain,
      expiresAt,
    });
  } catch (e) {
    next(e);
  }
}

export async function castVote(req, res, next) {
  try {
    await deactivateExpiredElections();
    const { electionId, candidateId, voteIntentToken } = req.body;
    const voterId = req.user._id;
    const tokenHash = hashOpaqueToken(voteIntentToken);

    const intent = await VoteIntent.findOneAndUpdate(
      { tokenHash, voterId, electionId, used: false, expiresAt: { $gt: new Date() } },
      { $set: { used: true } },
      { new: true }
    );
    if (!intent) throw new AppError('Invalid or expired vote intent', 403);

    const election = await Election.findById(electionId);
    if (!election || !election.isActive) throw new AppError('Election not available', 403);
    const now = new Date();
    if (now < election.startDate || now > election.endDate) {
      throw new AppError('Election is not open for voting', 403);
    }

    const candidate = await Candidate.findOne({ _id: candidateId, electionId });
    if (!candidate) throw new AppError('Candidate not in this election', 400);

    await Ballot.create([{ electionId, candidateId, timestamp: new Date() }]);

    const inc = await Candidate.updateOne(
      { _id: candidateId, electionId },
      { $inc: { voteCount: 1 } }
    );
    if (inc.modifiedCount !== 1) throw new AppError('Could not record vote', 500);

    const voterUpdate = await Voter.updateOne(
      { _id: voterId, votedElections: { $ne: electionId } },
      { $addToSet: { votedElections: electionId } }
    );
    if (voterUpdate.modifiedCount !== 1) throw new AppError('Already voted in this election', 409);

    emitResultsUpdate(req, electionId);
    res.json({ message: 'Vote recorded anonymously' });
  } catch (e) {
    next(e);
  }
}
