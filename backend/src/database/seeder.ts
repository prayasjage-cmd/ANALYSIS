import { MAP_CATALOG } from '@bgmi/shared';
import type { DatabaseConnection } from './types.js';

export interface SeedResult {
  readonly mapsSeeded: number;
  readonly totalMaps: number;
}

/**
 * Idempotently seeds ONLY the canonical 9-map catalog from @bgmi/shared.
 * Never inserts fictional tournaments, teams, players, or match results.
 */
export function seedCanonicalMaps(conn: DatabaseConnection): SeedResult {
  const now = new Date().toISOString();

  return conn.transaction(() => {
    let mapsSeeded = 0;

    for (const entry of MAP_CATALOG) {
      const result = conn.run(
        `INSERT INTO maps (id, slug, display_name, sort_order, is_custom, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           slug = excluded.slug,
           display_name = excluded.display_name,
           sort_order = excluded.sort_order,
           is_custom = excluded.is_custom,
           updated_at = excluded.updated_at
         WHERE
           maps.slug != excluded.slug
           OR maps.display_name != excluded.display_name
           OR maps.sort_order != excluded.sort_order
           OR maps.is_custom != excluded.is_custom`,
        [entry.id, entry.id, entry.name, entry.sortOrder, entry.isCustom ? 1 : 0, now, now],
      );
      mapsSeeded += result.changes;
    }

    const countRow = conn.get<{ count: number }>('SELECT COUNT(*) AS count FROM maps');
    return {
      mapsSeeded,
      totalMaps: countRow?.count ?? 0,
    };
  });
}
