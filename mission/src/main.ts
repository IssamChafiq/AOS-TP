import { config } from './config.js';
import { buildApp } from './app.js';
import { HttpInventoryGateway } from './contexts/mission/infrastructure/http-inventory-gateway.js';
import { LlmNarrator } from './contexts/mission/infrastructure/llm-narrator.js';
import { PrismaGameData } from './contexts/mission/infrastructure/prisma-game.data.js';
import { TemplateNarrator } from './contexts/mission/infrastructure/template-narrator.js';
import { CreateMission } from './contexts/mission/use-cases/create-mission.js';
import { GetMission, ListMissions } from './contexts/mission/use-cases/missions.js';
import { EndTurn, GetPlayer } from './contexts/mission/use-cases/player.js';
import { GetTerritory, ListTerritories } from './contexts/mission/use-cases/territories.js';
import { getPrismaClient } from './infrastructure/database/client.js';
import { RedisEventPublisher } from './infrastructure/events/redis-publisher.js';
import { setupDocs } from './infrastructure/http/docs.js';
import { logger } from './infrastructure/logger.js';

async function bootstrap() {
  const prisma = getPrismaClient();
  // Une seule classe Prisma pour les dépôts et le store transactionnel
  const data = new PrismaGameData(prisma);

  const events = new RedisEventPublisher(config.REDIS_URL, config.EVENTS_STREAM);
  await events.connect();

  const inventory = new HttpInventoryGateway({
    baseUrl: config.INVENTORY_URL,
    timeoutMs: config.HTTP_TIMEOUT_MS,
    retries: config.HTTP_RETRIES,
  });
  // Le conseiller LLM n'est utilisé que si l'URL et la clé sont données
  const narrator =
    config.ADVISOR_URL && config.ADVISOR_API_KEY
      ? new LlmNarrator({
          url: config.ADVISOR_URL,
          apiKey: config.ADVISOR_API_KEY,
          model: config.ADVISOR_MODEL,
          timeoutMs: config.ADVISOR_TIMEOUT_MS,
        })
      : new TemplateNarrator();
  logger.info(`Rapports de bataille : ${narrator instanceof LlmNarrator ? 'conseiller LLM' : 'texte par défaut'}`);
  const now = () => new Date();
  const rules = {
    attacksPerTurn: config.ATTACKS_PER_TURN,
    baseIncome: config.BASE_INCOME,
    turnMinSeconds: config.TURN_MIN_SECONDS,
  };

  const app = buildApp({
    useCases: {
      listTerritories: new ListTerritories(data),
      getTerritory: new GetTerritory(data),
      createMission: new CreateMission(data, data, data, inventory, events, Math.random, config.ATTACKS_PER_TURN, narrator),
      listMissions: new ListMissions(data),
      getMission: new GetMission(data),
      getPlayer: new GetPlayer(data, data, rules),
      endTurn: new EndTurn(data, data, data, events, rules),
    },
    jwtSecret: config.JWT_SECRET,
    jwtIssuer: config.JWT_ISSUER,
    corsOrigins: config.CORS_ORIGINS,
    now,
    checkReady: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });
  await setupDocs(app);

  const server = app.listen(config.PORT, () => {
    logger.info(`Service mission à l'écoute sur le port ${config.PORT}`);
  });

  // Arrêt propre : on ferme le serveur puis Redis et la base
  const shutdown = (signal: string) => {
    logger.info(`${signal} reçu, arrêt en cours`);
    setTimeout(() => process.exit(1), 10_000).unref();
    server.close(async () => {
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
