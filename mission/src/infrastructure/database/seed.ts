import { getPrismaClient } from './client.js';

// Grille 4x4 : plus on s'éloigne du coin (0,0), plus c'est défendu et rentable
const names = [
  'Colline 304', "Port de Brest", 'Plaine de Beauce', "Forêt d'Argonne",
  'Col du Mont Cenis', 'Vallée de la Somme', 'Plateau de Langres', 'Pointe du Hoc',
  'Marais de Saint-Gond', 'Bois Belleau', 'Fort de Douaumont', 'Côte de Granit',
  'Massif des Vosges', 'Delta du Rhône', 'Lande de Lanvaux', 'Citadelle de Verdun',
];

const territories = names.map((name, i) => {
  const x = i % 4;
  const y = Math.floor(i / 4);
  const d = x + y;
  const defense = 40 + Math.round((560 * d) / 6);
  const income = 20 + Math.round((130 * d) / 6);
  // Id fixe pour pouvoir relancer le seed
  const id = `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
  return { id, name, x, y, defense, income, loot: Math.round(defense / 2) };
});

async function main() {
  const prisma = getPrismaClient();
  for (const t of territories) {
    // Le update ne touche pas à ownerId : les conquêtes sont gardées
    await prisma.territory.upsert({ where: { id: t.id }, update: t, create: { ...t, ownerId: null } });
    console.log(`[mission/seed] Territoire prêt : ${t.name}`);
  }
}

main()
  .catch((err) => {
    console.error('[mission/seed] Erreur lors du seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await getPrismaClient().$disconnect();
  });
