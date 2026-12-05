import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { originGuard } from './middleware/originGuard.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';

const app = express();

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(cors({ origin: env.clientOrigins, credentials: true }));
app.use(originGuard);
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running.', data: null });
});
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Planora is running.', data: null });
});
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
