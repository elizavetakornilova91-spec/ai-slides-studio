'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import { PresentationStyle, SlideBlock } from '@/types/presentation';

interface SlideTableBlockProps {
  block: SlideBlock;
  styleConfig: PresentationStyle;
  isSelected: boolean;
  onUpdate: (patch: Partial<SlideBlock>) => void;
}

export function SlideTableBlock({
  block,
  styleConfig,
  isSelected,
  onUpdate,
}: SlideTableBlockProps) {
  const tableData = block.tableData ?? {
    headers: ['Показатель', '2025', '2026'],
    rows: [
      ['Выручка', '12M ₽', '38M ₽'],
      ['Пользователи', '3 200', '14 500'],
    ],
  };

  const updateCell = (rIdx: number, cIdx: number, val: string) => {
    const nextRows = tableData.rows.map((row, i) =>
      i === rIdx ? row.map((cell, j) => (j === cIdx ? val : cell)) : row
    );
    onUpdate({ tableData: { ...tableData, rows: nextRows } });
  };

  const updateHeader = (cIdx: number, val: string) => {
    const nextHeaders = tableData.headers.map((h, i) =>
      i === cIdx ? val : h
    );
    onUpdate({ tableData: { ...tableData, headers: nextHeaders } });
  };

  const addRow = () => {
    const emptyRow = tableData.headers.map(() => '—');
    onUpdate({
      tableData: { ...tableData, rows: [...tableData.rows, emptyRow] },
    });
  };

  return (
    <div className="w-full overflow-x-auto">
      <table
        style={{ borderColor: styleConfig.border, color: styleConfig.textPrimary }}
        className="w-full border-collapse border text-left text-xs md:text-sm"
      >
        <thead>
          <tr style={{ backgroundColor: styleConfig.bgCard }}>
            {tableData.headers.map((h, idx) => (
              <th
                key={idx}
                style={{ borderColor: styleConfig.border }}
                className="border px-3 py-2 font-semibold"
              >
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => updateHeader(idx, e.currentTarget.innerText)}
                  className="outline-none"
                >
                  {h}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tableData.rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  style={{ borderColor: styleConfig.border }}
                  className="border px-3 py-1.5"
                >
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) =>
                      updateCell(rIdx, cIdx, e.currentTarget.innerText)
                    }
                    className="outline-none"
                  >
                    {cell}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {isSelected && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            addRow();
          }}
          className="mt-2 inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
        >
          <Plus className="h-3 w-3" />
          Добавить строку
        </button>
      )}
    </div>
  );
}
