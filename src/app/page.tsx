'use client';

import React, { useEffect, useState } from 'react';
import { DEMO_PRESENTATIONS } from '@/lib/demo-data';
import {
  deletePresentationFromDB,
  loadLocalSetting,
  loadPresentations,
  saveLocalSetting,
  savePresentation,
} from '@/lib/storage';
import { Presentation } from '@/types/presentation';
import { ProjectsHome } from '@/components/ProjectsHome';
import { PresentationWorkspace } from '@/components/PresentationWorkspace';

export default function HomePage() {
  const [presentations, setPresentations] =
    useState<Presentation[]>(DEMO_PRESENTATIONS);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(() =>
    loadLocalSetting<boolean>('ai-slides-dark-mode', false)
  );

  useEffect(() => {
    loadPresentations().then((items) => setPresentations(items));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    saveLocalSetting('ai-slides-dark-mode', darkMode);
  }, [darkMode]);

  const activePresentation = presentations.find((p) => p.id === activeId);

  const handleCreateProject = () => {
    const newPres: Presentation = {
      id: `pres-${Date.now()}`,
      title: `Новая презентация ${presentations.length + 1}`,
      styleId: 'swiss-minimal',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      slides: [
        {
          id: `slide-${Date.now()}-1`,
          order: 0,
          layout: 'title',
          title: 'Заголовок презентации',
          blocks: [
            {
              id: `b-${Date.now()}-1`,
              type: 'heading',
              content: 'Заголовок презентации',
              fontSize: 42,
              fontWeight: 'bold',
              textAlign: 'center',
            },
            {
              id: `b-${Date.now()}-2`,
              type: 'text',
              content: 'Кликните по тексту, чтобы начать редактирование',
              fontSize: 18,
              textAlign: 'center',
            },
          ],
        },
      ],
    };
    setPresentations((prev) => [newPres, ...prev]);
    savePresentation(newPres);
    setActiveId(newPres.id);
  };

  const handleRenameProject = (id: string, title: string) => {
    setPresentations((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, title, updatedAt: Date.now() };
        savePresentation(updated);
        return updated;
      })
    );
  };

  const handleDeleteProject = (id: string) => {
    setPresentations((prev) => prev.filter((p) => p.id !== id));
    deletePresentationFromDB(id);
    if (activeId === id) setActiveId(null);
  };

  const handleChangePresentation = (updated: Presentation) => {
    setPresentations((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    savePresentation(updated);
  };

  if (activePresentation) {
    return (
      <PresentationWorkspace
        presentation={activePresentation}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onBack={() => setActiveId(null)}
        onChangePresentation={handleChangePresentation}
      />
    );
  }

  return (
    <ProjectsHome
      presentations={presentations}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
      onOpenProject={(id) => setActiveId(id)}
      onCreateProject={handleCreateProject}
      onRenameProject={handleRenameProject}
      onDeleteProject={handleDeleteProject}
    />
  );
}
