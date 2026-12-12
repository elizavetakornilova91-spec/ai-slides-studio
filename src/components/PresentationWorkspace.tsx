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
  LayoutGrid,
  Maximize2,
  Moon,
  Palette,
  Plus,
  Redo2,
  Sun,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Presentation, Slide } from '@/types/presentation';
import { BUILTIN_STYLES, LAYOUT_GALLERY } from '@/lib/styles';
import { SlideCanvas } from './SlideCanvas';

interface PresentationWorkspaceProps {
  presentation: Presentation;
  darkMode: boolean;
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
  onToggleDarkMode,
  onBack,
  onChangePresentation,
}: PresentationWorkspaceProps) {
  const [activeSlideId, setActiveSlideId] = useState<string>(
    presentation.slides[0]?.id ?? ''
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'layouts' | 'styles'>('layouts');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [past, setPast] = useState<Presentation[]>([]);
  const [future, setFuture] = useState<Presentation[]>([]);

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

  const activeStyle =
    BUILTIN_STYLES.find((s) => s.id === presentation.styleId) ??
    BUILTIN_STYLES[0];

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

        {/* Правая панель: Галерея макетов и 5 стилей */}
        <aside className="flex w-full shrink-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] lg:w-72 lg:border-t-0 lg:border-l">
          <div className="grid grid-cols-2 border-b border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setRightTab('layouts')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition ${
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
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition ${
                rightTab === 'styles'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Стили (5)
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
                {BUILTIN_STYLES.map((st) => {
                  const isCurrent = presentation.styleId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        applyChange({
                          ...presentation,
                          styleId: st.id,
                          updatedAt: Date.now(),
                        })
                      }
                      className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                          : 'border-[var(--border-subtle)] hover:border-blue-400/50'
                      }`}
                    >
                      <div
                        style={{
                          backgroundColor: st.bgSlide,
                          borderColor: st.border,
                        }}
                        className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md border"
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
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
