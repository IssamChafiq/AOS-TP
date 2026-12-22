import { config } from './config.js';
import { buildApp } from './app.js';
import { PrismaUnitRepository } from './contexts/unit/infrastructure/prisma-unit.repository.js';
import { GetUnit } from './contexts/unit/use-cases/get-unit.js';
import { ListUnits } from './contexts/unit/use-cases/list-units.js';
import { getPrismaClient } from './infrastructure/database/client.js';
import { setupDocs } from './infrastructure/http/docs.js';
import { logger } from './infrastructure/logger.js';

async function bootstrap() {
  // Repository Prisma (PostgreSQL)
  const prisma = getPrismaClient();
  const repository = new PrismaUnitRepository(prisma);

  const app = buildApp({
    useCases: {
      getUnit: new GetUnit(repository),
      listUnits: new ListUnits(repository),
    },
    corsOrigins: config.CORS_ORIGINS,
    checkReady: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });
  await setupDocs(app);

  const server = app.listen(config.PORT, () => {
    logger.info(`Service armory à l'écoute sur le port ${config.PORT}`);
  });

  // Arrêt propre : on ferme le serveur puis la base
  const shutdown = (signal: string) => {
    logger.info(`${signal} reçu, arrêt en cours`);
    // Arrêt forcé si ça traîne
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await prisma.$disconnect();
      logger.info('Arrêt terminé');
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Erreur critique au démarrage');
  process.exit(1);
});
