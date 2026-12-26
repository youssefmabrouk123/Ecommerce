import { randomInt } from 'node:crypto';
import type { KitId } from '@/engine/kits';
import { isThemeId, unpackGrid, type ThemeId } from '@/engine/mosaic';
import { ALPHABET, checkCharacter, cleanCode, CODE_LENGTH, isWellFormed } from '@/shared/code';
import type { Batch, CodeRow, Progress, Project, Workshop } from '@/shared/types';
import { database, now } from './db';
import { AppError } from './errors';

export function newCode(): string {
  let body = '';
  while (body.length < CODE_LENGTH - 1) body += ALPHABET[randomInt(ALPHABET.length)];
  return body + checkCharacter(body);
}

export function createBatch(kit: KitId, quantity: number, label: string): { id: number; codes: string[] } {
  const db = database();
  return db.transaction(() => {
    const id = Number(
      db.prepare('INSERT INTO batches (kit, label, created_at) VALUES (?, ?, ?)').run(kit, label, now()).lastInsertRowid,
    );
    const add = db.prepare('INSERT OR IGNORE INTO codes (code, batch_id) VALUES (?, ?)');
    const codes: string[] = [];
    while (codes.length < quantity) {
      const code = newCode();
      if (add.run(code, id).changes) codes.push(code);
    }
    return { id, codes };
  })();
}

export function listBatches(): Batch[] {
  return database()
    .prepare(
      `SELECT b.id, b.kit, b.label, b.created_at AS createdAt, COUNT(c.code) AS total,
              COALESCE(SUM(c.status = 'active'), 0) AS used
         FROM batches b LEFT JOIN codes c ON c.batch_id = b.id
        GROUP BY b.id ORDER BY b.id DESC`,
    )
    .all() as Batch[];
}

export function listCodes(filter: { batch?: number; search?: string }): CodeRow[] {
  const rows = database()
    .prepare(
      `SELECT c.code, b.kit, c.batch_id AS batch, c.status, c.activated_at AS activatedAt,
              c.last_seen_at AS lastSeenAt, c.opens, p.progress
         FROM codes c JOIN batches b ON b.id = c.batch_id LEFT JOIN projects p ON p.code = c.code
        WHERE (:batch IS NULL OR c.batch_id = :batch) AND (:search = '' OR c.code LIKE :search || '%')
        ORDER BY c.batch_id DESC, c.rowid LIMIT 2000`,
    )
    .all({ batch: filter.batch ?? null, search: cleanCode(filter.search ?? '') }) as (Omit<CodeRow, 'doneSections'> & {
    progress: string | null;
  })[];
  return rows.map(({ progress, ...row }) => ({
    ...row,
    doneSections: progress ? (JSON.parse(progress) as Progress).done.length : null,
  }));
}

export function setBlocked(code: string, blocked: boolean) {
  const row = database().prepare('SELECT activated_at FROM codes WHERE code = ?').get(cleanCode(code)) as
    | { activated_at: string | null }
    | undefined;
  if (!row) throw new AppError('Code introuvable.', 404);
  database()
    .prepare('UPDATE codes SET status = ? WHERE code = ?')
    .run(blocked ? 'bloque' : row.activated_at ? 'active' : 'neuf', cleanCode(code));
}

const WRONG = 'Ce code n’existe pas. Vérifiez chaque caractère sur la carte.';

/** Opens the workshop with a kit code. The first opening activates it. */
export function openWorkshop(input: string): Workshop {
  const code = cleanCode(input);
  if (!isWellFormed(code)) throw new AppError(WRONG, 404);
  const db = database();
  const row = db
    .prepare('SELECT c.status, b.kit FROM codes c JOIN batches b ON b.id = c.batch_id WHERE c.code = ?')
    .get(code) as { status: string; kit: KitId } | undefined;
  if (!row) throw new AppError(WRONG, 404);
  if (row.status === 'bloque') throw new AppError('Ce code a été bloqué. Écrivez-nous, nous réglons ça.', 403);
  db.prepare(
    `UPDATE codes SET status = 'active', activated_at = COALESCE(activated_at, :at), last_seen_at = :at, opens = opens + 1
      WHERE code = :code`,
  ).run({ at: now(), code });
  return { code, kit: row.kit, project: readProject(code) };
}

/** Same as above for a device that already opened the workshop: doesn't count as a new opening. */
export function resumeWorkshop(code: string): Workshop | null {
  const row = database()
    .prepare(`SELECT b.kit FROM codes c JOIN batches b ON b.id = c.batch_id WHERE c.code = ? AND c.status = 'active'`)
    .get(code) as { kit: KitId } | undefined;
  return row ? { code, kit: row.kit, project: readProject(code) } : null;
}

export function readProject(code: string): Project | null {
  const row = database()
    .prepare('SELECT theme, grid, progress, updated_at AS updatedAt FROM projects WHERE code = ?')
    .get(code) as { theme: string; grid: string; progress: string; updatedAt: string } | undefined;
  if (!row || !isThemeId(row.theme)) return null;
  return { theme: row.theme, grid: row.grid, progress: JSON.parse(row.progress) as Progress, updatedAt: row.updatedAt };
}

/**
 * Saves the mosaic and the progress. Several people can build together with one
 * code: finished sections add up, unless the picture itself has changed.
 */
export function saveProject(
  code: string,
  project: { theme: ThemeId; grid: string; progress: Progress; undone: number[] },
): Project {
  if (!unpackGrid(project.grid)) throw new AppError('Le portrait envoyé est illisible.');
  const db = database();
  return db.transaction(() => {
    const before = readProject(code);
    const progress = { ...project.progress };
    if (before && before.grid === project.grid) {
      const all = new Set([...before.progress.done, ...progress.done]);
      for (const section of project.undone) all.delete(section);
      progress.done = [...all].sort((a, b) => a - b);
      progress.seconds = Math.max(before.progress.seconds, progress.seconds);
    }
    const updatedAt = now();
    db.prepare(
      `INSERT INTO projects (code, theme, grid, progress, updated_at) VALUES (:code, :theme, :grid, :progress, :at)
       ON CONFLICT (code) DO UPDATE SET theme = :theme, grid = :grid, progress = :progress, updated_at = :at`,
    ).run({ code, theme: project.theme, grid: project.grid, progress: JSON.stringify(progress), at: updatedAt });
    return { theme: project.theme, grid: project.grid, progress, updatedAt };
  })();
}
