import { config } from './config.js';
import { buildApp } from './app.js';
import { HttpArmoryCatalog } from './contexts/cart/infrastructure/http-armory-catalog.js';
import { PrismaCartRepository } from './contexts/cart/infrastructure/prisma-cart.repository.js';
import { AddItem } from './contexts/cart/use-cases/add-item.js';
import { Checkout } from './contexts/cart/use-cases/checkout.js';
import { GetCart } from './contexts/cart/use-cases/get-cart.js';
import { RemoveItem } from './contexts/cart/use-cases/remove-item.js';
import { setupDocs } from './infrastructure/http/docs.js';
import { logger } from './infrastructure/logger.js';
import { getPrismaClient } from './infrastructure/database/client.js';
import { RedisEventPublisher } from './infrastructure/events/redis-publisher.js';

async function bootstrap() {
  // Base PostgreSQL et bus d'événements Redis
  const prisma = getPrismaClient();
  const repo = new PrismaCartRepository(prisma);
  const events = new RedisEventPublisher(config.REDIS_URL, config.EVENTS_STREAM);
  await events.connect();
  const catalog = new HttpArmoryCatalog({
    baseUrl: config.ARMORY_URL,
    timeoutMs: config.HTTP_TIMEOUT_MS,
    retries: config.HTTP_RETRIES,
  });

  const useCases = {
    getCart: new GetCart(repo),
    addItem: new AddItem(repo, catalog),
    removeItem: new RemoveItem(repo),
    checkout: new Checkout(repo, events),
  };

  const app = buildApp({
    useCases,
    jwtSecret: config.JWT_SECRET,
    jwtIssuer: config.JWT_ISSUER,
    corsOrigins: config.CORS_ORIGINS,
    checkReady: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });
  await setupDocs(app);

  const server = app.listen(config.PORT, () => {
    logger.info(`Service cart à l'écoute sur le port ${config.PORT}`);
  });

  // Arrêt propre : on ferme le serveur puis la base et Redis
  const shutdown = (signal: string) => {
    logger.info(`${signal} reçu, arrêt en cours`);
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await prisma.$disconnect();
      await events.close();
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
