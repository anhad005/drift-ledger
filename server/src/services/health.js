import { scoring } from '../config/index.js';

const DAY = 86_400_000;

export const activeClaim = (asset, now) => asset.claim && new Date(asset.claim.expiresAt) > now;

/** Pure function: derives status, score and reasons. Nothing here is stored. */
export function computeHealth(asset, activeIds, now = new Date()) {
  const { weights, driftingAt, expiryWindowDays, lowActivityBelow, verifiedGraceDays } = scoring;
  const isActive = (id) => !!id && activeIds.has(String(id));
  const age = (date) => (now - new Date(date)) / DAY;
  const signals = [];
  const add = (when, key, reason) => when && signals.push({ points: weights[key], reason });

  add(asset.expiresAt && -age(asset.expiresAt) <= expiryWindowDays, 'expiring', 'Expired or expiring within 30 days');
  add(asset.ownerActivityShare != null && asset.ownerActivityShare < lowActivityBelow
    && !(asset.lastVerifiedAt && age(asset.lastVerifiedAt) <= verifiedGraceDays),
    'lowActivity', 'Owner does little of the recent work');
  add(!asset.lastReviewedAt || age(asset.lastReviewedAt) > (asset.reviewEveryDays ?? 90), 'reviewOverdue', 'Review is overdue');
  add(!isActive(asset.backupId), 'noBackup', 'No active backup');

  const orphaned = !isActive(asset.ownerId);
  const score = orphaned ? 100 : Math.min(100, signals.reduce((sum, s) => sum + s.points, 0));
  const reasons = signals.map((s) => `${s.reason} (+${s.points})`);
  if (orphaned) reasons.unshift(asset.ownerId ? 'Owner has left' : 'No owner');

  const health = orphaned ? 'orphaned' : score >= driftingAt ? 'drifting' : 'healthy';
  return { status: activeClaim(asset, now) ? 'claimed' : health, score, reasons };
}
