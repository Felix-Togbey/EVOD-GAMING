import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db/client.js';
import { optionalAuth, requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { contactSchema, idParam, messageStatusSchema } from '../validators/schemas.js';

const router = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many messages. Please try again in 15 minutes.' },
});

router.post('/', optionalAuth, contactLimiter, validate(contactSchema), asyncHandler(async (req, res) => {
  const message = await prisma.contactMessage.create({
    data: {
      ...req.body,
      userId: req.user?.id || null,
    },
  });
  res.status(201).json({ message: 'Your message has been sent. Thanks for reaching out!', id: message.id });
}));

router.get('/', requireAuth, requireAdmin, asyncHandler(async (_req, res) => {
  const messages = await prisma.contactMessage.findMany({
    include: { user: { select: { username: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ messages });
}));

router.patch('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), validate(messageStatusSchema), asyncHandler(async (req, res) => {
  const message = await prisma.contactMessage.update({
    where: { id: req.params.id },
    data: { status: req.body.status },
  });
  res.json({ message });
}));

router.delete('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), asyncHandler(async (req, res) => {
  await prisma.contactMessage.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

export default router;
