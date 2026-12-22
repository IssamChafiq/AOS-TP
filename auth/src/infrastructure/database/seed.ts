import { Argon2PasswordHasher } from '../../contexts/auth/infrastructure/argon2-password-hasher.js';
import { getPrismaClient } from './client.js';

/**
 * Seed : crée (ou met à jour) le compte admin par défaut.
 * Peut être relancé sans problème (upsert).
 */
async function main() {
  const prisma = getPrismaClient();
  const hasher = new Argon2PasswordHasher();
  const email = 'admin@polyvian.fr';
  const passwordHash = await hasher.hash('admin1234');

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'admin' },
    create: { email, passwordHash, role: 'admin' },
  });
  console.log(`[auth/seed] Admin prêt : ${email}`);
}

main()
  .catch((err) => {
    console.error('[auth/seed] Erreur lors du seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await getPrismaClient().$disconnect();
  });
