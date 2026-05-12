import { Election } from '../models/Election.js';

/** Deactivate elections past endDate (called on interval + before sensitive reads) */
export async function deactivateExpiredElections() {
  const now = new Date();
  await Election.updateMany(
    { isActive: true, endDate: { $lt: now } },
    { $set: { isActive: false } }
  );
}
