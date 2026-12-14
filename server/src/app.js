import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/index.js';
import { AppError, errorHandler } from './middleware/errors.js';
import { router } from './routes/index.js';

export const app = express();
app.use(helmet(), cors({ origin: env.clientOrigin }), express.json({ limit: '200kb' }));
app.use('/api', router);
app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found')));
app.use(errorHandler);
