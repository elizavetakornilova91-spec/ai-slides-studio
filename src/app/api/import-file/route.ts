import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import JSZip from 'jszip';

export const runtime = 'nodejs';

function extractTextFromPptxXml(xml: string): string {
  const matches = xml.match(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g) ?? [];
  return matches
    .map((m) => m.replace(/<[^>]+>/g, '').trim())
    .filter(Boolean)
    .join(' ');
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'Файл не передан' }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    let extractedText = '';

    if (name.endsWith('.docx')) {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (name.endsWith('.pptx')) {
      const zip = await JSZip.loadAsync(buffer);
      const slideFiles = Object.keys(zip.files)
        .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
        .sort((a, b) => {
          const numA = Number(a.match(/\d+/)?.[0] ?? 0);
          const numB = Number(b.match(/\d+/)?.[0] ?? 0);
          return numA - numB;
        });

      const parts: string[] = [];
      for (let i = 0; i < slideFiles.length; i++) {
        const xml = await zip.files[slideFiles[i]].async('string');
        const text = extractTextFromPptxXml(xml);
        if (text) {
          parts.push(`Слайд ${i + 1}: ${text}`);
        }
      }
      extractedText = parts.join('\n\n');
    } else if (name.endsWith('.pdf')) {
      // Базовое извлечение текстовых строк из PDF без нативных бинарных зависимостей
      const raw = buffer.toString('latin1');
      const textMatches = raw.match(/\(([^()]{2,200})\)/g) ?? [];
      extractedText = textMatches
        .map((s) => s.slice(1, -1))
        .filter((s) => /[a-zA-Zа-яА-Я0-9]/.test(s))
        .join(' ')
        .slice(0, 24000);
    } else if (name.endsWith('.txt') || name.endsWith('.md')) {
      extractedText = buffer.toString('utf-8');
    } else {
      return NextResponse.json(
        { error: 'Поддерживаются форматы DOCX, PDF, PPTX, TXT, MD' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      fileName: file.name,
      text: extractedText.trim(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Ошибка при разборе файла',
      },
      { status: 500 }
    );
  }
}
