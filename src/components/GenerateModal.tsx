'use client';

import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { LLMProvider } from '@/lib/llm';
import { Presentation, Slide } from '@/types/presentation';

interface GenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferredProvider: LLMProvider;
  onChangeProvider: (p: LLMProvider) => void;
  onStartPresentation: (pres: Presentation) => void;
  onAppendSlide: (presId: string, slide: Slide) => void;
}

export function GenerateModal({
  isOpen,
  onClose,
  preferredProvider,
  onChangeProvider,
  onStartPresentation,
  onAppendSlide,
}: GenerateModalProps) {
  const [topic, setTopic] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [sourceMode, setSourceMode] = useState<'preserve' | 'restructure'>('restructure');
  const [inputTab, setInputTab] = useState<'topic' | 'materials'>('topic');
  const [slideCount, setSlideCount] = useState(6);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusText(`Читаю файл ${file.name}...`);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/import-file', { method: 'POST', body: formData });
      const json = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(json.error || 'Ошибка импорта');
      setSourceText(json.text || '');
      if (!topic) setTopic(file.name.replace(/\.[^.]+$/, ''));
      setStatusText(`Файл ${file.name} загружен`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка импорта');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;
    if (inputTab === 'topic' && !topic.trim()) return;
    if (inputTab === 'materials' && !sourceText.trim()) return;

    setIsGenerating(true);
    setError(null);
    setStatusText('Проектирую структуру презентации...');

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim() || 'Презентация из материалов',
          slideCount,
          preferredProvider,
          ...(inputTab === 'materials'
            ? { sourceText: sourceText.trim(), mode: sourceMode }
            : {}),
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error('Не удалось запустить поток генерации');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const createdPresId = `pres-${Date.now()}`;
      let initialized = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';

        for (const chunk of parts) {
          const eventMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          const eventName = eventMatch[1].trim();
          const payload = JSON.parse(dataMatch[1]);

          if (eventName === 'meta') {
            setStatusText(
              `Генерация (${payload.providerUsed}${payload.fallbackUsed ? ', fallback' : ''}): 0 / ${payload.total}`
            );
            const pres: Presentation = {
              id: createdPresId,
              title: payload.title || topic.trim(),
              styleId: 'swiss-minimal',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              slides: [],
            };
            onStartPresentation(pres);
            initialized = true;
          } else if (eventName === 'slide') {
            if (initialized) {
              onAppendSlide(createdPresId, payload as Slide);
              setStatusText(`Получен слайд ${(payload as Slide).order + 1}...`);
            }
          } else if (eventName === 'error') {
            throw new Error(payload.message || 'Ошибка генерации');
          } else if (eventName === 'done') {
            onClose();
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка генерации');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold">Генерация презентации AI</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => setInputTab('topic')}
            className={`rounded-lg py-1.5 text-xs font-medium ${
              inputTab === 'topic' ? 'bg-[var(--bg-panel)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            По теме
          </button>
          <button
            type="button"
            onClick={() => setInputTab('materials')}
            className={`rounded-lg py-1.5 text-xs font-medium ${
              inputTab === 'materials' ? 'bg-[var(--bg-panel)] shadow-sm' : 'text-[var(--text-muted)]'
            }`}
          >
            Из материалов (DOCX/PDF/PPTX)
          </button>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          {inputTab === 'topic' ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                Тема или промпт
              </label>
              <textarea
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Например: Стратегия выхода SaaS-продукта на рынок B2B в 2026 году"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-transparent p-3 text-sm outline-none focus:border-blue-600"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <label className="cursor-pointer rounded-xl border border-dashed border-blue-500/60 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50/40">
                  Загрузить DOCX / PDF / PPTX
                  <input
                    type="file"
                    accept=".docx,.pdf,.pptx,.txt,.md"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </label>
                <select
                  value={sourceMode}
                  onChange={(e) =>
                    setSourceMode(e.target.value as 'preserve' | 'restructure')
                  }
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-2 text-xs outline-none"
                >
                  <option value="restructure">Переработать с AI</option>
                  <option value="preserve">Сохранить формулировки</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Вставьте исходный текст или загрузите файл выше..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-transparent p-3 text-xs outline-none focus:border-blue-600"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                Количество слайдов: {slideCount}
              </label>
              <input
                type="range"
                min={3}
                max={30}
                value={slideCount}
                onChange={(e) => setSlideCount(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                LLM-модель
              </label>
              <select
                value={preferredProvider}
                onChange={(e) => onChangeProvider(e.target.value as LLMProvider)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 text-xs outline-none focus:border-blue-600"
              >
                <option value="auto">Auto (Smart Routing)</option>
                <option value="gemini">Gemini Hydrogen</option>
                <option value="groq">Groq (GPT)</option>
              </select>
            </div>
          </div>

          {statusText && (
            <p className="text-xs font-medium text-blue-600">{statusText}</p>
          )}
          {error && (
            <p className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-600 dark:bg-rose-950/40">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:bg-[var(--bg-subtle)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isGenerating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isGenerating ? 'Генерация...' : 'Создать презентацию'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
