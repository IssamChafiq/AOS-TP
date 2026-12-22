/**
 * Domaine métier : une unité militaire du catalogue
 */

export const CATEGORIES = ['infanterie', 'blinde', 'aviation', 'soutien'] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Unit {
  id: string;
  name: string;
  category: Category;
  attack: number;
  // Prix en pièces d'or (entier)
  price: number;
  description: string;
}

export interface UnitQuery {
  page?: number;
  pageSize?: number;
  sort?: 'name' | 'price' | 'attack';
  category?: Category;
  q?: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
