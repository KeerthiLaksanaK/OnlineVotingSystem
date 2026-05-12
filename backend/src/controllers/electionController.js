import mongoose from 'mongoose';
import Joi from 'joi';
import { Ballot } from '../models/Ballot.js';
import { Candidate } from '../models/Candidate.js';
import { Election } from '../models/Election.js';
import { VoteIntent } from '../models/VoteIntent.js';
import { writeAudit } from './authController.js';
import { AppError } from '../utils/errors.js';
import { deactivateExpiredElections } from '../utils/electionExpiry.js';

const idParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required(),
});

export async function listElections(req, res, next) {
  try {
    await deactivateExpiredElections();
    const q = {};
    if (req.user?.role !== 'admin') {
      q.isActive = true;
    }
    const elections = await Election.find(q).sort({ createdAt: -1 }).lean();
    res.json(elections);
  } catch (e) {
    next(e);
  }
}

export async function getElection(req, res, next) {
  try {
    await deactivateExpiredElections();
    const { error, value } = idParamSchema.validate(req.params);
    if (error) throw new AppError(error.details[0].message, 400);

    const election = await Election.findById(value.id).lean();
    if (!election) throw new AppError('Election not found', 404);
    if (req.user?.role !== 'admin' && !election.isActive) {
      throw new AppError('Election not available', 403);
    }
    res.json(election);
  } catch (e) {
    next(e);
  }
}

export async function createElection(req, res, next) {
  try {
    const election = await Election.create(req.body);
    await writeAudit(req.user._id, 'election.create', { electionId: election._id.toString() }, req);
    res.status(201).json(election);
  } catch (e) {
    next(e);
  }
}

export async function updateElection(req, res, next) {
  try {
    const { error, value: params } = idParamSchema.validate(req.params);
    if (error) throw new AppError(error.details[0].message, 400);

    const election = await Election.findByIdAndUpdate(params.id, req.body, { new: true });
    if (!election) throw new AppError('Election not found', 404);
    await writeAudit(req.user._id, 'election.update', { electionId: election._id.toString(), body: req.body }, req);
    res.json(election);
  } catch (e) {
    next(e);
  }
}

export async function deleteElection(req, res, next) {
  try {
    const { error, value: params } = idParamSchema.validate(req.params);
    if (error) throw new AppError(error.details[0].message, 400);

    const election = await Election.findById(params.id);
    if (!election) throw new AppError('Election not found', 404);

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      await Ballot.deleteMany({ electionId: election._id }).session(session);
      await VoteIntent.deleteMany({ electionId: election._id }).session(session);
      await Candidate.deleteMany({ electionId: election._id }).session(session);
      await Election.deleteOne({ _id: election._id }).session(session);
      await session.commitTransaction();
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }

    await writeAudit(req.user._id, 'election.delete', { electionId: election._id.toString() }, req);
    res.json({ message: 'Deleted' });
  } catch (e) {
    next(e);
  }
}
