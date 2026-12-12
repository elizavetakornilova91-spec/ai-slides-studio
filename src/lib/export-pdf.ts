import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { Presentation, PresentationStyle } from '@/types/presentation';

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2) || 'ff', 16) / 255;
  const g = parseInt(clean.slice(2, 4) || 'ff', 16) / 255;
  const b = parseInt(clean.slice(4, 6) || 'ff', 16) / 255;
  return rgb(r, g, b);
}

export async function exportPresentationToPDF(
  presentation: Presentation,
  style: PresentationStyle
): Promise<void> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  // Загружаем кириллический шрифт Roboto для векторного выделяемого текста
  const fontRes = await fetch(
    'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/fonts/Roboto/Roboto-Regular.ttf'
  );
  const fontBytes = await fontRes.arrayBuffer();
  const customFont = await pdfDoc.embedFont(fontBytes);

  const pageWidth = 960;
  const pageHeight = 540; // 16:9

  for (const slideData of presentation.slides.slice(0, 30)) {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Векторный фон слайда
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageWidth,
      height: pageHeight,
      color: hexToRgb(style.bgSlide),
    });

    if (style.accentBar) {
      page.drawRectangle({
        x: 0,
        y: pageHeight - 8,
        width: pageWidth,
        height: 8,
        color: hexToRgb(style.accent),
      });
    }

    let cursorY = pageHeight - 64;

    if (slideData.layout !== 'title' && slideData.title) {
      page.drawText(slideData.title, {
        x: 56,
        y: cursorY,
        size: 26,
        font: customFont,
        color: hexToRgb(style.textPrimary),
        maxWidth: pageWidth - 112,
      });
      cursorY -= 56;
    }

    for (const block of slideData.blocks) {
      if (cursorY < 60) break;
      const text =
        block.type === 'table' && block.tableData
          ? [
              block.tableData.headers.join(' | '),
              ...block.tableData.rows.map((r) => r.join(' | ')),
            ].join('\n')
          : block.type === 'chart' && block.chartData
            ? `График: ${block.chartData.labels
                .map((l, i) => `${l}: ${block.chartData?.values[i] ?? 0}`)
                .join(', ')}`
            : block.content || '';

      const size = Math.max(11, Math.min(36, block.fontSize ?? 16));
      page.drawText(text, {
        x: 56,
        y: cursorY,
        size,
        font: customFont,
        color: hexToRgb(
          block.type === 'heading' ? style.textPrimary : style.textSecondary
        ),
        maxWidth: pageWidth - 112,
        lineHeight: size * 1.35,
      });
      cursorY -= Math.max(48, text.split('\n').length * size * 1.5 + 16);
    }
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], {
    type: 'application/pdf',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${presentation.title || 'presentation'}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
