import { env } from '../config/index.js';
import { Asset, Person } from '../models/index.js';
import { AppError } from '../middleware/errors.js';
import { activeClaim, computeHealth } from './health.js';

export const activeIds = async () => new Set((await Person.find({ active: true }, '_id').lean()).map((p) => String(p._id)));

export const event = (type, actorId, detail = '') => ({ type, actorId, at: new Date(), detail });
const log = (entry) => ({ history: { $each: [entry], $slice: -100 } });

export async function findAsset(id) {
  const asset = await Asset.findById(id).lean();
  if (!asset) throw new AppError(404, 'NOT_FOUND', 'Asset not found');
  return asset;
}

/** Writes only if the filter still matches, so concurrent requests cannot both win. */
async function transition(filter, set, entry) {
  const updated = await Asset.findOneAndUpdate(filter, { $set: set, $push: log(entry) }, { new: true }).lean();
  if (!updated) throw new AppError(409, 'CLAIM_CONFLICT', 'This asset changed. Refresh and try again');
  return updated;
}

async function requireBackup(backupId, claimerId) {
  if (String(backupId) === String(claimerId) || !(await Person.exists({ _id: backupId, active: true }))) {
    throw new AppError(400, 'BAD_BACKUP', 'Backup must be another active person');
  }
}

function requireClaim(asset) {
  if (!activeClaim(asset, new Date())) throw new AppError(409, 'NOT_CLAIMED', 'There is no active claim');
  return asset.claim;
}

export async function claim(id, me) {
  const now = new Date();
  const { status } = computeHealth(await findAsset(id), await activeIds(), now);
  if (status === 'healthy') throw new AppError(409, 'NOT_CLAIMABLE', 'This asset is healthy');
  const next = { by: me._id, at: now, expiresAt: new Date(+now + env.claimTtlHours * 3_600_000), handover: null };
  return transition({ _id: id, $or: [{ claim: null }, { 'claim.expiresAt': { $lte: now } }] },
    { claim: next }, event('claimed', me._id));
}

export async function handover(id, me, { backupId }) {
  const current = requireClaim(await findAsset(id));
  if (String(current.by) !== String(me._id)) throw new AppError(403, 'NOT_CLAIMER', 'Only the claimer can hand over');
  await requireBackup(backupId, me._id);
  return transition({ _id: id, 'claim.by': me._id, 'claim.expiresAt': { $gt: new Date() } },
    { 'claim.handover': { backupId, at: new Date() } }, event('handover', me._id, 'Access and docs confirmed'));
}

export async function approve(id, me) {
  const current = requireClaim(await findAsset(id));
  if (String(current.by) === String(me._id)) throw new AppError(403, 'SELF_APPROVAL', 'Another person must approve');
  if (!current.handover) throw new AppError(409, 'NO_HANDOVER', 'The handover is not submitted yet');
  const { backupId } = current.handover;
  await requireBackup(backupId, current.by);
  const now = new Date();
  return transition(
    { _id: id, 'claim.by': current.by, 'claim.expiresAt': { $gt: now }, 'claim.handover.backupId': backupId },
    { ownerId: current.by, backupId, lastReviewedAt: now, lastVerifiedAt: now, claim: null },
    event('approved', me._id));
}

export async function release(id, me) {
  const current = requireClaim(await findAsset(id));
  if (String(current.by) !== String(me._id) && me.role !== 'lead') {
    throw new AppError(403, 'NOT_ALLOWED', 'Only the claimer or a lead can release');
  }
  return transition({ _id: id, 'claim.by': current.by }, { claim: null }, event('released', me._id));
}
