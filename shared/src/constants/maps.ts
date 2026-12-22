export const MAP_IDS = [
  'erangel',
  'miramar',
  'sanhok',
  'vikendi',
  'nusa',
  'karakin',
  'livik',
  'rondo',
  'custom',
] as const;

export type MapId = (typeof MAP_IDS)[number];

export interface MapCatalogEntry {
  readonly id: MapId;
  readonly name: string;
  readonly sortOrder: number;
  readonly isCustom: boolean;
}

export const MAP_CATALOG: readonly MapCatalogEntry[] = [
  { id: 'erangel', name: 'Erangel', sortOrder: 1, isCustom: false },
  { id: 'miramar', name: 'Miramar', sortOrder: 2, isCustom: false },
  { id: 'sanhok', name: 'Sanhok', sortOrder: 3, isCustom: false },
  { id: 'vikendi', name: 'Vikendi', sortOrder: 4, isCustom: false },
  { id: 'nusa', name: 'Nusa', sortOrder: 5, isCustom: false },
  { id: 'karakin', name: 'Karakin', sortOrder: 6, isCustom: false },
  { id: 'livik', name: 'Livik', sortOrder: 7, isCustom: false },
  { id: 'rondo', name: 'Rondo', sortOrder: 8, isCustom: false },
  { id: 'custom', name: 'Custom', sortOrder: 9, isCustom: true },
] as const;

export function getMapById(id: string): MapCatalogEntry | undefined {
  return MAP_CATALOG.find((entry) => entry.id === id);
}
