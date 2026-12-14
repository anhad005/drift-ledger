import { isValidObjectId } from 'mongoose';
import { Person } from '../models/index.js';
import { AppError } from './errors.js';

/** Demo identity only, NOT authentication. Replace this to add real login. */
export async function actor(req, res, next) {
  if (req.method === 'GET') return next();
  const id = req.get('X-User-Id');
  const person = id && isValidObjectId(id) ? await Person.findById(id).lean() : null;
  if (!person) throw new AppError(401, 'NO_USER', 'Choose who you are acting as');
  if (!person.active) throw new AppError(403, 'INACTIVE', 'This person has left');
  req.actor = person;
  next();
}
