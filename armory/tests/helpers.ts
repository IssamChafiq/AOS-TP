import type { Unit } from '../src/contexts/unit/domain/unit.js';

// Quelques unités pour les tests
export const sampleUnits: Unit[] = [
  { id: 'u1', name: 'Fantassin', category: 'infanterie', attack: 5, price: 50, description: 'Soldat de base.' },
  { id: 'u2', name: 'Mitrailleur', category: 'infanterie', attack: 15, price: 150, description: 'Arrose l\'ennemi.' },
  { id: 'u3', name: 'Char léger', category: 'blinde', attack: 45, price: 700, description: 'Char mobile.' },
  { id: 'u4', name: 'Hélicoptère', category: 'aviation', attack: 70, price: 1200, description: 'Appareil volant.' },
];
