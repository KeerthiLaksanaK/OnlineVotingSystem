import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  voterId: Joi.string()
    .trim()
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .min(4)
    .max(32)
    .required(),
  password: Joi.string().min(8).max(128).required(),
});

export const loginSchema = Joi.object({
  voterId: Joi.string().trim().required(),
  password: Joi.string().required(),
});

export const electionCreateSchema = Joi.object({
  title: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().allow('').max(5000).optional(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required(),
  isActive: Joi.boolean().optional(),
});

export const electionUpdateSchema = Joi.object({
  title: Joi.string().trim().min(2).max(200).optional(),
  description: Joi.string().allow('').max(5000).optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

export const candidateCreateSchema = Joi.object({
  name: Joi.string().trim().min(1).max(120).required(),
  electionId: objectId.required(),
});

export const votePrepareSchema = Joi.object({
  electionId: objectId.required(),
});

export const voteCastSchema = Joi.object({
  electionId: objectId.required(),
  candidateId: objectId.required(),
  voteIntentToken: Joi.string().min(32).max(128).required(),
});

export function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      return res.status(400).json({ message });
    }
    req.body = value;
    next();
  };
}
