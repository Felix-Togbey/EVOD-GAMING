import { Router } from 'express';
import { prisma } from '../db/client.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { contains, pagination, toSlug } from '../utils/query.js';
import { idParam, newsListSchema, newsSchema, slugParam } from '../validators/schemas.js';
import { notFound } from '../utils/errors.js';

const router = Router();

router.get('/', validate(newsListSchema, 'query'), asyncHandler(async (req, res) => {
  const { search, category, sort, ...page } = req.query;
  const where = {};
  if (search) where.OR = [{ title: contains(search) }, { summary: contains(search) }, { content: contains(search) }];
  if (category && category.toLowerCase() !== 'all') where.category = category;

  const orderBy = sort === 'az' ? { title: 'asc' } : sort === 'za' ? { title: 'desc' } : { publishedAt: 'desc' };
  const [items, total] = await prisma.$transaction([
    prisma.news.findMany({ where, orderBy, ...pagination(page) }),
    prisma.news.count({ where }),
  ]);
  res.json({ items, total, ...pagination(page) });
}));

router.get('/:slug', validate(slugParam, 'params'), asyncHandler(async (req, res) => {
  const article = await prisma.news.findUnique({ where: { slug: req.params.slug } });
  if (!article) throw notFound('News article not found.');
  res.json({ article });
}));

router.post('/', requireAuth, requireAdmin, validate(newsSchema), asyncHandler(async (req, res) => {
  const data = { ...req.body, slug: req.body.slug || toSlug(req.body.title) };
  const article = await prisma.news.create({ data });
  res.status(201).json({ article });
}));

router.patch('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), validate(newsSchema.partial()), asyncHandler(async (req, res) => {
  const article = await prisma.news.update({ where: { id: req.params.id }, data: req.body });
  res.json({ article });
}));

router.delete('/:id', requireAuth, requireAdmin, validate(idParam, 'params'), asyncHandler(async (req, res) => {
  await prisma.news.delete({ where: { id: req.params.id } });
  res.status(204).end();
}));

export default router;
