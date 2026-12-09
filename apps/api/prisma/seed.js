import 'dotenv/config';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.ts';

const databaseUrl = process.env.DATABASE_URL || 'file:./dev.db';
const adapter = databaseUrl.startsWith('postgres')
  ? new PrismaPg({ connectionString: databaseUrl })
  : new PrismaBetterSqlite3({ url: databaseUrl });

const prisma = new PrismaClient({ adapter });

const games = [
  {
    slug: 'valorant',
    name: 'Valorant',
    description: 'A tactical 5v5 competitive first-person shooter.',
    genre: 'FPS',
    imageUrl: '/images/valorant.jpg',
  },
  {
    slug: 'minecraft',
    name: 'Minecraft',
    description: 'Build, explore, and create your own world.',
    genre: 'Sandbox',
    imageUrl: '/images/minecraft.jpg',
  },
  {
    slug: 'apex-legends',
    name: 'Apex Legends',
    description: 'A fast-paced battle royale where squads choose unique Legends and fight to be the last team standing.',
    genre: 'FPS',
    imageUrl: '/images/apexl.jpg',
  },
  {
    slug: 'gta-v',
    name: 'Grand Theft Auto V',
    description: 'Explore an open world full of action and adventure.',
    genre: 'Action',
    imageUrl: '/images/gta.png',
  },
  {
    slug: 'ea-sports-fc-26',
    name: 'EA Sports FC 26',
    description: 'Experience football with your favorite teams and players.',
    genre: 'Sports',
    imageUrl: '/images/fc26.jpg',
  },
  {
    slug: 'nba-2k26',
    name: 'NBA 2K26',
    description: 'Compete in realistic basketball matches, build teams, and experience professional basketball.',
    genre: 'Sports',
    imageUrl: '/images/nba2k.jpg',
  },
];

const news = [
  {
    slug: 'first-major-community-tournament',
    title: 'EVOD Gaming Announces Its First Major Community Tournament',
    summary: 'EVOD Gaming is preparing its first major online tournament, bringing players together to compete, build teams, and prove their skills.',
    category: 'community',
    imageUrl: '/images/esport.jpg',
    publishedAt: new Date('2026-11-05T09:00:00Z'),
  },
  {
    slug: 'new-fps-competitive-mode',
    title: 'New FPS Update Introduces Competitive Game Mode',
    summary: 'A new competitive mode introduces fresh maps, improved matchmaking, and exciting challenges for FPS fans.',
    category: 'updates',
    imageUrl: '/images/fps.jpg',
    publishedAt: new Date('2026-11-03T09:00:00Z'),
  },
  {
    slug: 'team-solarius-wins-cup',
    title: 'Team Solarius Wins the International Gaming Cup',
    summary: 'Team Solarius surprises fans after defeating several top-ranked teams in an intense international competition.',
    category: 'esports',
    imageUrl: '/images/celeb.jpg',
    publishedAt: new Date('2026-10-09T09:00:00Z'),
  },
  {
    slug: 'sandbox-game-expansion',
    title: 'Popular Sandbox Game Reveals Its Biggest Expansion Yet',
    summary: 'Players can explore new environments, discover hidden locations, and unlock new crafting possibilities in the upcoming expansion.',
    category: 'gaming',
    imageUrl: '/images/new-dimension.jpeg',
    publishedAt: new Date('2026-10-25T09:00:00Z'),
  },
];

const events = [
  {
    slug: 'valorant-championship',
    title: 'EVOD Valorant Championship',
    description: 'Gather your teammates and compete against other players in an exciting 5v5 Valorant tournament.',
    category: 'FPS Tournament',
    imageUrl: '/images/valchamp.jpg',
    eventDate: new Date('2026-12-15T18:00:00Z'),
    time: '6:00 PM',
    game: 'Valorant',
  },
  {
    slug: 'minecraft-build-challenge',
    title: 'Minecraft Build Challenge',
    description: 'Show your creativity by building impressive structures and competing with other Minecraft enthusiasts.',
    category: 'Creative Challenge',
    imageUrl: '/images/buildcomp.jpg',
    eventDate: new Date('2026-12-22T15:00:00Z'),
    time: '3:00 PM',
    game: 'Minecraft',
  },
  {
    slug: 'fc26-tournament',
    title: 'EVOD FC 26 Tournament',
    description: 'Choose your favorite football team and compete against other players to become the EVOD FC 26 champion.',
    category: 'Sports Tournament',
    imageUrl: '/images/fctourn.jpg',
    eventDate: new Date('2026-12-26T17:00:00Z'),
    time: '5:00 PM',
    game: 'EA Sports FC 26',
  },
];

async function main() {
  for (const game of games) {
    await prisma.game.upsert({ where: { slug: game.slug }, update: game, create: game });
  }
  for (const article of news) {
    await prisma.news.upsert({ where: { slug: article.slug }, update: article, create: article });
  }
  for (const event of events) {
    await prisma.event.upsert({ where: { slug: event.slug }, update: event, create: event });
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@evodgaming.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
  const demoEmail = process.env.DEMO_EMAIL || 'member@evodgaming.com';
  const demoPassword = process.env.DEMO_PASSWORD || 'Member123!';

  const accounts = [
    { username: 'evod_admin', email: adminEmail, password: adminPassword, role: 'ADMIN', interests: 'competitive,development' },
  ];

  // The demo member is local-only by default (SEED_DEMO=false is set on Render).
  if (process.env.SEED_DEMO !== 'false') {
    accounts.push({ username: 'demo_member', email: demoEmail, password: demoPassword, role: 'MEMBER', interests: 'casual,streaming' });
  }

  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {
        username: account.username,
        passwordHash,
        role: account.role,
        interests: account.interests,
        favoriteGame: account.favoriteGame ?? null,
      },
      create: {
        username: account.username,
        email: account.email,
        passwordHash,
        role: account.role,
        interests: account.interests,
        favoriteGame: account.favoriteGame ?? 'valorant',
      },
    });
  }

  console.log(`Seed complete: ${games.length} games, ${news.length} news articles, ${events.length} events, ${accounts.length} users.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
