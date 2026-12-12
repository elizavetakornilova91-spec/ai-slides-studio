'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  GripVertical,
  Italic,
  Trash2,
} from 'lucide-react';
import { PresentationStyle, SlideBlock } from '@/types/presentation';
import { preventOrphans } from '@/lib/typography';
import { SlideChartBlock } from './SlideChartBlock';
import { SlideTableBlock } from './SlideTableBlock';
import { SlideImageBlock } from './SlideImageBlock';

interface SlideBlockItemProps {
  block: SlideBlock;
  styleConfig: PresentationStyle;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<SlideBlock>) => void;
  onDelete: () => void;
}

export function SlideBlockItem({
  block,
  styleConfig,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
}: SlideBlockItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.id });

  const resizeStartY = useRef<number | null>(null);
  const startHeight = useRef<number>(block.minHeight ?? 64);
  const textRef = useRef<HTMLDivElement | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const fontSize = block.fontSize ?? (block.type === 'heading' ? 36 : 18);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const check = () => {
      // Детекция переполнения: если текст выше 260px или превышает minHeight
      const maxAllowed = block.minHeight ? Math.max(block.minHeight, 220) : 260;
      setIsOverflowing(el.scrollHeight > maxAllowed);
    };
    check();
  }, [block.content, fontSize, block.minHeight]);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
    backgroundColor:
      block.type === 'metric' || block.type === 'quote'
        ? styleConfig.bgCard
        : 'transparent',
    borderRadius: styleConfig.radius,
    border:
      isSelected
        ? `1.5px solid ${styleConfig.accent}`
        : block.type === 'metric'
          ? `1px solid ${styleConfig.border}`
          : '1.5px solid transparent',
    boxShadow: block.type === 'metric' ? styleConfig.cardShadow : 'none',
    minHeight: block.minHeight ? `${block.minHeight}px` : undefined,
  };

  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    resizeStartY.current = e.clientY;
    startHeight.current = block.minHeight ?? 72;

    const onMove = (moveEvent: PointerEvent) => {
      if (resizeStartY.current === null) return;
      const delta = moveEvent.clientY - resizeStartY.current;
      const nextHeight = Math.max(48, Math.min(420, startHeight.current + delta));
      onUpdate({ minHeight: nextHeight });
    };

    const onUp = () => {
      resizeStartY.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleAutoShrink = () => {
    const nextSize = Math.max(12, fontSize - 4);
    onUpdate({ fontSize: nextSize });
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className="group relative p-3 transition-colors"
    >
      {/* Плавающая панель форматирования при клике на блок */}
      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute -top-12 left-0 z-30 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-700 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <button
            type="button"
            {...attributes}
            {...listeners}
            title="Перетащить блок"
            className="cursor-grab rounded p-1 hover:bg-slate-100 active:cursor-grabbing dark:hover:bg-slate-800"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          {/* Ползунок размера шрифта */}
          <div className="flex items-center gap-1.5 px-1">
            <span className="text-[11px] font-medium tabular-nums text-slate-500">
              {fontSize}px
            </span>
            <input
              type="range"
              min={12}
              max={64}
              value={fontSize}
              onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
              className="h-1.5 w-20 cursor-pointer accent-blue-600"
              aria-label="Размер шрифта"
            />
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <button
            type="button"
            onClick={() =>
              onUpdate({
                fontWeight: block.fontWeight === 'bold' ? 'normal' : 'bold',
              })
            }
            className={`rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              block.fontWeight === 'bold' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950' : ''
            }`}
            title="Жирный"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdate({
                fontStyle: block.fontStyle === 'italic' ? 'normal' : 'italic',
              })
            }
            className={`rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              block.fontStyle === 'italic' ? 'bg-blue-50 text-blue-600 dark:bg-blue-950' : ''
            }`}
            title="Курсив"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <button
            type="button"
            onClick={() => onUpdate({ textAlign: 'left' })}
            className={`rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              (block.textAlign ?? 'left') === 'left' ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
            title="По левому краю"
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ textAlign: 'center' })}
            className={`rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              block.textAlign === 'center' ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
            title="По центру"
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ textAlign: 'right' })}
            className={`rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
              block.textAlign === 'right' ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
            title="По правому краю"
          >
            <AlignRight className="h-3.5 w-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <button
            type="button"
            onClick={onDelete}
            className="rounded p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
            title="Удалить блок"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Контент блока по типу */}
      {block.type === 'chart' ? (
        <SlideChartBlock
          block={block}
          styleConfig={styleConfig}
          isSelected={isSelected}
          onUpdate={onUpdate}
        />
      ) : block.type === 'table' ? (
        <SlideTableBlock
          block={block}
          styleConfig={styleConfig}
          isSelected={isSelected}
          onUpdate={onUpdate}
        />
      ) : block.type === 'image' ? (
        <SlideImageBlock
          block={block}
          styleConfig={styleConfig}
          isSelected={isSelected}
          onUpdate={onUpdate}
        />
      ) : (
        <div
          ref={textRef}
          contentEditable
          suppressContentEditableWarning
          onBlur={(e) =>
            onUpdate({ content: preventOrphans(e.currentTarget.innerText) })
          }
          style={{
            fontSize: `${fontSize}px`,
            fontWeight:
              block.fontWeight ?? (block.type === 'heading' ? 'bold' : 'normal'),
            fontStyle: block.fontStyle ?? 'normal',
            textAlign: block.textAlign ?? 'left',
            color:
              block.color ??
              (block.type === 'heading'
                ? styleConfig.textPrimary
                : styleConfig.textSecondary),
            fontFamily:
              block.type === 'heading'
                ? styleConfig.fontHeading
                : styleConfig.fontBody,
            lineHeight: block.type === 'heading' ? 1.15 : 1.45,
            whiteSpace: 'pre-wrap',
          }}
          className="w-full outline-none focus:outline-none"
        >
          {block.content}
        </div>
      )}

      {/* Индикатор переполнения (Overflow Guard) */}
      {isOverflowing && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2 flex items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-900"
        >
          <span className="inline-flex items-center gap-1 font-medium">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Текст переполняет блок
          </span>
          <button
            type="button"
            onClick={handleAutoShrink}
            className="rounded bg-amber-600 px-2 py-0.5 font-medium text-white hover:bg-amber-700"
          >
            Уменьшить шрифт
          </button>
        </div>
      )}

      {/* Ручка изменения высоты (resize) */}
      {isSelected && (
        <div
          onPointerDown={handleResizePointerDown}
          title="Потяните для изменения высоты"
          className="absolute right-1 bottom-1 h-3 w-3 cursor-ns-resize rounded-sm border border-blue-500 bg-white shadow"
        />
      )}
    </div>
  );
}
