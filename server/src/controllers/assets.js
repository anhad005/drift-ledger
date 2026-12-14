import Papa from 'papaparse';
import { Asset, Person } from '../models/index.js';
import { AppError } from '../middleware/errors.js';
import * as claims from '../services/claims.js';
import { computeHealth } from '../services/health.js';
import { assetSchema, handoverSchema, importSchema } from '../validators/index.js';

const { activeIds, event, findAsset } = claims;
const view = (asset, ids) => ({ ...asset, ...computeHealth(asset, ids) });
const send = async (res, asset, code = 200) => res.status(code).json(view(asset, await activeIds()));

async function checkPeople({ ownerId, backupId }) {
  if (ownerId && ownerId === backupId) throw new AppError(400, 'BAD_BACKUP', 'Owner and backup must differ');
  for (const _id of [ownerId, backupId].filter(Boolean)) {
    if (!(await Person.exists({ _id, active: true }))) throw new AppError(400, 'BAD_PERSON', 'Owner and backup must be active people');
  }
}

async function allViews() {
  const [assets, ids] = await Promise.all([Asset.find().lean(), activeIds()]);
  return assets.map((a) => view(a, ids));
}

export async function list(req, res) {
  const { status, type, team } = req.query;
  const members = team && new Set((await Person.find({ team: String(team) }, '_id').lean()).map((p) => String(p._id)));
  res.json((await allViews()).filter((a) => (!status || a.status === status)
    && (!type || a.type === type) && (!team || members.has(String(a.ownerId)))));
}

export async function summary(req, res) {
  const counts = { orphaned: 0, drifting: 0, claimed: 0, healthy: 0 };
  for (const a of await allViews()) counts[a.status] += 1;
  res.json(counts);
}

export const get = async (req, res) => send(res, await findAsset(req.params.id));

export async function create(req, res) {
  const data = assetSchema.parse(req.body);
  await checkPeople(data);
  const asset = await Asset.create({ ...data, history: [event('created', req.actor._id)] });
  await send(res, asset.toObject(), 201);
}

export async function update(req, res) {
  const data = assetSchema.partial().parse(req.body);
  const current = await findAsset(req.params.id);
  const pick = (k) => (data[k] !== undefined ? data[k] : current[k] && String(current[k]));
  // Only re-check people who are being changed, so a departed owner does not block other edits.
  const changed = (k) => data[k] && data[k] !== String(current[k]);
  if (pick('ownerId') && pick('ownerId') === pick('backupId')) throw new AppError(400, 'BAD_BACKUP', 'Owner and backup must differ');
  await checkPeople({ ownerId: changed('ownerId') && data.ownerId, backupId: changed('backupId') && data.backupId });
  const asset = await Asset.findByIdAndUpdate(req.params.id,
    { $set: data, $push: { history: { $each: [event('edited', req.actor._id)], $slice: -100 } } },
    { new: true }).lean();
  await send(res, asset);
}

export async function remove(req, res) {
  await findAsset(req.params.id);
  await Asset.deleteOne({ _id: req.params.id });
  res.status(204).end();
}

/** claim, handover, approve and release share one handler shape. */
export const step = (name) => async (req, res) => {
  const body = name === 'handover' ? handoverSchema.parse(req.body) : undefined;
  await send(res, await claims[name](req.params.id, req.actor, body));
};


export async function importCsv(req, res) {
  const { csv } = importSchema.parse(req.body);
  const { data: rows } = Papa.parse(csv.trim(), {
    header: true,
    skipEmptyLines: true,
  });

  if (rows.length > 500) {
    throw new AppError(400, 'TOO_LARGE', 'Import at most 500 rows');
  }

  const people = await Person.find({ active: true }).lean();

  const idOf = (email) => {
    if (!email) return null;

    const found = people.find(
      (p) => p.email === email.trim().toLowerCase()
    );

    if (!found) throw new Error(`No active person with email ${email}`);
    return String(found._id);
  };

  let created = 0;
  const errors = [];

  for (const [index, { ownerEmail, backupEmail, ...row }] of rows.entries()) {
    try {
      const filled = Object.fromEntries(
        Object.entries(row).filter(
          ([, value]) => String(value ?? '').trim() !== ''
        )
      );

      for (const key of ['ownerActivityShare', 'reviewEveryDays']) {
        if (filled[key] !== undefined) {
          const parsed = Number(filled[key]);

          if (!Number.isFinite(parsed)) {
            throw new Error(`${key} must be a number`);
          }

          filled[key] = parsed;
        }
      }

      const data = assetSchema.parse({
        ...filled,
        ownerId: idOf(ownerEmail),
        backupId: idOf(backupEmail),
      });

      await checkPeople(data);

      await Asset.create({
        ...data,
        history: [event('imported', req.actor._id)],
      });

      created += 1;
    } catch (err) {
      const message = err.code === 11000
        ? 'Name already exists'
        : err.issues
          ? err.issues.map((i) => `${i.path}: ${i.message}`).join('; ')
          : err.message;

      errors.push({ row: index + 2, message });
    }
  }

  res.json({ created, errors });
}

export async function lookup(req, res) {
  const q = String(req.query.q ?? '').trim();
  if (q.length < 2) throw new AppError(400, 'VALIDATION', 'Type at least 2 characters');
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const [assets, people] = await Promise.all([
    Asset.find({ name: new RegExp(safe, 'i') }).limit(10).lean(),
    Person.find({ active: true }).lean(),
  ]);
  const byId = (id) => people.find((p) => String(p._id) === String(id));
  res.json(assets.map((asset) => {
    const owner = byId(asset.ownerId);
    const backup = byId(asset.backupId);
    const team = (owner || backup)?.team;
    const lead = people.find((p) => p.role === 'lead' && p.team === team) || people.find((p) => p.role === 'lead');
    const [contact, reason] = owner ? [owner, 'Owner'] : backup ? [backup, 'Backup, as there is no active owner']
      : [lead, 'Team lead, as there is no owner or backup'];
    return { asset: { _id: asset._id, name: asset.name },
      contact: contact ? { name: contact.name, email: contact.email } : null, reason };
  }));
}
