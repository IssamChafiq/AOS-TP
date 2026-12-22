import { config } from './config.js';
import { buildApp } from './app.js';
import { HttpArmoryCatalog } from './contexts/inventory/infrastructure/http-armory-catalog.js';
import { HttpPaymentGateway } from './contexts/inventory/infrastructure/http-payment-gateway.js';
import { PrismaShopStore } from './contexts/inventory/infrastructure/prisma-shop.store.js';
import { CheckoutOrder } from './contexts/inventory/use-cases/checkout-order.js';
import { EventHandlers } from './contexts/inventory/use-cases/event-handlers.js';
import { RedisEventConsumer } from './infrastructure/events/redis-consumer.js';
import { RedisEventPublisher } from './infrastructure/events/redis-publisher.js';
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
  const store = new PrismaShopStore(prisma);

  // Bus d'événements : publication (order.*) et consommation (cart, mission, turn)
  const events = new RedisEventPublisher(config.REDIS_URL, config.EVENTS_STREAM);
  await events.connect();
  const http = { timeoutMs: config.HTTP_TIMEOUT_MS, retries: config.HTTP_RETRIES };
  const checkoutOrder = new CheckoutOrder(
    orders,
    inventory,
    store,
    new HttpArmoryCatalog({ baseUrl: config.ARMORY_URL, ...http }),
    new HttpPaymentGateway({
      baseUrl: config.PAYMENT_URL,
      jwtSecret: config.JWT_SECRET,
      jwtIssuer: config.JWT_ISSUER,
      ...http,
    }),
    events,
    config.STARTING_GOLD
  );
  const handlers = new EventHandlers(checkoutOrder, store, config.STARTING_GOLD);
  const consumer = new RedisEventConsumer(
    config.REDIS_URL,
    config.EVENTS_STREAM,
    'inventory',
    (envelope) => handlers.handle(envelope)
  );
  await consumer.start();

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

  // Arrêt propre : on ferme le serveur puis le consumer, Redis et la base
  const shutdown = (signal: string) => {
    logger.info(`${signal} reçu, arrêt en cours`);
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
      await consumer.stop();
      await events.close();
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
