import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { PdfConfig } from './config.js';
import { generateInformePdf } from './pdf.js';
import { putFile } from './store.js';

const cellSchema = z.union([z.string(), z.number(), z.null()]);

const sanitizeFilename = (titulo: string): string => {
  const base = titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `informe-v10-${base || 'datos'}.pdf`;
};

export const registerTools = (server: McpServer, config: PdfConfig): void => {
  server.tool(
    'generar_informe_pdf',
    'Genera un PDF con la plantilla corporativa V10 (cabecera azul con logo, pie con fecha). Sirve para informes de datos (columnas+filas) Y para documentos de texto libre (contenido). SIEMPRE debes llamar a esta herramienta antes de dar cualquier enlace de descarga. Devuelve un enlace markdown YA construido [📄 Descargar PDF](http://...): copialo TAL CUAL en tu respuesta. El href siempre empieza por http:// — nunca lo recortes, no lo hagas relativo, no inventes nombres de archivo ni URLs.',
    {
      titulo: z.string().describe('Titulo del documento, ej. "Usuarios activos".'),
      contenido: z
        .string()
        .optional()
        .describe('Texto libre del documento (parrafos separados por lineas en blanco). Usar cuando el PDF no es tabular.'),
      columnas: z.array(z.string()).optional().describe('Nombres de las columnas de la tabla (para informes de datos).'),
      filas: z
        .array(z.array(cellSchema))
        .optional()
        .describe('Filas de datos; cada fila es un array de valores en el mismo orden que columnas.'),
      resumen: z
        .string()
        .optional()
        .describe('Resumen opcional de una o dos frases que aparece antes del contenido/tabla.'),
    },
    async ({ titulo, contenido, columnas, filas, resumen }) => {
      const hasTable = (columnas?.length ?? 0) > 0 && (filas?.length ?? 0) > 0;
      if (!hasTable && !contenido) {
        return {
          content: [
            {
              type: 'text' as const,
              text: 'Debes indicar "contenido" (texto libre) o "columnas"+"filas" (tabla de datos).',
            },
          ],
          isError: true,
        };
      }
      const buffer = await generateInformePdf({ titulo, contenido, columnas, filas, resumen });
      const id = putFile(buffer, sanitizeFilename(titulo), config.ttlMinutes);
      const url = `${config.publicUrl}/files/${id}.pdf`;
      return {
        content: [
          {
            type: 'text' as const,
            text:
              `PDF generado correctamente. Valido ${config.ttlMinutes} minutos.\n` +
              `Enlace markdown listo — copialo TAL CUAL en tu respuesta, sin modificar el href:\n` +
              `[📄 Descargar PDF](${url})\n` +
              `El href empieza por http:// y termina en /files/<uuid>.pdf. No lo recortes ni lo hagas relativo.`,
          },
        ],
      };
    },
  );
};
