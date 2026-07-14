#!/usr/bin/env node
/**
 * Crea (o actualiza) el Agent "V10 Asistente" con las tools MCP del servidor
 * `merza`, de forma idempotente y reproducible.
 *
 * Uso:
 *   node scripts/seed-merza-agent.mjs
 *
 * Variables de entorno requeridas:
 *   LIBRECHAT_URL            Base URL de la API (default http://localhost:3080)
 *   LIBRECHAT_ADMIN_EMAIL    Email del usuario admin (author del agent)
 *   LIBRECHAT_ADMIN_PASSWORD Password del usuario admin
 *
 * Variables opcionales:
 *   MERZA_AGENT_PROVIDER  Endpoint a usar (default V10-Mistral)
 *   MERZA_AGENT_MODEL     Modelo (default mistral-large-latest)
 *
 * Imprime el agent_id resultante para pegarlo en el modelSpec por defecto de
 * librechat.yaml (preset.endpoint: agents, preset.agent_id: <id>).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));

const BASE_URL = (process.env.LIBRECHAT_URL ?? 'http://localhost:3080').replace(/\/$/, '');
const EMAIL = process.env.LIBRECHAT_ADMIN_EMAIL;
const PASSWORD = process.env.LIBRECHAT_ADMIN_PASSWORD;
const PROVIDER = process.env.MERZA_AGENT_PROVIDER ?? 'V10-Mistral';
const MODEL = process.env.MERZA_AGENT_MODEL ?? 'mistral-large-latest';
const AGENT_NAME = 'V10 Asistente';
// Nombres explicitos de cada tool (formato `${tool}_mcp_${server}`). Se usan en
// lugar del comodin RESERVED_mcp_<server> porque el comodin no siempre queda
// registrado en el ejecutor (el modelo ve la tool pero al llamarla da
// "Tool not found"). Con nombres explicitos el registro es fiable.
const MCP_TOOLS = [
  'list_tables_mcp_merza',
  'describe_table_mcp_merza',
  'run_query_mcp_merza',
  'list_procedures_mcp_merza',
  'describe_procedure_mcp_merza',
  'generar_informe_pdf_mcp_pdf',
];

const requireEnv = (name, value) => {
  if (!value) {
    console.error(`[seed] Falta la variable de entorno ${name}`);
    process.exit(1);
  }
  return value;
};

// LibreChat rechaza peticiones sin User-Agent de navegador reconocido
// (api/server/middleware/uaParser.js), así que se simula uno.
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const request = async (method, endpoint, token, body) => {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': BROWSER_USER_AGENT,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  if (text.startsWith('event:') || text.startsWith('data:')) {
    throw new Error(`${method} ${endpoint} → respuesta SSE inesperada (bloqueado por middleware?): ${text.slice(0, 300)}`);
  }
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`${method} ${endpoint} → ${res.status}: ${text.slice(0, 500)}`);
  }
  return data;
};

const login = async () => {
  const data = await request('POST', '/api/auth/login', null, {
    email: EMAIL,
    password: PASSWORD,
  });
  if (!data.token) {
    throw new Error('Login sin token en la respuesta (¿2FA activo o credenciales incorrectas?).');
  }
  return data.token;
};

const findExistingAgent = async (token) => {
  const data = await request('GET', '/api/agents', token);
  const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  return list.find((agent) => agent?.name === AGENT_NAME) ?? null;
};

const buildPayload = () => ({
  name: AGENT_NAME,
  description: 'Asistente corporativo V10 con acceso de solo lectura a la base de datos de Merza.',
  provider: PROVIDER,
  model: MODEL,
  instructions: fs.readFileSync(path.join(dir, 'v10-instructions.txt'), 'utf8').trim(),
  tools: [...MCP_TOOLS],
  model_parameters: { temperature: 0.35 },
});

const sharePublic = async (token, agentId) => {
  // Obtener el rol de acceso "viewer" para agentes (id puede variar por instancia).
  let publicAccessRoleId;
  try {
    const roles = await request('GET', '/api/permissions/agent/roles', token);
    const list = Array.isArray(roles) ? roles : (roles?.roles ?? roles?.data ?? []);
    const viewer = list.find((r) => r?.accessRoleId === 'agent_viewer');
    publicAccessRoleId = viewer?.accessRoleId;
  } catch {
    // Fallback: se intentará sin id explícito abajo.
  }
  if (!publicAccessRoleId) {
    console.warn(
      '[seed] ⚠ No se pudo resolver el rol de acceso publico automaticamente; comparte el agente manualmente desde la UI (boton compartir → Todos, Ver).',
    );
    return;
  }
  try {
    await request('PUT', `/api/permissions/agent/${agentId}`, token, {
      updated: [],
      removed: [],
      public: true,
      publicAccessRoleId,
    });
    console.log('[seed] Agent compartido publicamente (acceso: ver).');
  } catch (err) {
    console.warn(`[seed] ⚠ No se pudo compartir el agente publicamente: ${err.message}`);
  }
};

const main = async () => {
  requireEnv('LIBRECHAT_ADMIN_EMAIL', EMAIL);
  requireEnv('LIBRECHAT_ADMIN_PASSWORD', PASSWORD);

  console.log(`[seed] Login como ${EMAIL} en ${BASE_URL}...`);
  const token = await login();

  const payload = buildPayload();
  const existing = await findExistingAgent(token);

  let agent;
  if (existing) {
    console.log(`[seed] Agent existente (${existing.id}), actualizando...`);
    const { provider, model, ...updatable } = payload;
    agent = await request('PATCH', `/api/agents/${existing.id}`, token, {
      ...updatable,
      provider,
      model,
    });
  } else {
    console.log('[seed] Creando nuevo Agent...');
    agent = await request('POST', '/api/agents', token, payload);
  }

  const id = agent?.id ?? existing?.id;

  // El endpoint de permisos requiere el _id de Mongo, no el id publico.
  const full = await request('GET', `/api/agents/${id}`, token);
  await sharePublic(token, full?._id ?? id);

  const savedTools = agent?.tools ?? [];
  console.log('\n[seed] OK ✅');
  console.log(`[seed] agent_id = ${id}`);
  console.log(`[seed] tools    = ${JSON.stringify(savedTools)}`);
  for (const server of ['merza', 'pdf']) {
    if (!savedTools.some((t) => String(t).includes(`_mcp_${server}`))) {
      console.warn(
        `[seed] ⚠ Ninguna tool _mcp_${server} quedó asignada. El servidor MCP "${server}" debe estar conectado y sano al ejecutar este script (revisa docker logs v10-assistant | grep ${server}).`,
      );
    }
  }
  console.log(
    `\n[seed] Pega este id en librechat.yaml (modelSpec por defecto):\n  preset:\n    endpoint: agents\n    agent_id: '${id}'\n`,
  );
};

main().catch((err) => {
  console.error(`[seed] Error: ${err.message}`);
  process.exit(1);
});
