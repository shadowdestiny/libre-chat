# V10 Asistente

Asistente conversacional de **Grupo V10**, basado en [LibreChat](https://github.com/danny-avila/LibreChat) v0.8.7. El frontend es **React + TypeScript** con **Vite**; el backend es **Node.js / Express**.

Documentación de marca y personalización: [`docs/v10-personalizacion.md`](docs/v10-personalizacion.md).

---

## Requisitos previos

| Herramienta | Versión / notas |
| --- | --- |
| **Node.js** | **24.16.0** (definida en [`.nvmrc`](.nvmrc)) |
| **npm** | Incluido con Node 24 |
| **Docker Engine** | Para levantar servicios (API, MongoDB, Meilisearch, RAG, etc.) |
| **Docker Compose** | Plugin v2 (`docker compose`). Obligatorio para el stack de servicios. |
| **Git** | Clonar y actualizar el repositorio |

### Node.js con nvm (Windows / Linux / macOS)

```powershell
nvm install 24.16.0
nvm use 24.16.0
# o leyendo .nvmrc en PowerShell:
nvm use (Get-Content .nvmrc)
```

Con **fnm**: `fnm use` (lee `.nvmrc` automáticamente).

Comprobar:

```powershell
node -v   # debe mostrar v24.16.0
docker compose version
```

---

## Configuración inicial

1. Copiar la plantilla de entorno:

   ```powershell
   copy v10.env.example .env
   ```

2. Editar `.env`:
   - Generar secretos locales (`CREDS_KEY`, `CREDS_IV`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `MEILI_MASTER_KEY`, etc.).
   - Configurar al menos una clave de modelo: `QWEN_API_KEY` o `MISTRAL_API_KEY`.
   - Para datos Merza + PDF (recomendado): rellenar `VDDB*` (Oracle) y, si el despliegue no es local, `MCP_PDF_PUBLIC_URL`.
   - Para el script de Agent: `LIBRECHAT_ADMIN_EMAIL` y `LIBRECHAT_ADMIN_PASSWORD` (mismo usuario admin que crearás en la app).
3. Copiar el override V10 (obligatorio: build local, `librechat.yaml` y contenedores MCP):

   ```powershell
   copy docker-compose.v10.override.example.yml docker-compose.override.yml
   ```

4. Revisar [`librechat.yaml`](librechat.yaml) (endpoints, model specs, instrucciones del asistente, servidores MCP).

---

## Arranque con Docker Compose (uso habitual)

Levanta **todos los servicios** en contenedores: API, MongoDB, Meilisearch, pgvector, RAG API, panel de administración y los MCP V10 (`mcp-merza`, `mcp-pdf`).

```powershell
docker compose up -d --build
```

| URL | Uso |
| --- | --- |
| http://localhost:3080 | Aplicación (login y chat) |
| http://localhost:3000 | Panel de administración (si `ADMIN_PANEL_PORT=3000`) |
| http://localhost:3200 | Descargas de PDF generados (solo host; health en `/health`) |

### Tras el primer arranque (obligatorio para Merza + PDF)

Con solo `docker compose up` la app abre, pero el Agent con acceso a datos **no** queda listo hasta estos pasos:

1. Abrir http://localhost:3080 y **registrarse / crear el usuario admin** (el mismo email/password que en `LIBRECHAT_ADMIN_*` del `.env`).
2. Comprobar que los MCP están sanos:

   ```powershell
   docker compose ps
   docker compose logs --tail=50 mcp-merza
   docker compose logs --tail=50 mcp-pdf
   ```

3. Crear o actualizar el Agent "V10 Asistente" (tools Merza + PDF e instrucciones de formato):

   ```powershell
   node scripts/seed-merza-agent.mjs
   ```

4. El script imprime un `agent_id`. Si es un entorno nuevo y el id **no** coincide con `preset.agent_id` del modelSpec `v10-agent-merza` en [`librechat.yaml`](librechat.yaml), actualizarlo y reiniciar la API:

   ```powershell
   docker compose up -d api
   ```

Detalle ampliado: [`docs/v10-personalizacion.md`](docs/v10-personalizacion.md) (secciones MCP Merza, MCP PDF y Agent).

### Servicios incluidos

- **api** (`v10-assistant`) — backend + frontend compilado
- **mongodb** — base de datos principal
- **meilisearch** — búsqueda de conversaciones
- **vectordb** + **rag_api** — embeddings y RAG
- **admin-panel** — gestión de usuarios y permisos
- **mcp-merza** — consulta Oracle Merza en solo lectura (red interna Docker; sin puerto al host)
- **mcp-pdf** — generación de informes PDF con plantilla V10 (puerto **3200**)

### Datos persistentes

- `data-node/` — MongoDB
- `meili_data_v1.35.1/` — Meilisearch
- Volumen Docker `v10_pgdata` — pgvector
- Volumen Docker `v10_pdf_data` — PDFs generados (TTL configurable)
- `uploads/`, `images/`, `logs/` — bind mounts locales
### Cambios en el frontend con Docker

El contenedor **compila el frontend al construir la imagen**; no hay recarga en caliente. Tras modificar `client/`, reconstruir:

```powershell
docker compose up -d --build api
```

**Importante:** `docker compose down` seguido de `docker compose up -d` **no** reconstruye la imagen; solo reinicia el contenedor con el build anterior. Si los estilos no cambian tras `--build`, fuerza un build limpio:

```powershell
docker compose build --no-cache api
docker compose up -d api
```

Comprobar que el contenedor tiene el CSS nuevo (el tamaño de `style.css` debe coincidir con el local):

```powershell
docker exec v10-assistant wc -c /app/client/src/style.css
(Get-Item client/src/style.css).Length
```

Comandos útiles:

```powershell
docker compose ps          # estado de servicios
docker compose logs -f api # logs del backend
docker compose down        # detener servicios
```

---

## Desarrollo local con npm (recarga en caliente)

Para ver cambios al guardar en el frontend, usa el servidor de desarrollo **Vite** en el puerto **3090**.

### Enfoque recomendado: Docker + Vite

Docker mantiene backend y servicios; npm solo el frontend en modo desarrollo.

**Primera vez** (instalar dependencias y compilar paquetes internos):

```powershell
nvm use 24.16.0
npm install
npm run build:data-provider
npm run build:client-package
```

**Cada sesión de desarrollo:**

Terminal 1 — servicios con Docker:

```powershell
docker compose up -d
```

Terminal 2 — frontend con hot reload:

```powershell
nvm use 24.16.0
npm run frontend:dev
```

Abrir **http://localhost:3090** (no 3080). Vite hace proxy de `/api` y `/oauth` hacia el backend en el puerto 3080.

### 3080 vs 3090: ¿por qué no se ven los cambios de estilo?

Es habitual abrir `http://localhost:3080/c/new` y ver la app **sin** los estilos V10/Merza recién editados en `client/src/style.css`. No es un bug: **3080 y 3090 sirven el frontend de formas distintas**.

| Puerto | Qué sirve el frontend | Origen del CSS/JS |
| --- | --- | --- |
| **3080** | Frontend **compilado** embebido en el backend | `client/dist/` (generado con `npm run frontend`) |
| **3090** | Frontend **en vivo** con recarga al guardar | `client/src/` (Vite, `npm run frontend:dev`) |

Con Docker Compose, la imagen `v10/librechat-branded` ejecuta `npm run frontend` **durante el build** y guarda el resultado en `client/dist` **dentro del contenedor**. El override V10 solo monta `librechat.yaml`; **no** monta el código fuente del cliente. Por eso los cambios en `client/` no llegan a 3080 hasta reconstruir la imagen.

```
client/src/style.css  ──►  Vite :3090  ──►  estilos al guardar ✅
                    └──►  npm run frontend  ──►  client/dist  ──►  backend :3080  ──►  snapshot del último build
```

**Para trabajar en estilos o UI:** usa `http://localhost:3090` con `npm run frontend:dev` y Docker levantado para la API.

**Para ver los cambios también en 3080** (como en producción):

```powershell
docker compose up -d --build api
```

Si tras reconstruir sigue igual, prueba recarga forzada (`Ctrl+Shift+R`) o ventana privada: el service worker (PWA) puede cachear assets antiguos.

### Cuándo volver a ejecutar `npm install`

- Primera vez en local, o tras borrar `node_modules`
- Cuando cambie `package-lock.json` (pull, merge, actualización de dependencias)

Alternativa completa (instalar + compilar todo):

```powershell
npm run smart-reinstall
```

### Desarrollo full-stack en local (opcional)

Si prefieres el backend también fuera de Docker, necesitas igualmente MongoDB (y el resto de servicios). Lo habitual es dejar **Docker para los servicios** y usar solo `frontend:dev` en local, como arriba.

Para backend con recarga:

```powershell
npm run backend:dev    # puerto 3080
npm run frontend:dev   # puerto 3090
```

---

## Comandos npm de referencia

| Comando | Descripción |
| --- | --- |
| `npm run frontend:dev` | Servidor Vite con HMR (puerto 3090) |
| `npm run backend:dev` | Backend con nodemon (puerto 3080) |
| `npm run backend` | Backend en modo producción |
| `npm run frontend` | Build de producción del cliente |
| `npm run smart-reinstall` | Instalar dependencias y compilar paquetes del monorepo |
| `npm run build:data-provider` | Compilar `packages/data-provider` (requerido antes de `frontend:dev`) |
| `npm run build:client-package` | Compilar `packages/client` (requerido antes de `frontend:dev`) |

---

## Puertos

| Puerto | Servicio | Cuándo usarlo |
| --- | --- | --- |
| **3080** | Backend API + frontend compilado (`client/dist`) | Uso habitual con Docker; refleja el último `docker compose up --build` |
| **3090** | Frontend en desarrollo (Vite + HMR) | Editar estilos, componentes o assets con recarga al guardar |
| **3000** | Panel de administración | Gestión de usuarios y permisos |
| **3200** | MCP PDF (descargas `/files/<uuid>.pdf`) | Informes generados; en remoto ajustar `MCP_PDF_PUBLIC_URL` |
| **3100** | MCP Merza | Solo red interna Docker (`mcp-merza:3100`); no se publica al host |
| **27017** | MongoDB (interno al compose) | No expuesto por defecto |

Ver también [3080 vs 3090: ¿por qué no se ven los cambios de estilo?](#3080-vs-3090-por-qué-no-se-ven-los-cambios-de-estilo) arriba.

---

## Estructura del monorepo

| Carpeta | Rol |
| --- | --- |
| `client/` | Frontend React (Vite) |
| `api/` | Servidor Express (legacy JS) |
| `packages/api/` | Código backend nuevo (TypeScript) |
| `packages/data-provider/` | Tipos, endpoints y data-service compartidos |
| `packages/data-schemas/` | Modelos de base de datos |
| `librechat.yaml` | Configuración de endpoints, modelos, MCP e interfaz |
| `scripts/v10-instructions.txt` | Instrucciones de formato/marca del Agent (tablas, gráficos, PDF) |
| `scripts/seed-merza-agent.mjs` | Crea/actualiza el Agent con tools MCP Merza + PDF |
| `mcp/merza/` | Servidor MCP de datos Oracle (solo lectura) |
| `mcp/pdf/` | Servidor MCP de informes PDF plantilla V10 |
| `skill/` | Skills de despliegue compartidos (si se usan en la instancia) |
| `docker-compose.yml` | Stack base de servicios |
| `docker-compose.v10.override.example.yml` | Plantilla de override V10 (copiar a `docker-compose.override.yml`) |
| `docker-compose.override.yml` | Build local, imagen V10 y contenedores MCP |

---

## Upstream

Este proyecto es un fork personalizado de [LibreChat](https://librechat.ai). Documentación general del upstream: https://docs.librechat.ai
