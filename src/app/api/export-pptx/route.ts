import { NextRequest, NextResponse } from 'next/server';
import PptxGenJS from 'pptxgenjs';
import { Presentation, PresentationStyle } from '@/types/presentation';

export const runtime = 'nodejs';

function cleanHex(hex: string): string {
  return hex.replace('#', '').slice(0, 6) || 'FFFFFF';
}

export async function POST(req: NextRequest) {
  try {
    const { presentation, style } = (await req.json()) as {
      presentation: Presentation;
      style: PresentationStyle;
    };

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    pptx.title = presentation.title;

    for (const slideData of presentation.slides.slice(0, 30)) {
      const slide = pptx.addSlide();
      slide.background = { color: cleanHex(style.bgSlide) };

      if (style.accentBar) {
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 10,
          h: 0.08,
          fill: { color: cleanHex(style.accent) },
        });
      }

      let cursorY = 0.45;
      if (slideData.layout !== 'title' && slideData.title) {
        slide.addText(slideData.title, {
          x: 0.6,
          y: cursorY,
          w: 8.8,
          h: 0.65,
          fontSize: 24,
          bold: true,
          color: cleanHex(style.textPrimary),
          fontFace: 'Arial',
        });
        cursorY += 0.8;
      }

      for (const block of slideData.blocks) {
        if (block.type === 'chart' && block.chartData) {
          const chartType =
            block.chartData.kind === 'line'
              ? pptx.ChartType.line
              : block.chartData.kind === 'pie'
                ? pptx.ChartType.pie
                : pptx.ChartType.bar;

          slide.addChart(
            chartType,
            [
              {
                name: block.chartData.seriesName || 'Данные',
                labels: block.chartData.labels,
                values: block.chartData.values,
              },
            ],
            {
              x: 0.6,
              y: cursorY,
              w: 8.8,
              h: 2.8,
            }
          );
          cursorY += 2.95;
        } else if (block.type === 'table' && block.tableData) {
          const rows = [
            block.tableData.headers.map((h) => ({
              text: h,
              options: { bold: true, fill: { color: cleanHex(style.bgCard) } },
            })),
            ...block.tableData.rows.map((r) =>
              r.map((cell) => ({ text: cell }))
            ),
          ];
          slide.addTable(rows, {
            x: 0.6,
            y: cursorY,
            w: 8.8,
            fontSize: 12,
            color: cleanHex(style.textPrimary),
            border: { pt: 1, color: cleanHex(style.border) },
          });
          cursorY += 2.2;
        } else {
          const fontSize = Math.max(
            11,
            Math.min(44, Math.round((block.fontSize ?? 18) * 0.75))
          );
          slide.addText(block.content || '', {
            x: 0.6,
            y: slideData.layout === 'title' ? 2.0 + cursorY * 0.5 : cursorY,
            w: 8.8,
            h: 1.1,
            fontSize,
            bold: block.fontWeight === 'bold' || block.type === 'heading',
            italic: block.fontStyle === 'italic',
            align: block.textAlign ?? 'left',
            color: cleanHex(
              block.type === 'heading' ? style.textPrimary : style.textSecondary
            ),
            fontFace: 'Arial',
          });
          cursorY += 1.2;
        }
      }
    }

    const buffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': 'attachment; filename="presentation.pptx"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка экспорта PPTX' },
      { status: 500 }
    );
  }
}
