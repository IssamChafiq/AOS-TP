import { config } from './config.js';
import { buildApp } from './app.js';
import { PrismaPaymentRepository } from './contexts/payment/infrastructure/prisma-payment.repository.js';
import { CreatePayment } from './contexts/payment/use-cases/create-payment.js';
import { GetPayment } from './contexts/payment/use-cases/get-payment.js';
import { ListPayments } from './contexts/payment/use-cases/list-payments.js';
import { setupDocs } from './infrastructure/http/docs.js';
import { logger } from './infrastructure/logger.js';
import { getPrismaClient } from './infrastructure/database/client.js';
import { RedisEventPublisher } from './infrastructure/events/redis-publisher.js';

async function bootstrap() {
  // Base PostgreSQL et bus d'événements Redis
  const prisma = getPrismaClient();
  const repo = new PrismaPaymentRepository(prisma);
  const events = new RedisEventPublisher(config.REDIS_URL, config.EVENTS_STREAM);
  await events.connect();

  const useCases = {
    createPayment: new CreatePayment(repo, events),
    getPayment: new GetPayment(repo),
    listPayments: new ListPayments(repo),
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
    logger.info(`Service payment à l'écoute sur le port ${config.PORT}`);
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
