import { Presentation, PresentationStyle } from '@/types/presentation';

export async function exportPresentationToPPTX(
  presentation: Presentation,
  style: PresentationStyle
): Promise<void> {
  const res = await fetch('/api/export-pptx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ presentation, style }),
  });

  if (!res.ok) {
    throw new Error('Не удалось экспортировать PPTX');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${presentation.title || 'presentation'}.pptx`;
  a.click();
  URL.revokeObjectURL(url);
}
