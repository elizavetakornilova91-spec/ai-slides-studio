import { NextRequest, NextResponse } from 'next/server';
import { callLLM, LLMProvider } from '@/lib/llm';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      scope: 'block' | 'slide' | 'presentation';
      instruction: string;
      targetData: unknown;
      preferredProvider?: LLMProvider;
    };

    if (!body.instruction?.trim()) {
      return NextResponse.json(
        { error: 'Инструкция не может быть пустой' },
        { status: 400 }
      );
    }

    const systemPrompt = `Ты — точный AI-редактор презентаций.
Тебе передана область редактирования (${body.scope}), текущие JSON-данные и команда пользователя.
Верни строго JSON с той же структурой, что и targetData, применённой командой. Никаких лишних комментариев.`;

    const userPrompt = `Команда: ${body.instruction}\n\nТекущие данные (targetData):\n${JSON.stringify(body.targetData)}`;

    const llmRes = await callLLM({
      task: 'fast',
      preferredProvider: body.preferredProvider ?? 'auto',
      systemPrompt,
      userPrompt,
      jsonMode: true,
    });

    const updatedData = JSON.parse(llmRes.text);
    return NextResponse.json({
      updatedData,
      providerUsed: llmRes.providerUsed,
      fallbackUsed: llmRes.fallbackUsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Ошибка AI-редактирования',
      },
      { status: 500 }
    );
  }
}
