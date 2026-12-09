import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './db/client.js';

const server = app.listen(env.port, () => {
  console.log(`EVOD API listening on http://localhost:${env.port} (${env.nodeEnv})`);
});

const shutdown = async () => {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
