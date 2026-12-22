import { config } from './config.js';
import { buildApp } from './app.js';
import { Argon2PasswordHasher } from './contexts/auth/infrastructure/argon2-password-hasher.js';
import { JwtTokenIssuer } from './contexts/auth/infrastructure/jwt-token-issuer.js';
import { PrismaUserRepository } from './contexts/auth/infrastructure/prisma-user.repository.js';
import { setupDocs } from './infrastructure/http/docs.js';
import { logger } from './infrastructure/logger.js';
import { getPrismaClient } from './infrastructure/database/client.js';
import { RegisterUser } from './contexts/auth/use-cases/register-user.js';
import { LoginUser } from './contexts/auth/use-cases/login-user.js';
import { GetMe } from './contexts/auth/use-cases/get-me.js';

async function bootstrap() {
  const hasher = new Argon2PasswordHasher();
  const tokens = new JwtTokenIssuer(config.JWT_SECRET, config.JWT_ISSUER);

  // Repository Prisma (PostgreSQL)
  const prisma = getPrismaClient();
  const userRepository = new PrismaUserRepository(prisma);

  // Initialisation des cas d'usage
  const useCases = {
    registerUser: new RegisterUser(userRepository, hasher),
    loginUser: new LoginUser(userRepository, hasher, tokens),
    getMe: new GetMe(userRepository),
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
    logger.info(`Service auth à l'écoute sur le port ${config.PORT}`);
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
