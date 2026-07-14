import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredFile {
  buffer: Buffer;
  filename: string;
  createdAt: number;
}

interface FileMeta {
  filename: string;
  expiresAt: number;
  createdAt: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let dataDir = '/data/pdfs';

const pdfPath = (id: string): string => path.join(dataDir, `${id}.pdf`);
const metaPath = (id: string): string => path.join(dataDir, `${id}.json`);

const isSafeId = (id: string): boolean => UUID_RE.test(id);

const readMeta = (id: string): FileMeta | undefined => {
  try {
    const raw = fs.readFileSync(metaPath(id), 'utf8');
    return JSON.parse(raw) as FileMeta;
  } catch {
    return undefined;
  }
};

const removeFiles = (id: string): void => {
  for (const file of [pdfPath(id), metaPath(id)]) {
    try {
      fs.unlinkSync(file);
    } catch {
      // ignore missing files
    }
  }
};

/** Deletes expired PDF + metadata entries under the data directory. */
export const purgeExpired = (): number => {
  let removed = 0;
  let entries: string[];
  try {
    entries = fs.readdirSync(dataDir);
  } catch {
    return 0;
  }
  const now = Date.now();
  for (const entry of entries) {
    if (!entry.endsWith('.json')) {
      continue;
    }
    const id = entry.slice(0, -'.json'.length);
    if (!isSafeId(id)) {
      continue;
    }
    const meta = readMeta(id);
    if (!meta || meta.expiresAt <= now) {
      removeFiles(id);
      removed += 1;
    }
  }
  return removed;
};

export const initStore = (dir: string): void => {
  dataDir = dir;
  fs.mkdirSync(dataDir, { recursive: true });
  const removed = purgeExpired();
  if (removed > 0) {
    console.log(`[mcp-pdf] Limpieza inicial: ${removed} PDF(s) expirado(s) eliminados.`);
  }
};

export const putFile = (buffer: Buffer, filename: string, ttlMinutes: number): string => {
  const id = randomUUID();
  const now = Date.now();
  const meta: FileMeta = {
    filename,
    createdAt: now,
    expiresAt: now + ttlMinutes * 60 * 1000,
  };
  fs.writeFileSync(pdfPath(id), buffer);
  fs.writeFileSync(metaPath(id), JSON.stringify(meta));
  return id;
};

export const getFile = (id: string): StoredFile | undefined => {
  if (!isSafeId(id)) {
    return undefined;
  }
  const meta = readMeta(id);
  if (!meta) {
    return undefined;
  }
  if (meta.expiresAt <= Date.now()) {
    removeFiles(id);
    return undefined;
  }
  try {
    const buffer = fs.readFileSync(pdfPath(id));
    return { buffer, filename: meta.filename, createdAt: meta.createdAt };
  } catch {
    removeFiles(id);
    return undefined;
  }
};
