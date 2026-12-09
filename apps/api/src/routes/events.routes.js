import { Router } from 'express';
import { prisma } from '../db/client.js';
import { requireAdmin, requireAuth, userSelect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { notFound } from '../utils/errors.js';
import { contains, pagination, toSlug } from '../utils/query.js';
import { eventListSchema, eventSchema, idParam, slugParam } from '../validators/schemas.js';

const router = Router();

const withCount = {
  include: { _count: { select: { registrations: true } } },
};

router.get('/', validate(eventListSchema, 'query'), asyncHandler(async (req, res) => {
  const { search, upcoming, sort, ...page } = req.query;
  const where = {};
  if (search) where.OR = [{ title: contains(search) }, { description: contains(search) }, { game: contains(search) }];
  if (upcoming === 'true') where.eventDate = { gte: new Date() };

  const orderBy = sort === 'az' ? { title: 'asc' } : sort === 'za' ? { title: 'desc' } : { eventDate: 'asc' };
  const [items, total] = await prisma.$transaction([
    prisma.event.findMany({ where, orderBy, ...withCount, ...pagination(page) }),
    prisma.event.count({ where }),
  ]);
  res.json({ items, total, ...pagination(page) });
}));

// Events the signed-in member has registered for.
router.get('/mine', requireAuth, asyncHandler(async (req, res) => {
  const registrations = await prisma.eventRegistration.findMany({
    where: { userId: req.user.id },
    select: { event: { select: { id: true, slug: true, title: true, eventDate: true } } },
    orderBy: { event: { eventDate: 'asc' } },
  });
  res.json({ items: registrations.map((item) => item.event) });
}));

router.get('/:slug', validate(slugParam, 'params'), asyncHandler(async (req, res) => {
  const event = await prisma.event.findUnique({ where: { slug: req.params.slug }, ...withCount });
  if (!event) throw notFound('Event not found.');
  res.json({ event });
}));

router.post('/:slug/register', requireAuth, validate(slugParam, 'params'), asyncHandler(async (req, res) => {
  const event = await prisma.event.findUnique({ where: { slug: req.params.slug }, select: { id: true } });
  if (!event) throw notFound('Event not found.');

  await prisma.eventRegistration.upsert({
    where: { userId_eventId: { userId: req.user.id, eventId: event.id } },
    update: {},
    create: { userId: req.user.id, eventId: event.id },
  });
  res.status(201).json({ message: `You are registered for ${req.params.slug}.` });
}));

router.delete('/:slug/register', requireAuth, validate(slugParam, 'params'), asyncHandler(async (req, res) => {
  const event = await prisma.event.findUnique({ where: { slug: req.params.slug }, select: { id: true } });
  if (!event) throw notFound('Event not found.');
  await prisma.eventRegistration.deleteMany({ where: { userId: req.user.id, eventId: event.id } });
  res.json({ message: 'Registration cancelled.' });
}));

router.post('/', requireAuth, requireAdmin, validate(eventSchema), asyncHandler(async (req, res) => {
  const data = { ...req.body, slug: req.body.slug || toSlug(req.body.title) };
  const event = await prisma.event.create({ data });
  res.status(201).json({ event });
}));

router.patch('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), validate(eventSchema.partial()), asyncHandler(async (req, res) => {
  const event = await prisma.event.update({ where: { id: req.params.id }, data: req.body });
  res.json({ event });
}));

router.delete('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), asyncHandler(async (req, res) => {
  await prisma.event.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

// Registered members for one event (admin only).
router.get('/:slug/participants', requireAuth, requireAdmin, validate(slugParam, 'params'), asyncHandler(async (req, res) => {
  const event = await prisma.event.findUnique({ where: { slug: req.params.slug }, select: { id: true } });
  if (!event) throw notFound('Event not found.');
  const registrations = await prisma.eventRegistration.findMany({
    where: { eventId: event.id },
    select: { createdAt: true, user: { select: userSelect } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ participants: registrations.map((item) => ({ ...item.user, registeredAt: item.createdAt })) });
}));

export default router;
