import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.ts';

// Prisma 7 uses JS driver adapters: SQLite locally, node-postgres in production.
const adapter = env.databaseUrl.startsWith('postgres')
  ? new PrismaPg({ connectionString: env.databaseUrl })
  : new PrismaBetterSqlite3({ url: env.databaseUrl });

export const prisma = new PrismaClient({
  adapter,
  log: env.isProd ? ['error'] : ['error', 'warn'],
});
