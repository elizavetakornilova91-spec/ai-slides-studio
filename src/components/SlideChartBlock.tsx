'use client';

import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PresentationStyle, SlideBlock } from '@/types/presentation';

interface SlideChartBlockProps {
  block: SlideBlock;
  styleConfig: PresentationStyle;
  isSelected: boolean;
  onUpdate: (patch: Partial<SlideBlock>) => void;
}

const COLORS = ['#2563EB', '#059669', '#D97706', '#E11D48', '#7C3AED', '#0891B2'];

export function SlideChartBlock({
  block,
  styleConfig,
  isSelected,
  onUpdate,
}: SlideChartBlockProps) {
  const [showDataEditor, setShowDataEditor] = useState(false);

  const chartData = block.chartData ?? {
    kind: 'bar',
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    values: [24, 42, 58, 86],
    seriesName: 'Рост',
  };

  const data = chartData.labels.map((label, idx) => ({
    name: label,
    value: chartData.values[idx] ?? 0,
  }));

  const updatePoint = (idx: number, label: string, value: number) => {
    const nextLabels = [...chartData.labels];
    const nextValues = [...chartData.values];
    nextLabels[idx] = label;
    nextValues[idx] = Number.isFinite(value) ? value : 0;
    onUpdate({
      chartData: {
        ...chartData,
        labels: nextLabels,
        values: nextValues,
      },
    });
  };

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartData.kind === 'line' ? (
            <LineChart data={data}>
              <XAxis dataKey="name" stroke={styleConfig.textSecondary} fontSize={11} />
              <YAxis stroke={styleConfig.textSecondary} fontSize={11} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke={styleConfig.accent}
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          ) : chartData.kind === 'pie' ? (
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={64}
                label
              >
                {data.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          ) : (
            <BarChart data={data}>
              <XAxis dataKey="name" stroke={styleConfig.textSecondary} fontSize={11} />
              <YAxis stroke={styleConfig.textSecondary} fontSize={11} />
              <Tooltip />
              <Bar dataKey="value" fill={styleConfig.accent} radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {isSelected && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="rounded-lg border border-slate-200 bg-white/95 p-2 text-xs text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(['bar', 'line', 'pie'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() =>
                    onUpdate({ chartData: { ...chartData, kind: k } })
                  }
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                    chartData.kind === k
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {k === 'bar' ? 'Столбцы' : k === 'line' ? 'Линия' : 'Круговая'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowDataEditor((v) => !v)}
              className="text-[11px] font-medium text-blue-600 hover:underline"
            >
              {showDataEditor ? 'Скрыть данные' : 'Редактировать данные'}
            </button>
          </div>

          {showDataEditor && (
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {chartData.labels.map((lbl, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <input
                    value={lbl}
                    onChange={(e) =>
                      updatePoint(idx, e.target.value, chartData.values[idx] ?? 0)
                    }
                    className="w-1/2 rounded border border-slate-300 px-1.5 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="number"
                    value={chartData.values[idx] ?? 0}
                    onChange={(e) =>
                      updatePoint(idx, lbl, Number(e.target.value))
                    }
                    className="w-1/2 rounded border border-slate-300 px-1.5 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
