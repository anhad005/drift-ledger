import { Router } from 'express';
import mongoose from 'mongoose';
import * as assets from '../controllers/assets.js';
import * as people from '../controllers/people.js';
import { actor } from '../middleware/actor.js';
import { AppError } from '../middleware/errors.js';

export const router = Router();

router.param('id', (req, res, next, id) =>
  next(mongoose.isValidObjectId(id) ? undefined : new AppError(400, 'BAD_ID', 'Invalid id')));

router.get('/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));
router.use(actor);

router.route('/people').get(people.list).post(people.create);
router.patch('/people/:id', people.update);
router.get('/people/:id/impact', people.impact);
router.post('/people/:id/depart', people.depart);

router.get('/summary', assets.summary);
router.get('/lookup', assets.lookup);
router.post('/assets/import', assets.importCsv);
router.route('/assets').get(assets.list).post(assets.create);
router.route('/assets/:id').get(assets.get).patch(assets.update).delete(assets.remove);
for (const name of ['claim', 'handover', 'approve', 'release']) {
  router.post(`/assets/:id/${name}`, assets.step(name));
}
