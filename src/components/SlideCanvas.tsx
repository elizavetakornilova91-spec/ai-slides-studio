'use client';

import React from 'react';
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
  rectSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { motion } from 'framer-motion';
import { BarChart3, Image as ImageIcon, Plus, Table as TableIcon } from 'lucide-react';
import { PresentationStyle, Slide, SlideBlock } from '@/types/presentation';
import { SlideBlockItem } from './SlideBlockItem';

interface SlideCanvasProps {
  slide: Slide;
  styleConfig: PresentationStyle;
  selectedBlockId: string | null;
  onSelectBlock: (blockId: string | null) => void;
  onUpdateSlide: (patch: Partial<Slide>) => void;
  readOnly?: boolean;
}

export function SlideCanvas({
  slide,
  styleConfig,
  selectedBlockId,
  onSelectBlock,
  onUpdateSlide,
  readOnly = false,
}: SlideCanvasProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = slide.blocks.findIndex((b) => b.id === active.id);
    const newIndex = slide.blocks.findIndex((b) => b.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onUpdateSlide({
        blocks: arrayMove(slide.blocks, oldIndex, newIndex),
      });
    }
  };

  const handleUpdateBlock = (blockId: string, patch: Partial<SlideBlock>) => {
    onUpdateSlide({
      blocks: slide.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    onUpdateSlide({
      blocks: slide.blocks.filter((b) => b.id !== blockId),
    });
    if (selectedBlockId === blockId) {
      onSelectBlock(null);
    }
  };

  const handleAddBlock = (type: 'text' | 'chart' | 'table' | 'image') => {
    const base: SlideBlock = {
      id: `block-${Date.now()}`,
      type,
      content:
        type === 'text'
          ? 'Новый текстовый блок — кликните для редактирования'
          : '',
      fontSize: 18,
      fontWeight: 'normal',
      textAlign: 'left',
    };
    if (type === 'chart') {
      base.chartData = {
        kind: 'bar',
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        values: [24, 42, 58, 86],
      };
    } else if (type === 'table') {
      base.tableData = {
        headers: ['Показатель', '2025', '2026'],
        rows: [
          ['Выручка', '12M ₽', '38M ₽'],
          ['Пользователи', '3 200', '14 500'],
        ],
      };
    }
    onUpdateSlide({ blocks: [...slide.blocks, base] });
    onSelectBlock(base.id);
  };

  const gridClass =
    slide.layout === 'columns-3'
      ? 'grid-cols-1 md:grid-cols-3'
      : slide.layout === 'columns-2' ||
          slide.layout === 'comparison' ||
          slide.layout === 'big-number' ||
          slide.layout === 'image-split'
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1';

  const paddingClass =
    styleConfig.layoutDensity === 'airy'
      ? 'p-8 md:p-12'
      : styleConfig.layoutDensity === 'compact'
        ? 'p-5 md:p-7'
        : 'p-6 md:p-10';

  return (
    <motion.div
      key={slide.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      onClick={() => onSelectBlock(null)}
      style={{
        backgroundColor: styleConfig.bgSlide,
        borderColor: styleConfig.border,
        borderRadius: styleConfig.radius,
      }}
      className={`relative aspect-video w-full max-w-5xl overflow-hidden border shadow-xl ${paddingClass} flex flex-col justify-between`}
    >
      {/* Верхняя акцентная полоса стиля */}
      {styleConfig.accentBar && (
        <div
          style={{ backgroundColor: styleConfig.accent }}
          className="absolute top-0 right-0 left-0 h-1.5"
        />
      )}

      {/* Заголовок слайда (если не титульный) */}
      {slide.layout !== 'title' && (
        <div className="mb-4 flex items-center justify-between">
          <h2
            contentEditable={!readOnly}
            suppressContentEditableWarning
            onBlur={(e) => onUpdateSlide({ title: e.currentTarget.innerText })}
            style={{
              color: styleConfig.textPrimary,
              fontFamily: styleConfig.fontHeading,
            }}
            className="text-2xl font-bold tracking-tight outline-none md:text-3xl"
          >
            {slide.title}
          </h2>
        </div>
      )}

      {/* Основная область блоков */}
      <div
        className={`flex-1 ${
          slide.layout === 'title' || slide.layout === 'quote'
            ? 'flex flex-col items-center justify-center'
            : 'flex flex-col justify-center'
        }`}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={slide.blocks.map((b) => b.id)}
            strategy={rectSortingStrategy}
          >
            <div className={`grid w-full gap-4 ${gridClass}`}>
              {slide.blocks.map((block) => (
                <SlideBlockItem
                  key={block.id}
                  block={block}
                  styleConfig={styleConfig}
                  isSelected={!readOnly && selectedBlockId === block.id}
                  onSelect={() => !readOnly && onSelectBlock(block.id)}
                  onUpdate={(patch) => handleUpdateBlock(block.id, patch)}
                  onDelete={() => handleDeleteBlock(block.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {/* Нижняя строка канваса */}
      <div className="mt-4 flex items-center justify-between">
        {!readOnly ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAddBlock('text');
              }}
              style={{
                color: styleConfig.textSecondary,
                borderColor: styleConfig.border,
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition hover:opacity-80"
            >
              <Plus className="h-3.5 w-3.5" />
              Текст
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAddBlock('chart');
              }}
              style={{
                color: styleConfig.textSecondary,
                borderColor: styleConfig.border,
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition hover:opacity-80"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              График
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAddBlock('table');
              }}
              style={{
                color: styleConfig.textSecondary,
                borderColor: styleConfig.border,
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition hover:opacity-80"
            >
              <TableIcon className="h-3.5 w-3.5" />
              Таблица
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAddBlock('image');
              }}
              style={{
                color: styleConfig.textSecondary,
                borderColor: styleConfig.border,
              }}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition hover:opacity-80"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Фото
            </button>
          </div>
        ) : (
          <span />
        )}
        <span
          style={{ color: styleConfig.textSecondary }}
          className="text-xs font-medium tabular-nums opacity-60"
        >
          {slide.order + 1}
        </span>
      </div>
    </motion.div>
  );
}
