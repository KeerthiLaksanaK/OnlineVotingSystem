import Joi from 'joi';
import { Candidate } from '../models/Candidate.js';
import { Election } from '../models/Election.js';
import { writeAudit } from './authController.js';
import { AppError } from '../utils/errors.js';
import { deactivateExpiredElections } from '../utils/electionExpiry.js';

const idParamSchema = Joi.object({
  id: Joi.string().hex().length(24).required(),
});

export async function listByElection(req, res, next) {
  try {
    await deactivateExpiredElections();
    const { error, value } = Joi.object({
      electionId: Joi.string().hex().length(24).required(),
    }).validate(req.params);
    if (error) throw new AppError(error.details[0].message, 400);

    const election = await Election.findById(value.electionId).lean();
    if (!election) throw new AppError('Election not found', 404);
    if (req.user?.role !== 'admin' && !election.isActive) {
      throw new AppError('Election not available', 403);
    }

    const candidates = await Candidate.find({ electionId: value.electionId })
      .select(req.user?.role === 'admin' ? undefined : 'name electionId _id')
      .sort({ name: 1 })
      .lean();

    const sanitized = candidates.map((c) => {
      if (req.user?.role === 'admin') return c;
      const { voteCount, ...rest } = c;
      return rest;
    });

    res.json(sanitized);
  } catch (e) {
    next(e);
  }
}

export async function createCandidate(req, res, next) {
  try {
    const election = await Election.findById(req.body.electionId);
    if (!election) throw new AppError('Election not found', 404);

    const candidate = await Candidate.create({ name: req.body.name, electionId: election._id });
    await writeAudit(req.user._id, 'candidate.create', { candidateId: candidate._id.toString() }, req);
    res.status(201).json(candidate);
  } catch (e) {
    next(e);
  }
}

export async function deleteCandidate(req, res, next) {
  try {
    const { error, value } = idParamSchema.validate(req.params);
    if (error) throw new AppError(error.details[0].message, 400);

    const candidate = await Candidate.findByIdAndDelete(value.id);
    if (!candidate) throw new AppError('Candidate not found', 404);
    await writeAudit(req.user._id, 'candidate.delete', { candidateId: value.id }, req);
    res.json({ message: 'Deleted' });
  } catch (e) {
    next(e);
  }
}
