import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

// Cookie-based auth relies on SameSite + this explicit Origin check for CSRF defence.
export function checkOrigin(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const origin = req.get('origin');
  if (!origin) return next(); // Non-browser clients (curl, tests, server-to-server).

  const normalized = origin.replace(/\/$/, '');
  const host = req.get('host');
  const allowed = [...env.corsOrigins];
  if (host) allowed.push(`https://${host}`, `http://${host}`);

  if (!allowed.includes(normalized)) {
    return next(new AppError(403, 'Request origin is not allowed.'));
  }
  return next();
}
