import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { checkOrigin } from './middleware/security.js';
import authRoutes from './routes/auth.routes.js';
import contactRoutes from './routes/contact.routes.js';
import eventsRoutes from './routes/events.routes.js';
import favoritesRoutes from './routes/favorites.routes.js';
import gamesRoutes from './routes/games.routes.js';
import healthRoutes from './routes/health.routes.js';
import newsRoutes from './routes/news.routes.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Required for secure cookies behind Render's TLS proxy.

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  credentials: true,
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, '');
    return callback(null, env.corsOrigins.includes(normalized));
  },
}));
app.use(express.json({ limit: '6mb' })); // allows base64 image uploads from the admin dashboard
app.use(cookieParser());
if (!env.isProd) app.use(morgan('dev'));
app.use(checkOrigin);

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/contact', contactRoutes);

// In production the API also serves the built SPA, so Render needs a single web service.
if (env.isProd) {
  const dist = fileURLToPath(new URL('../../web/dist/', import.meta.url));
  app.use(express.static(dist, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
