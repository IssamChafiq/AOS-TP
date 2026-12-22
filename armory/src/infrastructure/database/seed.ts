import { getPrismaClient } from './client.js';

const units = [
  { name: 'Fantassin', category: 'infanterie', attack: 5, price: 50, description: 'Soldat de base, peu cher et facile à recruter.' },
  { name: "Tireur d'élite", category: 'infanterie', attack: 12, price: 120, description: 'Tireur précis qui touche sa cible de loin.' },
  { name: 'Mitrailleur', category: 'infanterie', attack: 15, price: 150, description: 'Soldat armé d\'une mitrailleuse pour arroser l\'ennemi.' },
  { name: 'Médecin de terrain', category: 'soutien', attack: 3, price: 80, description: 'Soigne les troupes pendant le combat.' },
  { name: 'Jeep', category: 'blinde', attack: 20, price: 300, description: 'Véhicule rapide et léger avec une arme montée.' },
  { name: 'Char léger', category: 'blinde', attack: 45, price: 700, description: 'Char mobile avec un blindage moyen.' },
  { name: 'Char lourd', category: 'blinde', attack: 80, price: 1300, description: 'Char très solide avec un gros canon.' },
  { name: 'Artillerie', category: 'soutien', attack: 60, price: 1000, description: 'Canon longue portée qui frappe derrière les lignes.' },
  { name: 'Hélicoptère', category: 'aviation', attack: 70, price: 1200, description: 'Appareil volant armé de missiles.' },
  { name: 'Drone de reconnaissance', category: 'aviation', attack: 10, price: 200, description: 'Petit drone qui observe le terrain.' },
];

async function main() {
  const prisma = getPrismaClient();
  for (const u of units) {
    // Upsert par nom : on peut relancer le seed sans doublons
    await prisma.unit.upsert({ where: { name: u.name }, update: u, create: u });
    console.log(`[armory/seed] Unité prête : ${u.name}`);
  }
}

main()
  .catch((err) => {
    console.error('[armory/seed] Erreur lors du seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await getPrismaClient().$disconnect();
  });
