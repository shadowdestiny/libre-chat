import oracledb from 'oracledb';
import type { MerzaConfig } from './config.js';

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.fetchAsString = [oracledb.CLOB, oracledb.DATE, oracledb.NUMBER];

let pool: oracledb.Pool | null = null;

export const initPool = async (config: MerzaConfig): Promise<void> => {
  pool = await oracledb.createPool({
    user: config.user,
    password: config.password,
    connectString: `${config.host}:${config.port}/${config.service}`,
    poolMin: 0,
    poolMax: 4,
    poolIncrement: 1,
    queueTimeout: 30000,
  });
};

export const closePool = async (): Promise<void> => {
  if (pool !== null) {
    await pool.close(5);
    pool = null;
  }
};

export interface QueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
  truncated: boolean;
}

export const runSelect = async (
  sql: string,
  maxRows: number,
  timeoutSeconds: number,
  binds: oracledb.BindParameters = {},
): Promise<QueryResult> => {
  if (pool === null) {
    throw new Error('El pool de Oracle no esta inicializado.');
  }
  const connection = await pool.getConnection();
  try {
    connection.callTimeout = timeoutSeconds * 1000;
    const result = await connection.execute<Record<string, unknown>>(sql, binds, {
      maxRows: maxRows + 1,
    });
    const rows = result.rows ?? [];
    const truncated = rows.length > maxRows;
    return {
      columns: (result.metaData ?? []).map((column) => column.name),
      rows: truncated ? rows.slice(0, maxRows) : rows,
      truncated,
    };
  } finally {
    await connection.close();
  }
};
