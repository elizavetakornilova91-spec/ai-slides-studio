import { Presentation } from '@/types/presentation';

export const DEMO_PRESENTATIONS: Presentation[] = [
  {
    id: 'demo-product-strategy',
    title: 'Стратегия запуска AI-продукта 2026',
    styleId: 'swiss-minimal',
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 3600000,
    slides: [
      {
        id: 'slide-1',
        order: 0,
        layout: 'title',
        title: 'Стратегия запуска AI-продукта',
        blocks: [
          {
            id: 'b-1-1',
            type: 'heading',
            content: 'Стратегия запуска AI-продукта 2026',
            fontSize: 44,
            fontWeight: 'bold',
            textAlign: 'center',
          },
          {
            id: 'b-1-2',
            type: 'text',
            content: 'От идеи и прототипа до первых 10 000 платящих пользователей без лишнего шума.',
            fontSize: 20,
            fontWeight: 'normal',
            textAlign: 'center',
          },
        ],
      },
      {
        id: 'slide-2',
        order: 1,
        layout: 'big-number',
        title: 'Ключевые метрики',
        blocks: [
          {
            id: 'b-2-1',
            type: 'metric',
            content: '3.4x — рост скорости подготовки презентаций с помощью AI-редактора',
            fontSize: 28,
            fontWeight: 'bold',
            textAlign: 'left',
          },
          {
            id: 'b-2-2',
            type: 'metric',
            content: '94% — точность сохранения структуры при импорте из PDF и DOCX',
            fontSize: 28,
            fontWeight: 'bold',
            textAlign: 'left',
          },
        ],
      },
      {
        id: 'slide-3',
        order: 2,
        layout: 'columns-3',
        title: 'Три опоры продукта',
        blocks: [
          {
            id: 'b-3-1',
            type: 'text',
            content: '1. Чистая типографика\nШвейцарская модульная сетка и контроль переполнения текста.',
            fontSize: 18,
            fontWeight: 'medium',
          },
          {
            id: 'b-3-2',
            type: 'text',
            content: '2. Мульти-LLM роутинг\nGemini Hydrogen для структуры и Groq для мгновенных правок.',
            fontSize: 18,
            fontWeight: 'medium',
          },
          {
            id: 'b-3-3',
            type: 'text',
            content: '3. Векторный экспорт\nНативные PPTX-файлы и векторный PDF с выделяемым текстом.',
            fontSize: 18,
            fontWeight: 'medium',
          },
        ],
      },
      {
        id: 'slide-4',
        order: 3,
        layout: 'quote',
        title: 'Принцип дизайна',
        blocks: [
          {
            id: 'b-4-1',
            type: 'quote',
            content: '«Хороший дизайн — это как можно меньше дизайна. Всё лишнее уходит, остаётся только смысл.»',
            fontSize: 28,
            fontStyle: 'italic',
            textAlign: 'center',
          },
          {
            id: 'b-4-2',
            type: 'text',
            content: '— Дитер Рамс, промышленный дизайнер',
            fontSize: 16,
            textAlign: 'center',
          },
        ],
      },
    ],
  },
];
