import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/index.js';

try {
  await mongoose.connect(env.mongoUri);
  app.listen(env.port, () => console.log(`API on http://localhost:${env.port}`));
} catch (err) {
  console.error('Could not start:', err.message);
  process.exit(1);
}
