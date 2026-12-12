'use client';

import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { PresentationStyle, SlideBlock } from '@/types/presentation';

interface SlideImageBlockProps {
  block: SlideBlock;
  styleConfig: PresentationStyle;
  isSelected: boolean;
  onUpdate: (patch: Partial<SlideBlock>) => void;
}

export function SlideImageBlock({
  block,
  styleConfig,
  isSelected,
  onUpdate,
}: SlideImageBlockProps) {
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdate({ imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex w-full flex-col gap-2">
      {block.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={block.imageUrl}
          alt={block.content || 'Изображение слайда'}
          style={{ borderRadius: styleConfig.radius }}
          className="max-h-56 w-full object-cover"
        />
      ) : (
        <div
          style={{
            backgroundColor: styleConfig.bgCard,
            borderColor: styleConfig.border,
            borderRadius: styleConfig.radius,
            color: styleConfig.textSecondary,
          }}
          className="flex h-40 w-full flex-col items-center justify-center border border-dashed p-4 text-center text-xs"
        >
          <ImageIcon className="mb-2 h-6 w-6 opacity-50" />
          <span>Выберите блок, чтобы вставить URL или загрузить файл</span>
        </div>
      )}

      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <input
            type="text"
            placeholder="URL изображения..."
            value={block.imageUrl ?? ''}
            onChange={(e) => onUpdate({ imageUrl: e.target.value })}
            className="flex-1 rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <label className="cursor-pointer rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700">
            Загрузить
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      )}
    </div>
  );
}
