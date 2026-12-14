
import { describe, expect, it } from 'vitest';
import { computeHealth } from '../src/services/health.js';

const now = new Date('2026-12-01');
const ids = new Set(['a', 'b']);
const good = { ownerId: 'a', backupId: 'b', lastReviewedAt: now, ownerActivityShare: 50 };
const run = (change) => computeHealth({ ...good, ...change }, ids, now);

describe('computeHealth', () => {
  it.each([
    ['all good', {}, 'healthy', 0],
    ['no owner', { ownerId: null }, 'orphaned', 100],
    ['departed owner', { ownerId: 'gone' }, 'orphaned', 100],
    ['expiring', { expiresAt: now }, 'drifting', 40],
    ['low activity alone', { ownerActivityShare: 5 }, 'healthy', 30],
    ['no backup and overdue', { backupId: null, lastReviewedAt: null }, 'drifting', 45],
    ['verified recently', { ownerActivityShare: 5, lastVerifiedAt: now }, 'healthy', 0],
  ])('%s', (_, change, status, score) => {
    expect(run(change)).toMatchObject({ status, score });
  });

  it('ignores an expired claim', () => {
    expect(run({ ownerId: null, claim: { expiresAt: new Date('2026-11-01') } }).status).toBe('orphaned');
  });
});
