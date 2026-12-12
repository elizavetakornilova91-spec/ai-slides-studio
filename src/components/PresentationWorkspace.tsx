'use client';

import React, { useEffect, useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutGrid,
  Loader2,
  Maximize2,
  Moon,
  Palette,
  Plus,
  Redo2,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { LLMProvider } from '@/lib/llm';
import { Presentation, PresentationStyle, Slide } from '@/types/presentation';
import { BUILTIN_STYLES, LAYOUT_GALLERY } from '@/lib/styles';
import { exportPresentationToPPTX } from '@/lib/export-pptx';
import { exportPresentationToPDF } from '@/lib/export-pdf';
import { SlideCanvas } from './SlideCanvas';

interface PresentationWorkspaceProps {
  presentation: Presentation;
  darkMode: boolean;
  preferredProvider: LLMProvider;
  customStyles: PresentationStyle[];
  onChangeProvider: (p: LLMProvider) => void;
  onAddCustomStyle: (s: PresentationStyle) => void;
  onDeleteCustomStyle: (id: string) => void;
  onToggleDarkMode: () => void;
  onBack: () => void;
  onChangePresentation: (updated: Presentation) => void;
}

function SortableSlideThumb({
  slide,
  index,
  isActive,
  onSelect,
  onDelete,
}: {
  slide: Slide;
  index: number;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: slide.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onSelect}
      className={`group relative cursor-pointer rounded-xl border p-2.5 transition ${
        isActive
          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
          : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] hover:border-blue-400/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
          {index + 1}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="opacity-0 transition group-hover:opacity-100 text-rose-500 hover:text-rose-600"
          title="Удалить слайд"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-1 line-clamp-2 text-xs font-medium text-[var(--text-main)]">
        {slide.title || 'Без названия'}
      </p>
    </div>
  );
}

export function PresentationWorkspace({
  presentation,
  darkMode,
  preferredProvider,
  customStyles,
  onChangeProvider,
  onAddCustomStyle,
  onDeleteCustomStyle,
  onToggleDarkMode,
  onBack,
  onChangePresentation,
}: PresentationWorkspaceProps) {
  const [activeSlideId, setActiveSlideId] = useState<string>(
    presentation.slides[0]?.id ?? ''
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'layouts' | 'styles' | 'ai'>('layouts');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [past, setPast] = useState<Presentation[]>([]);
  const [future, setFuture] = useState<Presentation[]>([]);

  // AI-редактор
  const [aiScope, setAiScope] = useState<'block' | 'slide' | 'presentation'>('slide');
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<{
    before: string;
    after: string;
    updatedPresentation: Presentation;
  } | null>(null);

  // Кастомный стиль
  const [stylePrompt, setStylePrompt] = useState('');
  const [styleLoading, setStyleLoading] = useState(false);

  const applyChange = (updated: Presentation) => {
    setPast((prev) => [...prev.slice(-29), presentation]);
    setFuture([]);
    onChangePresentation(updated);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [presentation, ...prev]);
    onChangePresentation(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev, presentation]);
    onChangePresentation(next);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const activeSlide =
    presentation.slides.find((s) => s.id === activeSlideId) ??
    presentation.slides[0];

  const allStyles = [...BUILTIN_STYLES, ...customStyles];
  const activeStyle =
    allStyles.find((s) => s.id === presentation.styleId) ?? BUILTIN_STYLES[0];

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = presentation.slides.findIndex((s) => s.id === activeSlide?.id);
      if (e.key === 'Escape') setIsFullscreen(false);
      if (e.key === 'ArrowRight' && idx < presentation.slides.length - 1) {
        setActiveSlideId(presentation.slides[idx + 1].id);
      }
      if (e.key === 'ArrowLeft' && idx > 0) {
        setActiveSlideId(presentation.slides[idx - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, activeSlide, presentation.slides]);

  const handleSlideDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = presentation.slides.findIndex((s) => s.id === active.id);
    const newIndex = presentation.slides.findIndex((s) => s.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(presentation.slides, oldIndex, newIndex).map(
      (s, idx) => ({ ...s, order: idx })
    );
    applyChange({
      ...presentation,
      updatedAt: Date.now(),
      slides: reordered,
    });
  };

  const handleUpdateSlide = (slideId: string, patch: Partial<Slide>) => {
    applyChange({
      ...presentation,
      updatedAt: Date.now(),
      slides: presentation.slides.map((s) =>
        s.id === slideId ? { ...s, ...patch } : s
      ),
    });
  };

  const handleAddSlide = () => {
    const newSlide: Slide = {
      id: `slide-${Date.now()}`,
      order: presentation.slides.length,
      layout: 'columns-2',
      title: 'Новый слайд',
      blocks: [
        {
          id: `block-${Date.now()}-1`,
          type: 'text',
          content: 'Левая колонка — кликните для редактирования',
          fontSize: 18,
        },
        {
          id: `block-${Date.now()}-2`,
          type: 'text',
          content: 'Правая колонка — кликните для редактирования',
          fontSize: 18,
        },
      ],
    };
    onChangePresentation({
      ...presentation,
      updatedAt: Date.now(),
      slides: [...presentation.slides, newSlide],
    });
    setActiveSlideId(newSlide.id);
    setSelectedBlockId(null);
  };

  const handleDeleteSlide = (slideId: string) => {
    if (presentation.slides.length <= 1) return;
    const filtered = presentation.slides
      .filter((s) => s.id !== slideId)
      .map((s, idx) => ({ ...s, order: idx }));
    onChangePresentation({
      ...presentation,
      updatedAt: Date.now(),
      slides: filtered,
    });
    if (activeSlideId === slideId) {
      setActiveSlideId(filtered[0].id);
    }
  };

  const handleRunAiEdit = async () => {
    if (!aiInstruction.trim() || !activeSlide) return;
    setAiLoading(true);
    setAiError(null);
    setAiPreview(null);

    const targetBlock = activeSlide.blocks.find((b) => b.id === selectedBlockId);
    const effectiveScope =
      aiScope === 'block' && !targetBlock ? 'slide' : aiScope;

    const targetData =
      effectiveScope === 'block'
        ? targetBlock
        : effectiveScope === 'slide'
          ? activeSlide
          : presentation.slides;

    try {
      const res = await fetch('/api/edit-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope: effectiveScope,
          instruction: aiInstruction.trim(),
          targetData,
          preferredProvider,
        }),
      });
      const json = (await res.json()) as {
        updatedData?: unknown;
        error?: string;
      };
      if (!res.ok || !json.updatedData) {
        throw new Error(json.error || 'Ошибка AI-редактора');
      }

      let updatedPres: Presentation = presentation;
      if (effectiveScope === 'block' && targetBlock) {
        const nextBlock = json.updatedData as typeof targetBlock;
        updatedPres = {
          ...presentation,
          updatedAt: Date.now(),
          slides: presentation.slides.map((s) =>
            s.id === activeSlide.id
              ? {
                  ...s,
                  blocks: s.blocks.map((b) =>
                    b.id === targetBlock.id ? { ...b, ...nextBlock } : b
                  ),
                }
              : s
          ),
        };
      } else if (effectiveScope === 'slide') {
        const nextSlide = json.updatedData as Slide;
        updatedPres = {
          ...presentation,
          updatedAt: Date.now(),
          slides: presentation.slides.map((s) =>
            s.id === activeSlide.id ? { ...s, ...nextSlide } : s
          ),
        };
      } else {
        const nextSlides = json.updatedData as Slide[];
        updatedPres = {
          ...presentation,
          updatedAt: Date.now(),
          slides: nextSlides,
        };
      }

      setAiPreview({
        before: JSON.stringify(targetData, null, 2).slice(0, 350),
        after: JSON.stringify(json.updatedData, null, 2).slice(0, 350),
        updatedPresentation: updatedPres,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Ошибка AI');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateCustomStyle = async () => {
    if (!stylePrompt.trim()) return;
    setStyleLoading(true);
    try {
      const res = await fetch('/api/generate-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: stylePrompt.trim(), preferredProvider }),
      });
      const json = (await res.json()) as {
        style?: PresentationStyle;
        error?: string;
      };
      if (res.ok && json.style) {
        onAddCustomStyle(json.style);
        applyChange({
          ...presentation,
          styleId: json.style.id,
          updatedAt: Date.now(),
        });
        setStylePrompt('');
      }
    } finally {
      setStyleLoading(false);
    }
  };

  if (isFullscreen && activeSlide) {
    const currentIdx = presentation.slides.findIndex(
      (s) => s.id === activeSlide.id
    );
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black p-4 md:p-10">
        <button
          type="button"
          onClick={() => setIsFullscreen(false)}
          className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          title="Выйти (Esc)"
        >
          <X className="h-5 w-5" />
        </button>

        <SlideCanvas
          slide={activeSlide}
          styleConfig={activeStyle}
          selectedBlockId={null}
          onSelectBlock={() => {}}
          onUpdateSlide={() => {}}
          readOnly
        />

        <div className="mt-6 flex items-center gap-4 text-white">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={() =>
              setActiveSlideId(presentation.slides[currentIdx - 1].id)
            }
            className="rounded-lg bg-white/10 p-2 disabled:opacity-30 hover:bg-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-sm tabular-nums">
            {currentIdx + 1} / {presentation.slides.length}
          </span>
          <button
            type="button"
            disabled={currentIdx >= presentation.slides.length - 1}
            onClick={() =>
              setActiveSlideId(presentation.slides[currentIdx + 1].id)
            }
            className="rounded-lg bg-white/10 p-2 disabled:opacity-30 hover:bg-white/20"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-[var(--bg-app)] text-[var(--text-main)]">
      {/* Верхний тулбар */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Проекты
          </button>
          <div className="h-4 w-px bg-[var(--border-subtle)]" />
          <h1 className="max-w-[200px] truncate text-sm font-semibold sm:max-w-md">
            {presentation.title}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={preferredProvider}
            onChange={(e) => onChangeProvider(e.target.value as LLMProvider)}
            className="hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2 py-1.5 text-xs outline-none sm:block"
            title="Активная LLM-модель"
          >
            <option value="auto">LLM: Auto</option>
            <option value="gemini">Gemini Hydrogen</option>
            <option value="groq">Groq (GPT)</option>
          </select>
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] disabled:opacity-35 hover:bg-[var(--bg-subtle)]"
            title="Отменить (Undo)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] disabled:opacity-35 hover:bg-[var(--bg-subtle)]"
            title="Повторить (Redo)"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <div className="h-4 w-px bg-[var(--border-subtle)]" />
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            title="Тема интерфейса"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => exportPresentationToPDF(presentation, activeStyle)}
            className="hidden items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)] sm:inline-flex"
            title="Векторный экспорт в PDF"
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => exportPresentationToPPTX(presentation, activeStyle)}
            className="hidden items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-subtle)] sm:inline-flex"
            title="Экспорт в редактируемый PPTX"
          >
            <Download className="h-3.5 w-3.5" />
            PPTX
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Просмотр
          </button>
        </div>
      </header>

      {/* 3-панельный адаптивный Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Левая панель: миниатюры слайдов */}
        <aside className="flex w-full shrink-0 flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] lg:w-60 lg:border-r lg:border-b-0">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Слайды ({presentation.slides.length})
            </span>
            <button
              type="button"
              onClick={handleAddSlide}
              className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]"
              title="Добавить слайд"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto p-3 lg:flex-col lg:overflow-y-auto">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleSlideDragEnd}
            >
              <SortableContext
                items={presentation.slides.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                {presentation.slides.map((slide, idx) => (
                  <div key={slide.id} className="w-40 shrink-0 lg:w-full">
                    <SortableSlideThumb
                      slide={slide}
                      index={idx}
                      isActive={slide.id === activeSlide?.id}
                      onSelect={() => {
                        setActiveSlideId(slide.id);
                        setSelectedBlockId(null);
                      }}
                      onDelete={() => handleDeleteSlide(slide.id)}
                    />
                  </div>
                ))}
              </SortableContext>
            </DndContext>
          </div>
        </aside>

        {/* Центр: Канвас слайда */}
        <main className="flex flex-1 items-center justify-center overflow-auto p-4 md:p-8">
          {activeSlide && (
            <SlideCanvas
              slide={activeSlide}
              styleConfig={activeStyle}
              selectedBlockId={selectedBlockId}
              onSelectBlock={setSelectedBlockId}
              onUpdateSlide={(patch) => handleUpdateSlide(activeSlide.id, patch)}
            />
          )}
        </main>

        {/* Правая панель: Галерея макетов, Стили и AI-редактор */}
        <aside className="flex w-full shrink-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] lg:w-72 lg:border-t-0 lg:border-l">
          <div className="grid grid-cols-3 border-b border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setRightTab('layouts')}
              className={`flex items-center justify-center gap-1 py-2.5 text-xs font-medium transition ${
                rightTab === 'layouts'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Макеты
            </button>
            <button
              type="button"
              onClick={() => setRightTab('styles')}
              className={`flex items-center justify-center gap-1 py-2.5 text-xs font-medium transition ${
                rightTab === 'styles'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Стили
            </button>
            <button
              type="button"
              onClick={() => setRightTab('ai')}
              className={`flex items-center justify-center gap-1 py-2.5 text-xs font-medium transition ${
                rightTab === 'ai'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {rightTab === 'layouts' && activeSlide && (
              <div className="grid grid-cols-2 gap-2">
                {LAYOUT_GALLERY.map((layout) => {
                  const isCurrent = activeSlide.layout === layout.id;
                  return (
                    <button
                      key={layout.id}
                      type="button"
                      onClick={() =>
                        handleUpdateSlide(activeSlide.id, { layout: layout.id })
                      }
                      className={`rounded-xl border p-2.5 text-left transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-[var(--border-subtle)] hover:border-blue-400/50'
                      }`}
                    >
                      <p className="text-xs font-semibold">{layout.label}</p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--text-muted)]">
                        {layout.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {rightTab === 'styles' && (
              <div className="flex flex-col gap-2.5">
                <div className="rounded-xl border border-[var(--border-subtle)] p-2.5">
                  <p className="mb-1.5 text-[11px] font-semibold">
                    Создать свой стиль по промпту
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      value={stylePrompt}
                      onChange={(e) => setStylePrompt(e.target.value)}
                      placeholder="Напр.: Киберпанк неон..."
                      className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-transparent px-2 py-1 text-xs outline-none"
                    />
                    <button
                      type="button"
                      disabled={styleLoading}
                      onClick={handleGenerateCustomStyle}
                      className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {styleLoading ? '...' : 'OK'}
                    </button>
                  </div>
                </div>

                {allStyles.map((st) => {
                  const isCurrent = presentation.styleId === st.id;
                  return (
                    <div
                      key={st.id}
                      onClick={() =>
                        applyChange({
                          ...presentation,
                          styleId: st.id,
                          updatedAt: Date.now(),
                        })
                      }
                      className={`flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                          : 'border-[var(--border-subtle)] hover:border-blue-400/50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          style={{
                            backgroundColor: st.bgSlide,
                            borderColor: st.border,
                          }}
                          className="flex h-10 w-12 shrink-0 items-center justify-center rounded-md border"
                        >
                          <span
                            style={{
                              color: st.textPrimary,
                              fontFamily: st.fontHeading,
                            }}
                            className="text-xs font-bold"
                          >
                            Aa
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">{st.name}</p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {st.description}
                          </p>
                        </div>
                      </div>
                      {st.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomStyle(st.id);
                          }}
                          className="rounded p-1 text-rose-500 hover:bg-rose-50"
                          title="Удалить стиль"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {rightTab === 'ai' && (
              <div className="flex flex-col gap-3">
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    Область редактирования
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['block', 'Блок'],
                        ['slide', 'Слайд'],
                        ['presentation', 'Вся'],
                      ] as const
                    ).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAiScope(val)}
                        className={`rounded-lg py-1.5 text-xs font-medium ${
                          aiScope === val
                            ? 'bg-blue-600 text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={aiInstruction}
                  onChange={(e) => setAiInstruction(e.target.value)}
                  placeholder="Напр.: Сократи текст вдвое или переведи на английский"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-transparent p-2.5 text-xs outline-none focus:border-blue-600"
                />

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleRunAiEdit}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {aiLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Предпросмотр правок
                </button>

                {aiError && (
                  <p className="rounded-lg bg-rose-50 p-2 text-[11px] text-rose-600">
                    {aiError}
                  </p>
                )}

                {aiPreview && (
                  <div className="flex flex-col gap-2 rounded-xl border border-blue-500/40 bg-blue-50/40 p-2.5 text-[11px] dark:bg-blue-950/20">
                    <p className="font-semibold">Сравнение «До и После»:</p>
                    <div className="max-h-24 overflow-auto rounded bg-white/80 p-1.5 font-mono text-[10px] text-rose-700 dark:bg-slate-900">
                      - {aiPreview.before}
                    </div>
                    <div className="max-h-24 overflow-auto rounded bg-white/80 p-1.5 font-mono text-[10px] text-emerald-700 dark:bg-slate-900">
                      + {aiPreview.after}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          applyChange(aiPreview.updatedPresentation);
                          setAiPreview(null);
                          setAiInstruction('');
                        }}
                        className="flex-1 rounded-lg bg-emerald-600 py-1.5 font-medium text-white hover:bg-emerald-700"
                      >
                        Применить
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiPreview(null)}
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] py-1.5 font-medium"
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
