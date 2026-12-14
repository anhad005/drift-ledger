import mongoose from 'mongoose';
import { env } from '../config/index.js';
import { Asset, Person } from '../models/index.js';

if (process.env.NODE_ENV === 'production') throw new Error('Seeding deletes data and is disabled in production');
await mongoose.connect(env.mongoUri);
await Promise.all([Person.deleteMany(), Asset.deleteMany()]);
await Promise.all([Person.init(), Asset.init()]);

const people = await Person.create([
  ['Meera', 'platform', 'lead'], ['Priya', 'platform'], ['Arjun', 'platform'],
  ['Kabir', 'product', 'lead'], ['Nisha', 'product'], ['Dev', 'product'],
].map(([name, team, role]) => ({ name, team, role, email: `${name.toLowerCase()}@example.com` })));
const [meera, priya, arjun, kabir, nisha] = people;

const days = (n) => new Date(Date.now() + n * 86_400_000);
const names = ['payments-api', 'auth-service', 'billing-job', 'main-domain', 'tls-wildcard', 'deploy-runbook',
  'search-api', 'backup-job', 'mail-api-key', 'status-page', 'web-app', 'image-worker', 'on-call-guide',
  'docs-domain', 'analytics-job', 'sso-certificate', 'cdn-config', 'report-mailer', 'db-password', 'mobile-api'];
const types = { job: /job|worker|mailer/, domain: /domain/, certificate: /tls|certificate/, secret: /key|password/, document: /runbook|guide/ };

await Asset.create(names.map((name, i) => {
  const base = { name, type: Object.keys(types).find((t) => types[t].test(name)) ?? 'service',
    criticality: ['high', 'medium', 'low'][i % 3], ownerId: [priya, arjun, nisha, meera][i % 4]._id,
    backupId: kabir._id, lastReviewedAt: days(-10), ownerActivityShare: 60 };
  if (i % 7 === 3) base.ownerId = null;                              // orphaned
  if (i % 5 === 1) Object.assign(base, { backupId: null, lastReviewedAt: days(-200) }); // drifting
  if (i % 9 === 4) base.expiresAt = days(12);                        // drifting
  if (i === 3) base.claim = { by: arjun._id, at: new Date(), expiresAt: days(2) };     // claimed
  return base;
}));

console.log(`Seeded ${people.length} people and ${names.length} assets`);
await mongoose.disconnect();
