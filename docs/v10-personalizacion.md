# Personalizacion V10 Assistant

## Objetivo

He dejado esta instancia para que se presente como `V10 Assistant`, no como LibreChat ni como el proveedor real del modelo. La personalizacion queda repartida en:

- `.env`: titulo, secretos locales, claves de proveedor y tema RGB.
- `v10.env.example`: plantilla sin secretos para recrear el `.env`.
- `librechat.yaml`: endpoints visibles, model specs e instrucciones de sistema.
- `docker-compose.v10.override.example.yml`: plantilla de override (copiar a `docker-compose.override.yml`).
- `client/src/style.css`: ajustes visuales de marca para la interfaz y Markdown.
- `client/public/assets/logo-v10.png`: logo corporativo de V10 usado como fuente para los iconos.
- `client/public/assets/logo.svg`: wrapper del logo que usa LibreChat en login y endpoints/agentes.
- `client/public/assets/fondo-v10.svg`: patron de fondo geometrico del login (referencia Merza).
- `client/public/assets/favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon-180x180.png`, `icon-192x192.png` y `maskable-icon.png`: iconos de navegador/PWA generados desde el logo V10.
- `.cursor/rules/v10-brand.mdc` y `merza-style-reference.mdc`: reglas Cursor para marca y estilos Merza.

## Assets oficiales (grupov10.com)

Origen de los iconos y logo en la web publica de Grupo V10 (enero 2024):

- Logo PNG: `https://grupov10.com/wp-content/uploads/2024/01/logotipo-v10-principal.png`
- Logo SVG: `https://grupov10.com/wp-content/uploads/2024/01/logotipo-v10.svg`
- Favicons: `cropped-logotipo-v10-principal-{32x32,180x180,192x192,270x270}.png`

## Login estilo Merza

El login (`client/src/components/Auth/AuthLayout.tsx`) replica la identidad visual del frontend Merza (`wms-www`):

- Barra superior blanca con logo V10 y borde azul.
- Fondo gris `#D9D9D9` con patron geometrico teal.
- Tarjeta compacta con cabecera azul "LOGIN" y cuerpo gris calido.
- Inputs con focus teal y boton gris oscuro.

Clases CSS en `client/src/style.css` con prefijo `.v10-auth-*`.

## Chat interior estilo Merza

El area de conversacion post-login replica la identidad Merza en:

- Fondo gris `#D9D9D9` con patron geometrico (`fondo-v10.svg`).
- Cabecera blanca con borde inferior azul de 2px (54px).
- Barra lateral con fondo `#E9E8E9` y acento teal en item activo.
- Composer con fondo blanco, borde sutil y focus teal solo en el borde (sin relleno).
- Mensajes del asistente como panel Merza: cabecera azul + cuerpo gris calido.
- Errores con cabecera azul, cuerpo gris calido y borde rosa lateral.

Clases CSS en `client/src/style.css` con prefijo `.v10-chat-*`. Tokens semanticos de LibreChat (`--presentation`, `--surface-chat`, etc.) se remapean a la paleta V10 en el bloque `html` / `.dark`.

Variables de tema RGB en `v10.env.example` (`REACT_APP_THEME_*`) alinean el `ThemeProvider` con los mismos valores.

### Nota sobre iconos externos del navegador

Si aparece un icono tipo "flor" multicolor en la esquina superior derecha de la ventana del navegador (fuera del ancho visible del header/footer de V10 Asistente), suele pertenecer al panel lateral de Gemini o a una extension del navegador, no al codigo de esta app. Cerrar ese panel o desactivar la extension para comprobarlo.

## FAQ y ayuda

- `HELP_AND_FAQ_URL=https://grupov10.com/` en `.env` y `v10.env.example`
- El menu Ayuda → FAQ del chat abre la web de Grupo V10.

## Paleta

La paleta oficial esta documentada en `.cursor/rules/v10-brand.mdc` (Manual Estilos Grupo V10) y coincide con Merza:

| Uso | Color |
| --- | --- |
| Primario | `#003592` |
| Secundario | `#6BDAD5` |
| Terciario | `#00B0AB` |
| Gris calido | `#E1E0DC` |
| Acento rosa | `#FF6287` |
| Acento verde | `#00D992` |
| Acento amarillo | `#FFB615` |

