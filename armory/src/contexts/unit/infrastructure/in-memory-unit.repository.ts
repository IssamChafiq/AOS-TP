import type { Page, Unit, UnitQuery } from '../domain/unit.js';
import type { UnitRepository } from '../domain/unit.repository.js';

/**
 * Repository en mémoire, utilisé dans les tests.
 */
export class InMemoryUnitRepository implements UnitRepository {
  private readonly units = new Map<string, Unit>();

  constructor(initialData: Unit[] = []) {
    for (const u of initialData) {
      this.units.set(u.id, { ...u });
    }
  }

  async findById(id: string): Promise<Unit | null> {
    const unit = this.units.get(id);
    return unit ? { ...unit } : null;
  }

  async findPage(query: UnitQuery = {}): Promise<Page<Unit>> {
    let list = Array.from(this.units.values());

    if (query.category) {
      list = list.filter((u) => u.category === query.category);
    }
    if (query.q) {
      const q = query.q.toLowerCase();
      list = list.filter((u) => u.name.toLowerCase().includes(q));
    }

    const sort = query.sort ?? 'name';
    list.sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name) : a[sort] - b[sort]
    );

    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.max(1, query.pageSize ?? 20);
    const skip = (page - 1) * pageSize;
    return {
      items: list.slice(skip, skip + pageSize).map((u) => ({ ...u })),
      total: list.length,
      page,
      pageSize,
    };
  }
}
