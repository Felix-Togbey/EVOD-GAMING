import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 reads the connection string from this config file instead of the schema.
// The CLI --schema flag still selects which provider/schema to generate from.
export default defineConfig({
  schema: process.env.PRISMA_SCHEMA || 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL || 'file:./dev.db',
  },
});