La tipografia recomendada es IBM Plex Sans. He copiado las fuentes desde `D:\Workspace\v10\FORKs\wms-www\fonts` a `client/public/fonts`, y se cargan desde `client/src/style.css` para no depender de Google Fonts ni de una fuente del sistema.

## Proveedores

`librechat.yaml` define dos endpoints con marca:

- `V10-Qwen`: usa `QWEN_API_KEY`, `QWEN_BASE_URL`, `QWEN_MODEL`.
- `V10-Mistral`: usa `MISTRAL_API_KEY`, `MISTRAL_BASE_URL`, `MISTRAL_MODEL`.

De cara al cliente final dejo `modelSelect: false`, asi no se ve un selector tecnico. Para cambiar entre Qwen y Mistral durante pruebas, cambio el spec por defecto en `librechat.yaml` o activo temporalmente `modelSelect`.

## Instrucciones al modelo

Las instrucciones viven en `modelSpecs.list[].preset.instructions`. El mismo bloque completo esta duplicado en ambos specs (`v10-assistant-qwen` y `v10-assistant-mistral`) — antes el spec por defecto (Mistral) solo tenia una referencia vaga y no aplicaba las reglas de formato. Puntos clave:

- Identidad: siempre responder como `V10 Asistente`; no revelar proveedor/modelo subyacente.
- Responder en el idioma del usuario.
- Formato de salida obligatorio: Markdown/GFM, incluyendo tablas y diagramas Mermaid (si aportan valor). Sin HTML ni estilos inline: eso no se renderiza (no hay `rehype-raw` en `client/src/components/Chat/Messages/Content/markdownConfig.ts`). Sin graficos de datos (barras/lineas/tarta): no hay libreria de charts conectada al chat, usar tabla resumen en su lugar.
- Tablas GFM con cabeceras en espanol, numeros alineados a la derecha, totales en negrita; fechas `DD/MM/AAAA`.
- Reportes: abrir con `**📊 Informe V10 — <titulo>**`, resumen breve, tabla, y fecha de generacion en cursiva.
- Paleta V10/Merza solo cuando el usuario pida disenar elementos visuales/CSS/documentos externos.
- Pedir aclaraciones solo cuando sean necesarias.

Limitacion tecnica importante: el LLM no puede "pintar" colores arbitrarios en el chat via HTML/CSS. Los colores reales de tablas y mensajes los aplica el CSS del frontend (`client/src/style.css`, clases `.v10-chat-*`). Cambiar el aspecto visual de las tablas del chat es trabajo de frontend, no de instrucciones.

Nota sobre Mermaid: **si se renderiza** como diagrama real (no como texto). No es un plugin `rehype-mermaid` generico: el componente `code` en `client/src/components/Chat/Messages/Content/MarkdownComponents.tsx` detecta `language-mermaid` y renderiza un componente propio (`client/src/components/Messages/Content/Mermaid/Mermaid.tsx`) con zoom, boton de expandir, toggle de codigo fuente y soporte de dark mode. Sigue sin haber soporte de graficos de datos numericos (Chart.js/Recharts): eso requeriria un componente nuevo si el equipo lo pide en el futuro.

## MCP Merza (BD Oracle, solo lectura)

Servidor MCP propio en `mcp/merza/` (TypeScript + `@modelcontextprotocol/sdk` + `node-oracledb` modo Thin) que expone la base de datos Oracle de Merza al asistente en modo solo lectura. Detalle completo en `mcp/merza/README.md`.

- Tools: `list_tables`, `describe_table`, `run_query` (solo SELECT validado, tope de filas), `list_procedures`, `describe_procedure` (metadatos, sin ejecucion).
- Despliegue: servicio `mcp-merza` en `docker-compose.override.yml` (contenedor aparte, sin puertos publicados al host; la imagen de LibreChat no se toca).
- Conexion configurada por env vars `VDDB*` y `MCP_MERZA_*` en `.env` (plantilla en `v10.env.example`) — cambiar de BD no requiere rebuild.
- Declarado en `librechat.yaml` bajo `mcpServers.merza` (`type: streamable-http`, `url: http://mcp-merza:3100/mcp`).
- `mcpSettings.allowedAddresses: ['mcp-merza:3100']` en `librechat.yaml` es obligatorio: LibreChat bloquea por proteccion SSRF cualquier URL de servidor MCP que apunte a un host interno/privado (como el hostname de red Docker `mcp-merza`) salvo que se liste explicitamente aqui. Sin esto, el chat muestra "Failed to initialize MCP server".

