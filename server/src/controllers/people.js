import { Asset, Person } from '../models/index.js';
import { AppError } from '../middleware/errors.js';
import { event } from '../services/claims.js';
import { departureImpact } from '../services/departure.js';
import { personSchema } from '../validators/index.js';

const found = (person) => {
  if (!person) throw new AppError(404, 'NOT_FOUND', 'Person not found');
  return person;
};

export const list = async (req, res) => res.json(await Person.find().sort('name').lean());
export const create = async (req, res) => res.status(201).json(await Person.create(personSchema.parse(req.body)));
export const update = async (req, res) => res.json(found(await Person.findByIdAndUpdate(
  req.params.id, personSchema.partial().parse(req.body), { new: true, runValidators: true })));

export async function impact(req, res) {
  const [people, assets] = await Promise.all([Person.find().lean(), Asset.find().lean()]);
  found(people.find((p) => String(p._id) === req.params.id));
  res.json(departureImpact(assets, people, req.params.id));
}

export async function depart(req, res) {
  const { id } = req.params;
  found(await Person.exists({ _id: id }));
  const person = await Person.findOneAndUpdate({ _id: id, active: true },
    { active: false, departedAt: new Date() }, { new: true });
  if (!person) throw new AppError(409, 'ALREADY_LEFT', 'This person has already left');
  await Asset.updateMany({ 'claim.by': id }, { claim: null });
  await Asset.updateMany({ $or: [{ ownerId: id }, { backupId: id }] },
    { $push: { history: { $each: [event('departed', req.actor._id, `${person.name} left`)], $slice: -100 } } });
  res.json(person);
}
