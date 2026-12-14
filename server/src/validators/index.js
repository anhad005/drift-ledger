import { z } from 'zod';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const date = z.coerce.date().nullish();

export const personSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email(),
  team: z.string().trim().min(1).max(40),
  role: z.enum(['member', 'lead']).optional(),
}).strict();

export const assetSchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(['service', 'job', 'domain', 'certificate', 'secret', 'document', 'other']),
  description: z.string().max(500).nullish(),
  criticality: z.enum(['low', 'medium', 'high']).optional(),
  ownerId: id.nullish(),
  backupId: id.nullish(),
  ownerActivityShare: z.number().min(0).max(100).nullish(),
  reviewEveryDays: z.number().int().min(1).max(3650).optional(),
  lastReviewedAt: date,
  expiresAt: date,
  runbookUrl: z.string().url().regex(/^https?:\/\//i, 'Use http or https').nullish(),
}).strict();

export const handoverSchema = z.object({
  accessConfirmed: z.literal(true), docsReviewed: z.literal(true), backupId: id,
}).strict();

export const importSchema = z.object({ csv: z.string().min(1) }).strict();
