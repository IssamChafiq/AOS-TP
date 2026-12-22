import { config } from './config.js';
import { buildApp } from './app.js';
import { PrismaInventoryRepository } from './contexts/inventory/infrastructure/prisma-inventory.repository.js';
import { PrismaOrderRepository } from './contexts/inventory/infrastructure/prisma-order.repository.js';
import { GetInventory } from './contexts/inventory/use-cases/get-inventory.js';
import { GetOrder, GetOrderSummary, ListOrders } from './contexts/inventory/use-cases/orders.js';
import { setupDocs } from './infrastructure/http/docs.js';
import { logger } from './infrastructure/logger.js';
import { getPrismaClient } from './infrastructure/database/client.js';

async function bootstrap() {
  const prisma = getPrismaClient();
  const orders = new PrismaOrderRepository(prisma);
  const inventory = new PrismaInventoryRepository(prisma);

  const app = buildApp({
    useCases: {
      listOrders: new ListOrders(orders),
      getOrder: new GetOrder(orders),
      getOrderSummary: new GetOrderSummary(orders),
      getInventory: new GetInventory(inventory, config.STARTING_GOLD),
    },
    jwtSecret: config.JWT_SECRET,
    jwtIssuer: config.JWT_ISSUER,
    corsOrigins: config.CORS_ORIGINS,
    checkReady: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });
  await setupDocs(app);

  const server = app.listen(config.PORT, () => {
    logger.info(`Service inventory à l'écoute sur le port ${config.PORT}`);
  });

  // Arrêt propre : on ferme le serveur puis la base
  const shutdown = (signal: string) => {
    logger.info(`${signal} reçu, arrêt en cours`);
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
