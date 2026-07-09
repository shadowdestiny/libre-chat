# Personalizacion V10 Assistant

## Objetivo

He dejado esta instancia para que se presente como `V10 Assistant`, no como LibreChat ni como el proveedor real del modelo. La personalizacion queda repartida en:

- `.env`: titulo, secretos locales, claves de proveedor y tema RGB.
- `v10.env.example`: plantilla sin secretos para recrear el `.env`.
- `librechat.yaml`: endpoints visibles, model specs e instrucciones de sistema.
- `docker-compose.override.yml`: build local y volumen de configuracion.
- `client/src/style.css`: ajustes visuales de marca para la interfaz y Markdown.
- `client/public/assets/logo-v10.png`: logo corporativo de V10 usado como fuente para los iconos.
- `client/public/assets/logo.svg`: wrapper del logo que usa LibreChat en login y endpoints/agentes.
- `client/public/assets/favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon-180x180.png`, `icon-192x192.png` y `maskable-icon.png`: iconos de navegador/PWA generados desde el logo V10.

## Paleta

La paleta sale del manual de marca en `Marca/Manual Uso de Marca V10.pdf` y coincide con Merza:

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
3. Ejecutar:

```powershell
docker compose up -d --build
```

3. Abrir `http://localhost:3080`.

Los datos quedan persistidos en:

- `data-node/` para MongoDB.
- `meili_data_v1.35.1/` para Meilisearch.
- volumen Docker `libre-chat_v10_pgdata` para pgvector/RAG.
- `uploads/`, `images/`, `logs/` como bind mounts locales.

## Enlaces legales

He apuntado las secciones legales de LibreChat a la web publica de Grupo V10:

- Privacidad: `https://grupov10.com/politica-de-privacidad/`
- Terminos de uso / aviso legal: `https://grupov10.com/aviso-legal/`
