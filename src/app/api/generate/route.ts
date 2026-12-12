import { NextRequest } from 'next/server';
import { callLLM, LLMProvider } from '@/lib/llm';
import { Slide } from '@/types/presentation';

export const runtime = 'nodejs';

function sseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    topic?: string;
    slideCount?: number;
    preferredProvider?: LLMProvider;
    sourceText?: string;
    mode?: 'preserve' | 'restructure';
  };

  const topic = body.topic?.trim() || 'Презентация';
  const slideCount = Math.max(3, Math.min(30, Number(body.slideCount) || 6));
  const preferredProvider = body.preferredProvider ?? 'auto';

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const systemPrompt = `Ты — архитектор презентаций премиум-уровня (без «нейрослопа»).
Верни строго JSON-объект вида:
{
  "title": "Заголовок презентации",
  "slides": [
    {
      "layout": "title" | "columns-2" | "columns-3" | "quote" | "big-number" | "comparison" | "timeline" | "chart-focus" | "table-focus" | "image-split",
      "title": "Заголовок слайда",
      "blocks": [
        { "type": "heading" | "text" | "quote" | "metric", "content": "Текст", "fontSize": 18 }
      ]
    }
  ]
}
Сгенерируй ровно ${slideCount} слайдов. Пиши кратко, ёмко, структурировано.`;

        const userPrompt = body.sourceText
          ? `Режим: ${body.mode === 'preserve' ? 'Сохранить исходные формулировки максимально близко к тексту' : 'Переработать и структурировать материал'}.\n\nМатериал:\n${body.sourceText.slice(0, 24000)}`
          : `Тема презентации: ${topic}. Количество слайдов: ${slideCount}.`;

        const llmRes = await callLLM({
          task: 'complex',
          preferredProvider,
          systemPrompt,
          userPrompt,
          jsonMode: true,
        });

        const parsed = JSON.parse(llmRes.text) as {
          title?: string;
          slides?: Array<{
            layout?: Slide['layout'];
            title?: string;
            blocks?: Array<{
              type?: 'heading' | 'text' | 'quote' | 'metric';
              content?: string;
              fontSize?: number;
            }>;
          }>;
        };

        const slidesList = parsed.slides ?? [];
        controller.enqueue(
          encoder.encode(
            sseEvent('meta', {
              title: parsed.title || topic,
              total: slidesList.length,
              providerUsed: llmRes.providerUsed,
              fallbackUsed: llmRes.fallbackUsed,
            })
          )
        );

        for (let i = 0; i < slidesList.length; i++) {
          const raw = slidesList[i];
          const slide: Slide = {
            id: `slide-${Date.now()}-${i}`,
            order: i,
            layout: raw.layout || (i === 0 ? 'title' : 'columns-2'),
            title: raw.title || `Слайд ${i + 1}`,
            blocks: (raw.blocks ?? []).map((b, bIdx) => ({
              id: `block-${Date.now()}-${i}-${bIdx}`,
              type: b.type || 'text',
              content: b.content || '',
              fontSize: b.fontSize ?? (b.type === 'heading' ? 36 : 18),
            })),
          };
          controller.enqueue(encoder.encode(sseEvent('slide', slide)));
          await new Promise((r) => setTimeout(r, 90));
        }

        controller.enqueue(encoder.encode(sseEvent('done', { ok: true })));
        controller.close();
      } catch (err) {
        controller.enqueue(
          encoder.encode(
            sseEvent('error', {
              message:
                err instanceof Error ? err.message : 'Ошибка генерации презентации',
            })
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
