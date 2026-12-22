import { defineConfig, env } from 'prisma/config';

try {
  process.loadEnvFile('.env');
} catch {
  // Pas de fichier .env requis en conteneur Docker
}

export default defineConfig({
  schema: 'src/infrastructure/database/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
  },
});
