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

Las instrucciones viven en `modelSpecs.list[].preset.instructions`. Puntos clave:

- Identidad: siempre responder como `V10 Assistant`.
- No revelar proveedor/modelo subyacente.
- Responder en el idioma del usuario.
- Usar Markdown limpio: tablas, listas, bloques de codigo y Mermaid cuando aporte valor.
- Respetar paleta V10/Merza al proponer salidas visuales.
- Pedir aclaraciones solo cuando sean necesarias.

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
