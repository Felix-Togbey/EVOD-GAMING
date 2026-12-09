import bcrypt from 'bcryptjs';
import { prisma } from '../db/client.js';
import { userSelect } from '../middleware/auth.js';
import { badRequest, conflict, unauthorized } from '../utils/errors.js';

const toInterests = (interests) => (interests || []).join(',');

export async function registerUser(input) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
    select: { email: true, username: true },
  });

  if (existing) {
    throw conflict(
      existing.email === input.email
        ? 'An account with this email already exists.'
        : 'This username is already taken.',
    );
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      username: input.username,
      email: input.email,
      passwordHash,
      favoriteGame: input.favoriteGame || null,
      interests: toInterests(input.interests),
    },
    select: userSelect,
  });

  if (input.event) {
    // Accept the short event names used by the original static site's links.
    const aliases = {
      valorant: 'valorant-championship',
      minecraft: 'minecraft-build-challenge',
      fc26: 'fc26-tournament',
    };
    const eventKey = aliases[input.event] || input.event;
    const event = await prisma.event.findFirst({
      where: { OR: [{ slug: eventKey }, { id: eventKey }] },
      select: { id: true },
    });
    if (event) {
      await prisma.eventRegistration.upsert({
        where: { userId_eventId: { userId: user.id, eventId: event.id } },
        update: {},
        create: { userId: user.id, eventId: event.id },
      });
    }
  }

  return user;
}

export async function loginUser(identifier, plainPassword) {
  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
  });

  if (!user || !(await bcrypt.compare(plainPassword, user.passwordHash))) {
    throw unauthorized('Incorrect email/username or password.');
  }

  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

export async function getUserById(id) {
  return prisma.user.findUnique({ where: { id }, select: { ...userSelect, tokenVersion: true } });
}

export async function incrementTokenVersion(id) {
  return prisma.user.update({ where: { id }, data: { tokenVersion: { increment: 1 } }, select: { id: true } });
}

export async function updateProfile(id, input, currentUser) {
  const data = {};

  if (input.username && input.username !== currentUser.username) {
    const taken = await prisma.user.findUnique({ where: { username: input.username }, select: { id: true } });
    if (taken && taken.id !== id) throw conflict('This username is already taken.');
    data.username = input.username;
  }

  if (input.email && input.email !== currentUser.email) {
    const taken = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
    if (taken && taken.id !== id) throw conflict('An account with this email already exists.');
    data.email = input.email;
  }

  if (input.favoriteGame !== undefined) data.favoriteGame = input.favoriteGame || null;
  if (input.interests !== undefined) data.interests = toInterests(input.interests);

  if (input.newPassword) {
    const matches = await bcrypt.compare(input.currentPassword, currentUser.passwordHash);
    if (!matches) throw badRequest('Your current password is incorrect.');
    data.passwordHash = await bcrypt.hash(input.newPassword, 12);
    data.tokenVersion = { increment: 1 };
  }

  return prisma.user.update({ where: { id }, data, select: userSelect });
}
