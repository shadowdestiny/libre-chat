import express from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { loadConfig } from './config.js';
import { registerTools } from './tools.js';
import { getFile, initStore, purgeExpired } from './store.js';

const config = loadConfig();
initStore(config.dataDir);

const buildServer = (): McpServer => {
  const server = new McpServer(
    { name: 'mcp-pdf', version: '1.0.0' },
    {
      instructions:
        'Genera PDFs V10 (datos tabulares o texto libre) y los sirve en GET /files/<UUID>.pdf. ' +
        'generar_informe_pdf devuelve un enlace markdown ya construido ' +
        `([📄 Descargar PDF](${config.publicUrl}/files/<UUID>.pdf)): copialo TAL CUAL. ` +
        'El href siempre empieza por http:// — nunca lo recortes, no lo hagas relativo ' +
        'ni inventes nombres de archivo o URLs.',
    },
  );
  registerTools(server, config);
  return server;
};

const app = express();
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/files/:id.pdf', (req, res) => {
  const id = req.params.id;
  const stored = getFile(id);
  if (!stored) {
    console.warn(`[mcp-pdf] 404 archivo no encontrado o expirado: id=${id}`);
    res.status(404).send('Archivo no encontrado o expirado.');
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${stored.filename}"`);
  res.send(stored.buffer);
});

app.post('/mcp', async (req, res) => {
  const server = buildServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on('close', () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('[mcp-pdf] Error atendiendo peticion MCP:', error);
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

const PURGE_INTERVAL_MS = 5 * 60 * 1000;
setInterval(() => {
  const removed = purgeExpired();
  if (removed > 0) {
    console.log(`[mcp-pdf] Limpieza periodica: ${removed} PDF(s) expirado(s) eliminados.`);
  }
}, PURGE_INTERVAL_MS).unref();

app.listen(config.serverPort, () => {
  console.log(
    `[mcp-pdf] Servidor MCP escuchando en puerto ${config.serverPort} (streamable-http). ` +
      `URL publica: ${config.publicUrl}. Datos: ${config.dataDir}`,
  );
});
