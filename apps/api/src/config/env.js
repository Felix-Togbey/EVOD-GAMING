import 'dotenv/config';

const number = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: number(process.env.PORT, 4000),
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me',
  accessTtl: process.env.ACCESS_TOKEN_TTL || '15m',
  refreshTtlDays: number(process.env.REFRESH_TOKEN_TTL_DAYS, 7),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
};

if (env.isProd && (env.jwtAccessSecret.includes('change-me') || env.jwtRefreshSecret.includes('change-me'))) {
  throw new Error('Set strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET before running in production.');
}
