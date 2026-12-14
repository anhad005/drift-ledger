import 'dotenv/config';

export const env = {
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/drift-ledger',
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  claimTtlHours: Number(process.env.CLAIM_TTL_HOURS) || 48,
};

export const scoring = {
  weights: { expiring: 40, lowActivity: 30, reviewOverdue: 25, noBackup: 20 },
  driftingAt: 40, expiryWindowDays: 30, lowActivityBelow: 20, verifiedGraceDays: 90,
};
