export interface PdfConfig {
  serverPort: number;
  publicUrl: string;
  ttlMinutes: number;
  dataDir: string;
}

const numeric = (name: string, fallback: number): number => {
  const value = process.env[name];
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`La variable ${name} debe ser un numero positivo, se recibio: ${value}`);
  }
  return parsed;
};

export const loadConfig = (): PdfConfig => {
  const serverPort = numeric('MCP_PDF_PORT', 3200);
  const publicUrl = (process.env.MCP_PDF_PUBLIC_URL ?? `http://localhost:${serverPort}`).replace(
    /\/$/,
    '',
  );
  const dataDir = (process.env.MCP_PDF_DATA_DIR ?? '/data/pdfs').replace(/\/$/, '') || '/data/pdfs';
  return {
    serverPort,
    publicUrl,
    ttlMinutes: numeric('MCP_PDF_TTL_MINUTES', 30),
    dataDir,
  };
};
