import fs from 'node:fs';
import path from 'node:path';
import { SEED_DATABASE } from './seedData';
import { LegacyCareDatabase } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'legacycare-db.json');

function cloneSeed(): LegacyCareDatabase {
  return JSON.parse(JSON.stringify(SEED_DATABASE)) as LegacyCareDatabase;
}

function ensureDbFile(): LegacyCareDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = cloneSeed();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as LegacyCareDatabase;
  } catch {
    const fallback = cloneSeed();
    fs.writeFileSync(DB_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

export function readDb(): LegacyCareDatabase {
  return ensureDbFile();
}

export function writeDb(db: LegacyCareDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

export function mutateDb<T>(
  updater: (db: LegacyCareDatabase) => T
): { db: LegacyCareDatabase; result: T } {
  const db = readDb();
  const result = updater(db);
  writeDb(db);
  return { db, result };
}

export function resetDb(): LegacyCareDatabase {
  const fresh = cloneSeed();
  writeDb(fresh);
  return fresh;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}
