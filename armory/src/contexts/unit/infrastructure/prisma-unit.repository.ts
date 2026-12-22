import type { PrismaClient } from '@prisma/client';
import type { Category, Page, Unit, UnitQuery } from '../domain/unit.js';
import type { UnitRepository } from '../domain/unit.repository.js';

interface UnitRow {
  id: string;
  name: string;
  category: string;
  attack: number;
  price: number;
  description: string;
}

function toUnit(row: UnitRow): Unit {
  return {
    id: row.id,
    name: row.name,
    category: row.category as Category,
    attack: row.attack,
    price: row.price,
    description: row.description,
  };
}

/**
 * Repository des unités avec Prisma (PostgreSQL).
 */
export class PrismaUnitRepository implements UnitRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Unit | null> {
    const row = await this.prisma.unit.findUnique({ where: { id } });
    return row ? toUnit(row) : null;
  }

  async findPage(query: UnitQuery = {}): Promise<Page<Unit>> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.max(1, query.pageSize ?? 20);

    const where = {
      ...(query.q ? { name: { contains: query.q, mode: 'insensitive' as const } } : {}),
      ...(query.category ? { category: query.category } : {}),
    };
    const sort = query.sort ?? 'name';

    const [rows, total] = await Promise.all([
      this.prisma.unit.findMany({
        where,
        orderBy: { [sort]: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.unit.count({ where }),
    ]);

    return { items: rows.map(toUnit), total, page, pageSize };
  }
}
