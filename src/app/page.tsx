'use client';

import React, { useEffect, useState } from 'react';
import { DEMO_PRESENTATIONS } from '@/lib/demo-data';
import {
  deleteCustomStyle,
  deletePresentationFromDB,
  loadCustomStyles,
  loadLocalSetting,
  loadPresentations,
  saveCustomStyle,
  saveLocalSetting,
  savePresentation,
} from '@/lib/storage';
import { LLMProvider } from '@/lib/llm';
import { Presentation, PresentationStyle, Slide } from '@/types/presentation';
import { ProjectsHome } from '@/components/ProjectsHome';
import { PresentationWorkspace } from '@/components/PresentationWorkspace';
import { GenerateModal } from '@/components/GenerateModal';

export default function HomePage() {
  const [presentations, setPresentations] =
    useState<Presentation[]>(DEMO_PRESENTATIONS);
  const [customStyles, setCustomStyles] = useState<PresentationStyle[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [preferredProvider, setPreferredProvider] = useState<LLMProvider>(() =>
    loadLocalSetting<LLMProvider>('ai-slides-llm-provider', 'auto')
  );
  const [darkMode, setDarkMode] = useState(() =>
    loadLocalSetting<boolean>('ai-slides-navy-dark', true)
  );

  useEffect(() => {
    loadPresentations().then((items) => setPresentations(items));
    loadCustomStyles().then((styles) => setCustomStyles(styles));
  }, []);

  useEffect(() => {
    saveLocalSetting('ai-slides-llm-provider', preferredProvider);
  }, [preferredProvider]);

  useEffect(() => {
    document.documentElement.classList.toggle('light', !darkMode);
    document.documentElement.classList.toggle('dark', darkMode);
    saveLocalSetting('ai-slides-navy-dark', darkMode);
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

  const handleStartGenerated = (pres: Presentation) => {
    setPresentations((prev) => [pres, ...prev]);
    savePresentation(pres);
    setActiveId(pres.id);
  };

  const handleAppendSlide = (presId: string, slide: Slide) => {
    setPresentations((prev) =>
      prev.map((p) => {
        if (p.id !== presId) return p;
        const updated = {
          ...p,
          updatedAt: Date.now(),
          slides: [...p.slides, slide],
        };
        savePresentation(updated);
        return updated;
      })
    );
  };

  const handleAddCustomStyle = (style: PresentationStyle) => {
    setCustomStyles((prev) => [...prev, style]);
    saveCustomStyle(style);
  };

  const handleDeleteCustomStyle = (id: string) => {
    setCustomStyles((prev) => prev.filter((s) => s.id !== id));
    deleteCustomStyle(id);
  };

  if (activePresentation) {
    return (
      <PresentationWorkspace
        presentation={activePresentation}
        darkMode={darkMode}
        preferredProvider={preferredProvider}
        customStyles={customStyles}
        onChangeProvider={setPreferredProvider}
        onAddCustomStyle={handleAddCustomStyle}
        onDeleteCustomStyle={handleDeleteCustomStyle}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onBack={() => setActiveId(null)}
        onChangePresentation={handleChangePresentation}
      />
    );
  }

  return (
    <>
      <ProjectsHome
        presentations={presentations}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onOpenProject={(id) => setActiveId(id)}
        onCreateProject={handleCreateProject}
        onOpenGenerateModal={() => setShowGenerate(true)}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
      />
      <GenerateModal
        isOpen={showGenerate}
        onClose={() => setShowGenerate(false)}
        preferredProvider={preferredProvider}
        onChangeProvider={setPreferredProvider}
        onStartPresentation={handleStartGenerated}
        onAppendSlide={handleAppendSlide}
      />
    </>
  );
}
