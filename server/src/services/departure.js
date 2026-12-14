import { computeHealth } from './health.js';

/** Dry run of a departure. Reads only, so it is safe to call repeatedly. */
export function departureImpact(assets, people, personId, now = new Date()) {
  const id = String(personId);
  const before = new Set(people.filter((p) => p.active).map((p) => String(p._id)));
  const after = new Set([...before].filter((x) => x !== id));
  const person = people.find((p) => String(p._id) === id);
  const owned = (pid) => assets.filter((a) => String(a.ownerId) === String(pid)).length;
  const teammates = people
    .filter((p) => after.has(String(p._id)) && p.team === person.team)
    .sort((a, b) => owned(a._id) - owned(b._id));

  return assets.flatMap((asset) => {
    const next = String(asset.claim?.by) === id ? { ...asset, claim: null } : asset;
    const was = computeHealth(asset, before, now).status;
    const will = computeHealth(next, after, now).status;
    const isOwner = String(asset.ownerId) === id;
    if (!isOwner && was === will) return [];
    const backup = after.has(String(asset.backupId)) && people.find((p) => String(p._id) === String(asset.backupId));
    const pick = isOwner ? backup || teammates[0] : null;
    return [{ assetId: asset._id, name: asset.name, before: was, after: will,
      successor: pick ? { _id: pick._id, name: pick.name } : null }];
  });
}
