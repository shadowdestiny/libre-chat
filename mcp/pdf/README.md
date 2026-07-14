# MCP PDF (informes V10)

Servidor MCP que genera informes PDF con la plantilla corporativa V10 (cabecera azul #003592, tabla con cabecera azul y filas zebra, pie con fecha) y los sirve como descarga. Independiente del MCP `merza`: este no toca la base de datos, solo maqueta los datos que recibe.

## Tool

`generar_informe_pdf` — recibe `titulo` y bien `contenido` (texto libre) o `columnas` (string[]) + `filas` (array de arrays), mas `resumen` opcional. Genera el PDF, lo guarda en disco con TTL y devuelve un enlace markdown ya construido `[📄 Descargar PDF](http://.../files/<UUID>.pdf)` para copiar tal cual.

## Flujo de uso

El Agent obtiene los datos con las tools del MCP `merza` (`run_query`, etc.) y luego llama a `generar_informe_pdf` pasando esas columnas y filas. El PDF NO se genera consultando la BD desde aquí: se desacopla "datos" (merza) de "presentación" (pdf).

El enlace de descarga **siempre** lleva un UUID en el path (`/files/<uuid>.pdf`). Nombres inventados (p. ej. `usuarios_reporte_20240715.pdf`) no existen y responderán 404.

## Endpoints HTTP

- `POST /mcp` — transporte MCP streamable-http.
- `GET /files/:id.pdf` — descarga del PDF generado (`id` = UUID; expira según TTL).
- `GET /health`.

## Configuración (variables de entorno)

| Variable | Descripción | Default |
| --- | --- | --- |
| `MCP_PDF_PORT` | Puerto HTTP del servidor | `3200` |
| `MCP_PDF_PUBLIC_URL` | URL base para los enlaces de descarga (debe ser alcanzable desde el navegador del usuario) | `http://localhost:3200` |
| `MCP_PDF_TTL_MINUTES` | Minutos que vive cada PDF antes de borrarse | `30` |
| `MCP_PDF_DATA_DIR` | Directorio de persistencia de PDF + metadata | `/data/pdfs` |

## Acceso desde el navegador

A diferencia de `mcp-merza`, este servicio **publica su puerto al host** (`ports: 3200:3200` en `docker-compose.override.yml`) para que el enlace `http://localhost:3200/files/<uuid>.pdf` sea descargable desde el navegador del usuario. Los ficheros viven en el volumen Docker `v10_pdf_data` y sobreviven reinicios del contenedor (dentro del TTL). Si se despliega en un servidor remoto, ajustar `MCP_PDF_PUBLIC_URL` al host público correspondiente.

## Integración con LibreChat

```yaml
mcpSettings:
  allowedAddresses:
    - 'mcp-pdf:3200'

mcpServers:
  pdf:
    type: streamable-http
    url: 'http://mcp-pdf:3200/mcp'
    timeout: 60000
    serverInstructions: true
```

Las tools se exponen al Agent "V10 Asistente" con el nombre explícito `generar_informe_pdf_mcp_pdf` en `scripts/seed-merza-agent.mjs`.

## Desarrollo local

```bash
cd mcp/pdf
npm install
npm run dev
curl http://localhost:3200/health
```
