import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { MerzaConfig } from './config.js';
import { validateReadOnlyQuery, validateIdentifier } from './guard.js';
import { runSelect } from './oracle.js';

const asText = (payload: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(payload, null, 2) }],
});

const asError = (message: string) => ({
  content: [{ type: 'text' as const, text: message }],
  isError: true,
});

export const registerTools = (server: McpServer, config: MerzaConfig): void => {
  server.tool(
    'list_tables',
    `Lista las tablas y vistas del esquema ${config.schema} de la base de datos Merza (Oracle).`,
    {
      filter: z
        .string()
        .optional()
        .describe('Filtro opcional por nombre (se aplica como LIKE, ej. "PEDIDO").'),
    },
    async ({ filter }) => {
      const like = filter !== undefined ? `%${filter.toUpperCase()}%` : '%';
      const result = await runSelect(
        `SELECT object_name AS "name", object_type AS "type"
           FROM all_objects
          WHERE owner = :owner
            AND object_type IN ('TABLE', 'VIEW')
            AND object_name LIKE :name_filter
          ORDER BY object_type, object_name`,
        1000,
        config.queryTimeoutSeconds,
        { owner: config.schema, name_filter: like },
      );
      return asText(result.rows);
    },
  );

  server.tool(
    'describe_table',
    `Describe las columnas, tipos y clave primaria de una tabla o vista del esquema ${config.schema}.`,
    {
      table: z.string().describe('Nombre de la tabla o vista (sin esquema).'),
    },
    async ({ table }) => {
      const check = validateIdentifier(table);
      if (!check.ok) {
        return asError(check.reason ?? 'Identificador invalido.');
      }
      const tableName = table.toUpperCase();
      const [columns, pk] = await Promise.all([
        runSelect(
          `SELECT column_name AS "column", data_type AS "type",
                  data_length AS "length", nullable AS "nullable"
             FROM all_tab_columns
            WHERE owner = :owner AND table_name = :tableName
            ORDER BY column_id`,
          1000,
          config.queryTimeoutSeconds,
          { owner: config.schema, tableName },
        ),
        runSelect(
          `SELECT cols.column_name AS "column"
             FROM all_constraints cons
             JOIN all_cons_columns cols
               ON cons.constraint_name = cols.constraint_name
              AND cons.owner = cols.owner
            WHERE cons.owner = :owner
              AND cons.table_name = :tableName
              AND cons.constraint_type = 'P'
            ORDER BY cols.position`,
          100,
          config.queryTimeoutSeconds,
          { owner: config.schema, tableName },
        ),
      ]);
      if (columns.rows.length === 0) {
        return asError(`No se encontro la tabla o vista ${tableName} en el esquema ${config.schema}.`);
      }
      return asText({
        table: tableName,
        columns: columns.rows,
        primaryKey: pk.rows.map((row) => row.column),
      });
    },
  );

  server.tool(
    'run_query',
    `Ejecuta una consulta SELECT de solo lectura sobre la base de datos Merza (Oracle, esquema por defecto ${config.schema}). Maximo ${config.maxRows} filas. Cualquier sentencia que no sea SELECT sera rechazada.`,
    {
      sql: z.string().describe('Consulta SQL. Solo se permite SELECT (o WITH ... SELECT).'),
      maxRows: z
        .number()
        .int()
        .positive()
        .optional()
        .describe(`Limite de filas (tope ${config.maxRows}).`),
    },
    async ({ sql, maxRows }) => {
      const check = validateReadOnlyQuery(sql);
      if (!check.ok) {
        return asError(`Consulta rechazada: ${check.reason}`);
      }
      const limit = Math.min(maxRows ?? config.maxRows, config.maxRows);
      const cleaned = sql.trim().replace(/;\s*$/, '');
      const result = await runSelect(cleaned, limit, config.queryTimeoutSeconds);
      return asText({
        columns: result.columns,
        rowCount: result.rows.length,
        truncated: result.truncated,
        rows: result.rows,
      });
    },
  );

  server.tool(
    'list_procedures',
    `Lista los procedimientos, funciones y paquetes del esquema ${config.schema} (solo metadatos, sin ejecucion).`,
    {
      filter: z
        .string()
        .optional()
        .describe('Filtro opcional por nombre (se aplica como LIKE).'),
    },
    async ({ filter }) => {
      const like = filter !== undefined ? `%${filter.toUpperCase()}%` : '%';
      const result = await runSelect(
        `SELECT object_name AS "name", procedure_name AS "procedure", object_type AS "type"
           FROM all_procedures
          WHERE owner = :owner
            AND object_name LIKE :name_filter
          ORDER BY object_name, subprogram_id`,
        1000,
        config.queryTimeoutSeconds,
        { owner: config.schema, name_filter: like },
      );
      return asText(result.rows);
    },
  );

  server.tool(
    'describe_procedure',
    `Describe los argumentos de un procedimiento o funcion del esquema ${config.schema} (solo metadatos, este servidor no ejecuta procedimientos).`,
    {
      name: z.string().describe('Nombre del procedimiento, funcion o paquete.'),
    },
    async ({ name }) => {
      const check = validateIdentifier(name);
      if (!check.ok) {
        return asError(check.reason ?? 'Identificador invalido.');
      }
      const result = await runSelect(
        `SELECT object_name AS "object", argument_name AS "argument",
                data_type AS "type", in_out AS "direction", position AS "position"
           FROM all_arguments
          WHERE owner = :owner
            AND (object_name = :objectName OR package_name = :objectName)
          ORDER BY object_name, overload, position`,
        1000,
        config.queryTimeoutSeconds,
        { owner: config.schema, objectName: name.toUpperCase() },
      );
      if (result.rows.length === 0) {
        return asError(`No se encontraron argumentos para ${name.toUpperCase()} en ${config.schema}.`);
      }
      return asText(result.rows);
    },
  );
};
