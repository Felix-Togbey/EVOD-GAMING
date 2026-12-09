import { Router } from 'express';
import { prisma } from '../db/client.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { contains, pagination, toSlug } from '../utils/query.js';
import { gameListSchema, gameSchema, idParam, slugParam } from '../validators/schemas.js';

const router = Router();

router.get('/', validate(gameListSchema, 'query'), asyncHandler(async (req, res) => {
  const { search, genre, sort, ...page } = req.query;
  const where = {};
  if (search) {
    where.OR = [{ name: contains(search) }, { description: contains(search) }, { genre: contains(search) }];
  }
  if (genre && genre.toLowerCase() !== 'all') where.genre = genre;

  const orderBy = sort === 'az' ? { name: 'asc' } : sort === 'za' ? { name: 'desc' } : { createdAt: 'desc' };
  const [items, total] = await prisma.$transaction([
    prisma.game.findMany({ where, orderBy, ...pagination(page) }),
    prisma.game.count({ where }),
  ]);
  res.json({ items, total, ...pagination(page) });
}));

router.get('/:slug', validate(slugParam, 'params'), asyncHandler(async (req, res) => {
  const game = await prisma.game.findUnique({ where: { slug: req.params.slug } });
  if (!game) {
    return res.status(404).json({ error: 'Game not found.' });
  }
  res.json({ game });
}));

router.post('/', requireAuth, requireAdmin, validate(gameSchema), asyncHandler(async (req, res) => {
  const data = { ...req.body, slug: req.body.slug || toSlug(req.body.name) };
  const game = await prisma.game.create({ data });
  res.status(201).json({ game });
}));

router.patch('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), validate(gameSchema.partial()), asyncHandler(async (req, res) => {
  const game = await prisma.game.update({ where: { id: req.params.id }, data: req.body });
  res.json({ game });
}));

router.delete('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), asyncHandler(async (req, res) => {
  await prisma.game.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

export default router;
