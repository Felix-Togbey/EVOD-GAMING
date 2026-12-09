import { env } from '../config/env.js';

// SQLite's LIKE is case-insensitive for ASCII; PostgreSQL needs Prisma's explicit mode.
export const contains = (value) => ({
  contains: String(value).toLowerCase(),
  ...(env.databaseUrl.startsWith('postgres') ? { mode: 'insensitive' } : {}),
});

export const pagination = (query) => ({
  take: query.limit || 50,
  skip: query.offset || 0,
});

export const toSlug = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
