# MCP Merza (solo lectura)

Servidor MCP (Model Context Protocol) que expone la base de datos Oracle de Merza a V10 Asistente (LibreChat) en modo **solo lectura**, vía transporte `streamable-http`.

## Tools

| Tool | Descripción |
| --- | --- |
| `list_tables` | Tablas y vistas del esquema (filtro LIKE opcional) |
| `describe_table` | Columnas, tipos y clave primaria de una tabla |
| `run_query` | Ejecuta un `SELECT` validado (límite de filas configurable) |
| `list_procedures` | Procedimientos/funciones/paquetes del esquema (metadatos) |
| `describe_procedure` | Argumentos de un procedimiento (metadatos, **no ejecuta**) |

## Seguridad

- `guard.ts` rechaza cualquier sentencia que no sea `SELECT`/`WITH ... SELECT`: sin DML, DDL, `EXECUTE`, bloques PL/SQL, `FOR UPDATE` ni múltiples sentencias.
- Límite de filas (`MCP_MERZA_MAX_ROWS`, tope duro) y timeout por consulta (`callTimeout`).
- El contenedor no publica puertos al host; solo es accesible desde la red interna de Docker Compose.
- Recomendado: usar un usuario Oracle con permisos de solo lectura sobre el esquema MERZA.

## Configuración (variables de entorno)

| Variable | Descripción | Default |
| --- | --- | --- |
| `VDDBUSR` | Usuario Oracle | (obligatoria) |
| `VDDBPWD` | Contraseña Oracle | (obligatoria) |
| `VDDBHOST` | Host Oracle | (obligatoria) |
| `VDDBPORT` | Puerto listener | `1521` |
| `VDDBSVC` | Service name | (obligatoria) |
| `MCP_MERZA_SCHEMA` | Esquema a exponer | `MERZA` |
| `MCP_MERZA_PORT` | Puerto HTTP del servidor MCP | `3100` |
| `MCP_MERZA_MAX_ROWS` | Tope de filas por consulta | `200` |
| `MCP_MERZA_QUERY_TIMEOUT` | Timeout por consulta (segundos) | `30` |

Los nombres `VDDB*` siguen la convención del ecosistema V10 (ver `wms-merza-files/SVC/VDPONENV.CMD`).

## Driver Oracle

Usa `node-oracledb` v6 en modo **Thin** (JavaScript puro): no requiere Oracle Instant Client en la imagen. Si el servidor Oracle fuera demasiado antiguo para el modo Thin (< 12.1), habría que pasar a modo Thick añadiendo Instant Client al `Dockerfile` e invocando `oracledb.initOracleClient()` en `oracle.ts`.

## Integración con LibreChat

Declarado en `librechat.yaml`:

```yaml
mcpSettings:
  allowedAddresses:
    - 'mcp-merza:3100'   # obligatorio: LibreChat bloquea hosts internos por SSRF si no están listados

mcpServers:
  merza:
    type: streamable-http
    url: 'http://mcp-merza:3100/mcp'
    timeout: 60000
```

Y como servicio `mcp-merza` en `docker-compose.override.yml`. Las tools MCP se exponen a través del runtime de Agents de LibreChat: el Agent "V10 Asistente" (creado por `scripts/seed-merza-agent.mjs`, ver `docs/v10-personalizacion.md`) tiene las tools de `merza` habilitadas y es el asistente que abre el chat por defecto.

## Desarrollo local

```bash
cd mcp/merza
npm install
npm run dev   # compila y arranca (requiere las env vars VDDB*)
```

Smoke test:

```bash
curl http://localhost:3100/health
```
