import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db/client.js';
import { optionalAuth, requireAuth, userSelect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { unauthorized } from '../utils/errors.js';
import { clearAuthCookies, setAuthCookies, verifyRefreshToken } from '../utils/tokens.js';
import { loginSchema, profileSchema, registerSchema } from '../validators/schemas.js';
import {
  getUserById,
  incrementTokenVersion,
  loginUser,
  registerUser,
  updateProfile,
} from '../services/auth.service.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' },
});

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  setAuthCookies(res, await getUserById(user.id));
  res.status(201).json({ user, message: 'Welcome to EVOD Gaming!' });
}));

router.post('/login', authLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const user = await loginUser(req.body.identifier, req.body.password);
  setAuthCookies(res, user);
  res.json({ user, message: 'Signed in successfully.' });
}));

router.post('/refresh', asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw unauthorized('No refresh token found.');

  const payload = verifyRefreshToken(token);
  const user = await getUserById(payload.sub);
  if (!user || user.tokenVersion !== payload.tokenVersion) throw unauthorized('Session expired. Please sign in again.');

  // Rotate: bumping the version invalidates the old token pair.
  await incrementTokenVersion(user.id);
  const rotated = await getUserById(user.id);
  setAuthCookies(res, rotated);
  const { tokenVersion: _version, ...publicUser } = rotated;
  res.json({ user: publicUser });
}));

router.post('/logout', asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.cookies?.accessToken;
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await incrementTokenVersion(payload.sub);
    } catch {
      // Cleanup is best-effort; clearing cookies always happens.
    }
  }
  clearAuthCookies(res);
  res.json({ message: 'Signed out.' });
}));

// Public session probe: returns { user: null } for anonymous visitors (no 401 noise).
router.get('/session', optionalAuth, asyncHandler(async (req, res) => {
  const user = req.user
    ? await prisma.user.findUnique({ where: { id: req.user.id }, select: userSelect })
    : null;
  res.json({ user });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: userSelect });
  res.json({ user });
}));

router.patch('/me', requireAuth, validate(profileSchema), asyncHandler(async (req, res) => {
  const user = await updateProfile(req.user.id, req.body, req.user);
  if (req.body.newPassword) {
    setAuthCookies(res, await getUserById(user.id));
  }
  res.json({ user, message: 'Profile updated.' });
}));

export default router;
