import { prisma } from '../db/client.js';
import { forbidden, unauthorized } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const userSelect = {
  id: true,
  username: true,
  email: true,
  role: true,
  favoriteGame: true,
  interests: true,
  createdAt: true,
};

export const requireAuth = async (req, _res, next) => {
  try {
    const token = req.cookies?.accessToken;
    if (!token) throw unauthorized();

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { ...userSelect, tokenVersion: true, passwordHash: true },
    });

    if (!user || user.tokenVersion !== payload.tokenVersion) throw unauthorized('Your session has expired. Please sign in again.');

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') return next(forbidden('Administrator access required.'));
  return next();
};

// Attach the user when a valid token is present, but never block anonymous requests.
export const optionalAuth = async (req, _res, next) => {
  const token = req.cookies?.accessToken;
  if (!token) return next();

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { ...userSelect, tokenVersion: true },
    });
    if (user && user.tokenVersion === payload.tokenVersion) req.user = user;
  } catch {
    // Ignore invalid optional tokens: the request continues anonymously.
  }
  return next();
};
