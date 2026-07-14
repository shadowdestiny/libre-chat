import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const dir = path.dirname(fileURLToPath(import.meta.url));
const LOGO_PATH = path.join(dir, '..', 'assets', 'logo-v10.png');
const hasLogo = fs.existsSync(LOGO_PATH);

const V10_BLUE = '#003592';
const V10_TEAL = '#00B0AB';
const WARM_GRAY = '#E1E0DC';
const ZEBRA = '#F5F5F5';
const TEXT = '#212121';

export interface InformeData {
  titulo: string;
  columnas?: string[];
  filas?: (string | number | null)[][];
  resumen?: string;
  contenido?: string;
}

const cell = (value: string | number | null): string => {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value);
};

const formatFecha = (): string => {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
};

export const generateInformePdf = (data: InformeData): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const left = doc.page.margins.left;

    // Cabecera de marca
    doc.rect(0, 0, doc.page.width, 70).fill(V10_BLUE);
    let textX = left;
    if (hasLogo) {
      const logoSize = 44;
      doc.image(LOGO_PATH, left, 13, { width: logoSize, height: logoSize });
      textX = left + logoSize + 14;
    }
    doc
      .fillColor('#ffffff')
      .fontSize(18)
      .font('Helvetica-Bold')
      .text('Informe V10', textX, 18);
    doc
      .fontSize(12)
      .font('Helvetica')
      .text(data.titulo, textX, 42, { width: doc.page.width - textX - doc.page.margins.right });
    doc.rect(0, 70, doc.page.width, 3).fill(V10_TEAL);

    doc.y = 90;
    doc.fillColor(TEXT);

    if (data.resumen) {
      doc.fontSize(10).font('Helvetica').text(data.resumen, left, doc.y, { width: pageWidth });
      doc.moveDown(0.8);
    }

    if (data.contenido) {
      doc.fontSize(11).font('Helvetica').fillColor(TEXT);
      for (const paragraph of data.contenido.split(/\n{2,}/)) {
        doc.text(paragraph.trim(), left, doc.y, { width: pageWidth, lineGap: 3 });
        doc.moveDown(0.6);
      }
      doc.moveDown(0.4);
    }

    if (data.columnas?.length && data.filas) {
      drawTable(doc, data.columnas, data.filas, left, pageWidth);
    }

    // Pie con fecha en todas las paginas
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footerY = doc.page.height - 30;
      doc
        .fontSize(8)
        .fillColor('#6B6B6B')
        .font('Helvetica')
        .text(
          `Generado el ${formatFecha()} — V10 Solutions`,
          left,
          footerY,
          { width: pageWidth, align: 'left' },
        );
      doc.text(`Pagina ${i - range.start + 1} de ${range.count}`, left, footerY, {
        width: pageWidth,
        align: 'right',
      });
    }

    doc.end();
  });
};

const drawTable = (
  doc: PDFKit.PDFDocument,
  columnas: string[],
  filas: (string | number | null)[][],
  left: number,
  pageWidth: number,
): void => {
  const colCount = columnas.length || 1;
  const colWidth = pageWidth / colCount;
  const rowHeight = 22;
  const headerHeight = 24;

  const drawHeader = (y: number): number => {
    doc.rect(left, y, pageWidth, headerHeight).fill(V10_BLUE);
    doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold');
    columnas.forEach((col, i) => {
      doc.text(cell(col), left + i * colWidth + 5, y + 7, {
        width: colWidth - 10,
        ellipsis: true,
      });
    });
    return y + headerHeight;
  };

  let y = drawHeader(doc.y);

  doc.font('Helvetica').fontSize(8).fillColor(TEXT);
  filas.forEach((fila, rowIndex) => {
    if (y + rowHeight > doc.page.height - doc.page.margins.bottom - 30) {
      doc.addPage();
      y = drawHeader(doc.page.margins.top);
      doc.font('Helvetica').fontSize(8).fillColor(TEXT);
    }
    if (rowIndex % 2 === 1) {
      doc.rect(left, y, pageWidth, rowHeight).fill(ZEBRA);
      doc.fillColor(TEXT);
    }
    for (let i = 0; i < colCount; i++) {
      doc.text(cell(fila[i]), left + i * colWidth + 5, y + 6, {
        width: colWidth - 10,
        ellipsis: true,
      });
    }
    y += rowHeight;
  });

  // Borde exterior de la tabla
  const totalHeight = y - (doc.y ?? 0);
  doc.rect(left, doc.y, pageWidth, 0).stroke(WARM_GRAY);
  void totalHeight;
  doc.y = y + 10;
};
