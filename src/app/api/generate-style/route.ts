import { NextRequest, NextResponse } from 'next/server';
import { callLLM, LLMProvider } from '@/lib/llm';
import { PresentationStyle } from '@/types/presentation';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      prompt: string;
      preferredProvider?: LLMProvider;
    };

    if (!body.prompt?.trim()) {
      return NextResponse.json(
        { error: 'Опишите желаемый стиль' },
        { status: 400 }
      );
    }

    const systemPrompt = `Ты — арт-директор. Создай стиль презентации по описанию пользователя с высоким контрастом и отличной читаемостью.
Верни строго JSON:
{
  "name": "Короткое название стиля",
  "description": "Описание в 1 предложение",
  "bgSlide": "#hex",
  "bgCard": "#hex",
  "textPrimary": "#hex",
  "textSecondary": "#hex",
  "accent": "#hex",
  "border": "#hex",
  "fontHeading": "var(--font-sans) или Georgia, serif или ui-monospace, monospace",
  "fontBody": "var(--font-sans)",
  "radius": "0px | 4px | 8px | 12px | 16px",
  "cardShadow": "none или 0 4px 16px rgba(0,0,0,0.08)",
  "layoutDensity": "compact | balanced | airy",
  "accentBar": true | false
}`;

    const llmRes = await callLLM({
      task: 'fast',
      preferredProvider: body.preferredProvider ?? 'auto',
      systemPrompt,
      userPrompt: `Создай стиль: ${body.prompt}`,
      jsonMode: true,
    });

    const parsed = JSON.parse(llmRes.text) as Partial<PresentationStyle>;
    const customStyle: PresentationStyle = {
      id: `custom-style-${Date.now()}`,
      name: parsed.name || 'Свой стиль',
      description: parsed.description || body.prompt,
      isCustom: true,
      bgSlide: parsed.bgSlide || '#FFFFFF',
      bgCard: parsed.bgCard || '#F8FAFC',
      textPrimary: parsed.textPrimary || '#0F172A',
      textSecondary: parsed.textSecondary || '#475569',
      accent: parsed.accent || '#2563EB',
      border: parsed.border || '#E2E8F0',
      fontHeading: parsed.fontHeading || 'var(--font-sans)',
      fontBody: parsed.fontBody || 'var(--font-sans)',
      radius: parsed.radius || '8px',
      cardShadow: parsed.cardShadow || 'none',
      layoutDensity: parsed.layoutDensity || 'balanced',
      accentBar: parsed.accentBar ?? true,
    };

    return NextResponse.json({ style: customStyle });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ошибка генерации стиля' },
      { status: 500 }
    );
  }
}
