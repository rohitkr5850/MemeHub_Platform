import cors from 'cors';
import express from 'express';

import './models/index.js';
import { uploadsDir } from './utils/uploads.js';
import aiRoutes from './modules/ai/ai.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import memeRoutes from './modules/memes/memes.routes.js';
import userRoutes from './modules/users/users.routes.js';

const app = express();

const allowedOrigins = new Set([
  'http://localhost:5173',
  'https://memehubplatform-client.vercel.app',
  ...(process.env.CLIENT_URL || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return value.replace(/\/$/, '');
      }
    }),
]);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir, { maxAge: '7d', immutable: true }));

app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    credentials: true,
  })
);

app.get('/', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'MemeHub backend running' });
});

app.get('/test', (req, res) => {
  res.send('Backend working!');
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/memes', memeRoutes);
app.use('/api/ai', aiRoutes);

app.use((error, req, res, next) => {
  console.error('Error:', error.stack);
  res.status(500).json({
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
});

export default app;
