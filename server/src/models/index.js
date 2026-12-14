
import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const ref = {
  type: Schema.Types.ObjectId,
  ref: 'Person',
  default: null,
};

export const Person = model('Person', new Schema({
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  team: { type: String, required: true },
  role: {
    type: String,
    enum: ['member', 'lead'],
    default: 'member',
  },
  active: { type: Boolean, default: true },
  departedAt: Date,
}));

const claim = new Schema({
  by: ref,
  at: Date,
  expiresAt: Date,
  handover: {
    type: new Schema({
      backupId: ref,
      at: Date,
    }, { _id: false }),
    default: null,
  },
}, { _id: false });

const assetSchema = new Schema({
  name: { type: String, required: true, unique: true },
  type: { type: String, required: true },
  description: String,
  criticality: { type: String, default: 'medium' },
  ownerId: ref,
  backupId: ref,
  ownerActivityShare: Number,
  reviewEveryDays: { type: Number, default: 90 },
  lastReviewedAt: Date,
  lastVerifiedAt: Date,
  expiresAt: Date,
  runbookUrl: String,
  claim: { type: claim, default: null },
  history: [{
    _id: false,
    type: { type: String },
    actorId: ref,
    at: Date,
    detail: String,
  }],
});

assetSchema.index({ ownerId: 1 });
assetSchema.index({ backupId: 1 });
assetSchema.index({ 'claim.by': 1 });

export const Asset = model('Asset', assetSchema);
