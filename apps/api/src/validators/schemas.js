import { z } from 'zod';

export const username = z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Use letters, numbers and underscores only.');
export const email = z.string().trim().email().max(254);
export const password = z.string().min(8, 'Password must contain at least 8 characters.').max(128);
export const slug = z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use a lowercase URL-friendly slug.');
// Uploaded images arrive as data URLs (max 2 MB file ≈ 2.7 MB base64).
export const imageUrl = z
  .string()
  .trim()
  .max(4_000_000)
  .refine(
    (value) =>
      value === '' ||
      value.startsWith('/') ||
      /^https?:\/\//.test(value) ||
      /^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(value),
    'Upload a PNG, JPEG, GIF or WebP image, or enter an absolute URL / path starting with /.',
  )
  .optional()
  .or(z.literal(''));

export const registerSchema = z
  .object({
    username,
    email,
    password,
    confirmPassword: z.string(),
    favoriteGame: z.string().trim().max(60).optional(),
    interests: z.array(z.string().trim().max(40)).max(10).optional(),
    event: z.string().trim().max(120).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});

export const profileSchema = z
  .object({
    username: username.optional(),
    email: email.optional(),
    favoriteGame: z.string().trim().max(60).optional(),
    interests: z.array(z.string().trim().max(40)).max(10).optional(),
    currentPassword: z.string().optional(),
    newPassword: password.optional(),
  })
  .refine((data) => !data.newPassword || Boolean(data.currentPassword), {
    path: ['currentPassword'],
    message: 'Enter your current password to set a new one.',
  });

const listQuery = z.object({
  search: z.string().trim().max(120).optional(),
  sort: z.enum(['default', 'az', 'za', 'newest']).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const gameListSchema = listQuery.extend({ genre: z.string().trim().max(40).optional() });
export const newsListSchema = listQuery.extend({ category: z.string().trim().max(40).optional() });
export const eventListSchema = listQuery.extend({ upcoming: z.enum(['true', 'false']).optional() });

export const gameSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: slug.optional(),
  description: z.string().trim().min(1).max(1000),
  genre: z.string().trim().min(1).max(40),
  imageUrl,
});

export const newsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: slug.optional(),
  summary: z.string().trim().min(1).max(1000),
  content: z.string().trim().max(10_000).optional(),
  category: z.enum(['community', 'updates', 'esports', 'gaming']),
  imageUrl,
  publishedAt: z.coerce.date().optional(),
});

export const eventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: slug.optional(),
  description: z.string().trim().min(1).max(2000),
  category: z.string().trim().min(1).max(60),
  imageUrl,
  eventDate: z.coerce.date(),
  time: z.string().trim().max(30).optional(),
  game: z.string().trim().max(80).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  subject: z.enum(['support', 'question', 'suggestion', 'partnership']),
  message: z.string().trim().min(5).max(2000),
});

export const messageStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED']),
});

export const slugParam = z.object({ slug: slug });
export const idParam = z.object({ id: z.string().trim().min(1).max(100) });
export const gameIdParam = z.object({ gameId: z.string().trim().min(1).max(100) });
