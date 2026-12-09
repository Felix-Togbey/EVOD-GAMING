import { Router } from 'express';
import { prisma } from '../db/client.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async.js';
import { gameIdParam } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);

router.get('/', asyncHandler(async (req, res) => {
  const favorites = await prisma.favorite.findMany({
    where: { userId: req.user.id },
    select: { createdAt: true, game: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    gameIds: favorites.map((favorite) => favorite.game.id),
    games: favorites.map((favorite) => favorite.game),
  });
}));

router.post('/:gameId', validate(gameIdParam, 'params'), asyncHandler(async (req, res) => {
  const game = await prisma.game.findUnique({ where: { id: req.params.gameId }, select: { id: true } });
  if (!game) return res.status(404).json({ error: 'Game not found.' });

  await prisma.favorite.upsert({
    where: { userId_gameId: { userId: req.user.id, gameId: game.id } },
    update: {},
    create: { userId: req.user.id, gameId: game.id },
  });
  res.status(201).json({ gameId: game.id, favorited: true });
}));

router.delete('/:gameId', validate(gameIdParam, 'params'), asyncHandler(async (req, res) => {
  await prisma.favorite.deleteMany({ where: { userId: req.user.id, gameId: req.params.gameId } });
  res.json({ gameId: req.params.gameId, favorited: false });
}));

export default router;
