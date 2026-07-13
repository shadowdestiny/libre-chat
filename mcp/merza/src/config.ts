export interface MerzaConfig {
  user: string;
  password: string;
  host: string;
  port: number;
  service: string;
  schema: string;
  serverPort: number;
  maxRows: number;
  queryTimeoutSeconds: number;
}

const required = (name: string): string => {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
};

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

export const loadConfig = (): MerzaConfig => ({
  user: required('VDDBUSR'),
  password: required('VDDBPWD'),
  host: required('VDDBHOST'),
  port: numeric('VDDBPORT', 1521),
  service: required('VDDBSVC'),
  schema: (process.env.MCP_MERZA_SCHEMA ?? 'MERZA').toUpperCase(),
  serverPort: numeric('MCP_MERZA_PORT', 3100),
  maxRows: numeric('MCP_MERZA_MAX_ROWS', 200),
  queryTimeoutSeconds: numeric('MCP_MERZA_QUERY_TIMEOUT', 30),
});
