import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SavedMatch, SavedMatchRepository } from '../application/ports.js';

export class SqliteSavedMatches implements SavedMatchRepository {
  private db: DatabaseSync;

  constructor(file: string) {
    mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('CREATE TABLE IF NOT EXISTS saved_matches (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL)');
  }

  save(match: SavedMatch) {
    this.db
      .prepare('INSERT INTO saved_matches (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
      .run(match.id, JSON.stringify(match), match.updatedAt);
  }

  get(id: string) {
    const row = this.db.prepare('SELECT data FROM saved_matches WHERE id = ?').get(id) as { data: string } | undefined;
    return row && (JSON.parse(row.data) as SavedMatch);
  }

  listFor(userId: string) {
    const rows = this.db.prepare('SELECT data FROM saved_matches ORDER BY updated_at DESC').all() as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as SavedMatch).filter((m) => m.players.some((p) => p.id === userId));
  }

  delete(id: string) {
    this.db.prepare('DELETE FROM saved_matches WHERE id = ?').run(id);
  }
}
