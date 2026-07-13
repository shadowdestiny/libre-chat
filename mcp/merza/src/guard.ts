const FORBIDDEN_KEYWORDS =
  /\b(insert|update|delete|merge|drop|alter|create|truncate|grant|revoke|execute|call|begin|declare|commit|rollback|savepoint|lock|rename|comment|audit|noaudit|purge|flashback|analyze|explain)\b/i;

const stripLiteralsAndComments = (sql: string): string =>
  sql
    .replace(/'([^']|'')*'/g, "''")
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

export interface GuardResult {
  ok: boolean;
  reason?: string;
}

/** Valida que la sentencia sea un unico SELECT/WITH de solo lectura. */
export const validateReadOnlyQuery = (sql: string): GuardResult => {
  const trimmed = sql.trim().replace(/;\s*$/, '');
  if (trimmed.length === 0) {
    return { ok: false, reason: 'La consulta esta vacia.' };
  }

  const sanitized = stripLiteralsAndComments(trimmed);
  if (sanitized.includes(';')) {
    return { ok: false, reason: 'No se permiten multiples sentencias en una consulta.' };
  }

  const startsWithSelect = /^\s*(select|with)\b/i.test(sanitized);
  if (!startsWithSelect) {
    return { ok: false, reason: 'Solo se permiten consultas SELECT (o WITH ... SELECT).' };
  }

  const forbidden = sanitized.match(FORBIDDEN_KEYWORDS);
  if (forbidden !== null) {
    return {
      ok: false,
      reason: `Palabra clave no permitida en modo solo lectura: ${forbidden[0].toUpperCase()}.`,
    };
  }

  if (/\bfor\s+update\b/i.test(sanitized)) {
    return { ok: false, reason: 'FOR UPDATE no esta permitido en modo solo lectura.' };
  }

  return { ok: true };
};

/** Valida un identificador Oracle simple (tabla, procedimiento). */
export const validateIdentifier = (name: string): GuardResult => {
  if (!/^[A-Za-z][A-Za-z0-9_$#]{0,127}$/.test(name)) {
    return { ok: false, reason: `Identificador invalido: ${name}` };
  }
  return { ok: true };
};
