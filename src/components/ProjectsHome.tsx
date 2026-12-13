'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  FolderOpen,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { Presentation } from '@/types/presentation';
import { BUILTIN_STYLES } from '@/lib/styles';

interface ProjectsHomeProps {
  presentations: Presentation[];
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenProject: (id: string) => void;
  onCreateProject: () => void;
  onOpenGenerateModal: () => void;
  onRenameProject: (id: string, title: string) => void;
  onDeleteProject: (id: string) => void;
}

export function ProjectsHome({
  presentations,
  darkMode,
  onToggleDarkMode,
  onOpenProject,
  onCreateProject,
  onOpenGenerateModal,
  onRenameProject,
  onDeleteProject,
}: ProjectsHomeProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const startRename = (p: Presentation) => {
    setEditingId(p.id);
    setDraftTitle(p.title);
  };

  const commitRename = (id: string) => {
    if (draftTitle.trim()) {
      onRenameProject(id, draftTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="min-h-screen text-[var(--text-main)]">
      {/* Верхняя навигация */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-600/90 text-white shadow-[0_0_20px_rgba(37,99,235,0.35)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">
                AI Slides Studio
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Минималистичная студия презентаций
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]"
              title="Переключить тему интерфейса"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenGenerateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              <Sparkles className="h-4 w-4" />
              Создать с AI
            </button>
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--bg-subtle)]"
            >
              <Plus className="h-4 w-4" />
              Пустая
            </button>
          </div>
        </div>
      </header>

      {/* Список проектов */}
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Мои проекты</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Все созданные презентации и история изменений
            </p>
          </div>
          <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
            {presentations.length} шт.
          </span>
        </div>

        {presentations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-panel)] py-20 text-center">
            <FileText className="mb-3 h-10 w-10 text-[var(--text-muted)] opacity-50" />
            <p className="text-sm font-medium">Пока нет презентаций</p>
            <button
              type="button"
              onClick={onCreateProject}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Создать первую
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {presentations.map((p, idx) => {
              const style =
                BUILTIN_STYLES.find((s) => s.id === p.styleId) ?? BUILTIN_STYLES[0];
              return (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 p-4 shadow-sm transition duration-200 hover:border-blue-500/40 hover:shadow-[0_12px_32px_rgba(3,7,18,0.45)]"
                >
                  {/* Превью первого слайда */}
                  <div
                    onClick={() => onOpenProject(p.id)}
                    style={{
                      backgroundColor: style.bgSlide,
                      borderColor: style.border,
                    }}
                    className="mb-4 flex aspect-video cursor-pointer flex-col justify-center rounded-xl border p-4 transition group-hover:scale-[1.01]"
                  >
                    <p
                      style={{
                        color: style.textPrimary,
                        fontFamily: style.fontHeading,
                      }}
                      className="line-clamp-2 text-sm font-bold"
                    >
                      {p.slides[0]?.title || p.title}
                    </p>
                    <span
                      style={{ color: style.textSecondary }}
                      className="mt-2 text-[11px] opacity-75"
                    >
                      {p.slides.length} слайдов · {style.name}
                    </span>
                  </div>

                  {/* Название и действия */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {editingId === p.id ? (
                        <input
                          autoFocus
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onBlur={() => commitRename(p.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(p.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="w-full rounded-lg border border-blue-500 bg-transparent px-2 py-1 text-sm font-medium outline-none"
                        />
                      ) : (
                        <h3
                          onClick={() => onOpenProject(p.id)}
                          className="cursor-pointer truncate text-sm font-semibold hover:text-blue-600"
                        >
                          {p.title}
                        </h3>
                      )}
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        Обновлено{' '}
                        {new Date(p.updatedAt).toLocaleDateString('ru-RU', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenProject(p.id)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]"
                        title="Открыть"
                      >
                        <FolderOpen className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startRename(p)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)]"
                        title="Переименовать"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        title="Удалить"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
