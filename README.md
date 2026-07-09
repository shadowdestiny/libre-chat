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
3. Copiar el override V10 (obligatorio para build local y montar `librechat.yaml`):

   ```powershell
   copy docker-compose.v10.override.example.yml docker-compose.override.yml
   ```

4. Revisar [`librechat.yaml`](librechat.yaml) (endpoints, model specs, instrucciones del asistente).

---

## Arranque con Docker Compose (uso habitual)

Levanta **todos los servicios** en contenedores: API, MongoDB, Meilisearch, pgvector, RAG API y panel de administración.

```powershell
docker compose up -d --build
```

| URL | Uso |
| --- | --- |
| http://localhost:3080 | Aplicación (login y chat) |
| http://localhost:3000 | Panel de administración (si `ADMIN_PANEL_PORT=3000`) |

### Servicios incluidos

- **api** (`v10-assistant`) — backend + frontend compilado
- **mongodb** — base de datos principal
- **meilisearch** — búsqueda de conversaciones
- **vectordb** + **rag_api** — embeddings y RAG
- **admin-panel** — gestión de usuarios y permisos

### Datos persistentes

- `data-node/` — MongoDB
- `meili_data_v1.35.1/` — Meilisearch
- Volumen Docker `v10_pgdata` — pgvector
- `uploads/`, `images/`, `logs/` — bind mounts locales

### Cambios en el frontend con Docker

El contenedor **compila el frontend al construir la imagen**; no hay recarga en caliente. Tras modificar `client/`, reconstruir:

```powershell
docker compose up -d --build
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

| Puerto | Servicio |
| --- | --- |
| **3080** | Backend API + app servida por Docker (producción / compose) |
| **3090** | Frontend en desarrollo (Vite, solo con `npm run frontend:dev`) |
| **3000** | Panel de administración |
| **27017** | MongoDB (interno al compose, no expuesto por defecto) |

---

## Estructura del monorepo

| Carpeta | Rol |
| --- | --- |
| `client/` | Frontend React (Vite) |
| `api/` | Servidor Express (legacy JS) |
| `packages/api/` | Código backend nuevo (TypeScript) |
| `packages/data-provider/` | Tipos, endpoints y data-service compartidos |
| `packages/data-schemas/` | Modelos de base de datos |
| `librechat.yaml` | Configuración de endpoints, modelos e interfaz |
| `docker-compose.yml` | Stack base de servicios |
| `docker-compose.v10.override.example.yml` | Plantilla de override V10 (copiar a `docker-compose.override.yml`) |
| `docker-compose.override.yml` | Build local e imagen V10 (generado al copiar la plantilla) |

---

## Upstream

Este proyecto es un fork personalizado de [LibreChat](https://librechat.ai). Documentación general del upstream: https://docs.librechat.ai
