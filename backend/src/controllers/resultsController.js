import Joi from 'joi';
import { Candidate } from '../models/Candidate.js';
import { Election } from '../models/Election.js';
import { AppError } from '../utils/errors.js';
import { deactivateExpiredElections } from '../utils/electionExpiry.js';

const idParamSchema = Joi.object({
  electionId: Joi.string().hex().length(24).required(),
});

export async function getResults(req, res, next) {
  try {
    await deactivateExpiredElections();
    const { error, value } = idParamSchema.validate(req.params);
    if (error) throw new AppError(error.details[0].message, 400);

    const election = await Election.findById(value.electionId).lean();
    if (!election) throw new AppError('Election not found', 404);

    const candidates = await Candidate.find({ electionId: value.electionId }).sort({ name: 1 }).lean();
    const total = candidates.reduce((s, c) => s + (c.voteCount || 0), 0);

    const results = candidates.map((c) => ({
      id: c._id,
      name: c.name,
      voteCount: c.voteCount || 0,
      percent: total === 0 ? 0 : Math.round(((c.voteCount || 0) / total) * 10000) / 100,
    }));

    res.json({
      election: {
        id: election._id,
        title: election.title,
        isActive: election.isActive,
        startDate: election.startDate,
        endDate: election.endDate,
      },
      totalVotes: total,
      results,
    });
  } catch (e) {
    next(e);
  }
}