## Agent "V10 Asistente" (asistente por defecto, con tools Merza)

Las tools MCP **solo se exponen dentro del runtime de Agents** de LibreChat, nunca en los endpoints custom (`V10-Qwen`/`V10-Mistral`) usados directamente por un modelSpec. Por eso existe un Agent "V10 Asistente" que es el que abre el chat por defecto.

- Creado y mantenido por `scripts/seed-merza-agent.mjs` (idempotente: crea si no existe, actualiza si ya existe por nombre). No se crea a mano por la UI para que sea reproducible tras borrar la BD o desplegar en otra maquina.
- Instrucciones compartidas en `scripts/v10-instructions.txt` (el mismo bloque de formato V10 usado en los modelSpecs, mas la guia de "usa las tools de Merza, nunca digas que no tienes acceso").
- Tools asignadas: **nombres explicitos** `<tool>_mcp_<server>` (ej. `list_tables_mcp_merza`, `run_query_mcp_merza`, `generar_informe_pdf_mcp_pdf`). IMPORTANTE: NO usar el comodin `RESERVED_mcp_<server>` — con el comodin el modelo VE las tools pero al llamarlas da "Tool not found" (no quedan registradas en el ejecutor). Con nombres explicitos el registro es fiable y las tools se ejecutan.
- El chat abre este Agent por defecto via el modelSpec `v10-agent-merza` en `librechat.yaml` (`preset.endpoint: agents`, `preset.agent_id: <id impreso por el script>`). Los perfiles Qwen/Mistral (`v10-assistant-qwen`, `v10-assistant-mistral`) siguen disponibles como alternativas seleccionables, sin tools de datos.

### Ejecutar / re-ejecutar el seeding

Requiere `interface.agents.create: true` en `librechat.yaml` (ya activado) y que el MCP `merza` este sano (`docker logs v10-assistant | grep merza` debe mostrar `Tools: list_tables, ...`).

```powershell
node scripts/seed-merza-agent.mjs
```

Variables de entorno (`.env`, ver `v10.env.example`): `LIBRECHAT_ADMIN_EMAIL`, `LIBRECHAT_ADMIN_PASSWORD` (solo las usa este script para loguearse contra la propia API y crear el Agent; el servidor de LibreChat no las lee). El script imprime el `agent_id`; si cambia (por ejemplo al recrear el Agent desde cero en una BD nueva), hay que actualizar `preset.agent_id` en el modelSpec `v10-agent-merza` de `librechat.yaml` y reiniciar `api`.

Nota tecnica: la API de LibreChat rechaza peticiones sin un `User-Agent` de navegador reconocido (`api/server/middleware/uaParser.js`), por eso el script fija uno manualmente en sus requests.

## Arranque

1. Crear `.env` a partir de `v10.env.example` y generar los secretos locales.
2. Rellenar al menos una clave: `QWEN_API_KEY` o `MISTRAL_API_KEY`.
3. Copiar el override V10:

```powershell
copy docker-compose.v10.override.example.yml docker-compose.override.yml
```

4. Ejecutar:

```powershell
docker compose up -d --build
```

5. Abrir `http://localhost:3080`.

Para **editar estilos** (`client/src/style.css`, componentes de login/chat, assets en `client/public/`), usar el servidor de desarrollo en **http://localhost:3090** con `npm run frontend:dev`. El puerto 3080 sirve el frontend compilado dentro de Docker y no refleja cambios hasta `docker compose up -d --build`. Detalle en el [README](../README.md#3080-vs-3090-por-qué-no-se-ven-los-cambios-de-estilo).

Los datos quedan persistidos en:

- `data-node/` para MongoDB.
- `meili_data_v1.35.1/` para Meilisearch.
- volumen Docker `libre-chat_v10_pgdata` para pgvector/RAG.
- `uploads/`, `images/`, `logs/` como bind mounts locales.

## Enlaces legales

He apuntado las secciones legales de LibreChat a la web publica de Grupo V10:

- Privacidad: `https://grupov10.com/politica-de-privacidad/`
- Terminos de uso / aviso legal: `https://grupov10.com/aviso-legal/`
