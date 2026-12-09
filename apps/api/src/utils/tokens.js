import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from './errors.js';

export const signAccessToken = (user) =>
  jwt.sign({ role: user.role, tokenVersion: user.tokenVersion }, env.jwtAccessSecret, {
    subject: user.id,
    expiresIn: env.accessTtl,
  });

export const signRefreshToken = (user) =>
  jwt.sign({ tokenVersion: user.tokenVersion }, env.jwtRefreshSecret, {
    subject: user.id,
    expiresIn: `${env.refreshTtlDays}d`,
  });

const verify = (token, secret) => {
  try {
    return jwt.verify(token, secret);
  } catch {
    throw unauthorized('Your session is invalid or has expired. Please sign in again.');
  }
};

export const verifyAccessToken = (token) => verify(token, env.jwtAccessSecret);
export const verifyRefreshToken = (token) => verify(token, env.jwtRefreshSecret);

const cookieBase = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
};

export const setAuthCookies = (res, user) => {
  res.cookie('accessToken', signAccessToken(user), {
    ...cookieBase,
    maxAge: ms(env.accessTtl),
  });
  res.cookie('refreshToken', signRefreshToken(user), {
    ...cookieBase,
    maxAge: env.refreshTtlDays * 24 * 60 * 60 * 1000,
  });
};

export const clearAuthCookies = (res) => {
  res.clearCookie('accessToken', cookieBase);
  res.clearCookie('refreshToken', cookieBase);
};

function ms(ttl) {
  const match = /^(\d+)([smhd])$/.exec(ttl);
  if (!match) return 15 * 60 * 1000;
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return Number(match[1]) * multipliers[match[2]];
}
