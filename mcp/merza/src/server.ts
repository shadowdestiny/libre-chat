import express from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { loadConfig } from './config.js';
import { initPool, closePool } from './oracle.js';
import { registerTools } from './tools.js';

const config = loadConfig();

const buildServer = (): McpServer => {
  const server = new McpServer({
    name: 'mcp-merza',
    version: '1.0.0',
  });
  registerTools(server, config);
  return server;
};

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', schema: config.schema });
});

app.post('/mcp', async (req, res) => {
  const server = buildServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  res.on('close', () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('[mcp-merza] Error atendiendo peticion MCP:', error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Error interno del servidor MCP.' },
        id: null,
      });
    }
  }
});

app.get('/mcp', (_req, res) => {
  res.status(405).json({
    jsonrpc: '2.0',
    error: { code: -32000, message: 'Metodo no permitido: este servidor opera sin estado (solo POST).' },
    id: null,
  });
});

const start = async (): Promise<void> => {
  await initPool(config);
  console.log(`[mcp-merza] Pool Oracle inicializado (${config.host}:${config.port}/${config.service}, esquema ${config.schema})`);
  app.listen(config.serverPort, () => {
    console.log(`[mcp-merza] Servidor MCP escuchando en puerto ${config.serverPort} (streamable-http, solo lectura)`);
  });
};

const shutdown = async (): Promise<void> => {
  console.log('[mcp-merza] Cerrando pool Oracle...');
  await closePool();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

start().catch((error) => {
  console.error('[mcp-merza] Error fatal al arrancar:', error);
  process.exit(1);
});
