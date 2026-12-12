# Техническая спецификация (spec.md): AI Slides Studio

## 1. Стек технологий
- **Фреймворк**: Next.js (App Router, TypeScript, единый проект для UI и серверных Route Handlers).
- **Стилизация и UI**: Tailwind CSS, CSS-переменные для дизайн-токенов, `lucide-react` для иконок, `framer-motion` для микровзаимодействий и анимаций стриминга.
- **Drag-and-Drop**: `@dnd-kit/core` + `@dnd-kit/sortable` (перетаскивание блоков на слайде и сортировка слайдов в сайдбаре).
- **Графики и чарты**: `recharts` (интерактивные столбчатые, линейные, круговые диаграммы с привязкой к редактируемым таблицам данных).
- **Экспорт (без растровых картинок/скриншотов)**:
  - **PPTX**: `pptxgenjs` (нативные текстовые блоки, шрифты, таблицы и редактируемые диаграммы/графики, полная поддержка кириллицы, до 30 слайдов).
  - **PDF**: векторная генерация через `pdf-lib` / `@react-pdf/renderer` со встроенными кириллическими шрифтами и выделяемым текстом, совпадающим с превью.
- **Тестирование**: `Playwright` для сквозной самопроверки UI, генерации, AI-редактора и экспорта.
- **Хранение данных**:
  - Клиент: `IndexedDB` (через `idb` или Dexie) для хранения презентаций, истории версий и локальных медиа; `LocalStorage` для пользовательских настроек (активная тема, выбранная LLM-модель).
  - Сервер (опционально для кэша/экспорта): SQLite (через `better-sqlite3` при необходимости серверного персистенса).
- **Парсинг документов**:
  - `mammoth` — извлечение текста и структуры из `DOCX`.
  - `pdf-parse` / `pdfjs-dist` — извлечение текста из `PDF`.
  - `jszip` + XML-парсер — базовое извлечение текста из `PPTX` (и отдельный модуль для сохранения исходного дизайна/вёрстки).

## 2. Мульти-LLM архитектура и `.env`
Все ключи и модели выносятся в `.env.local` / `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-4-hydrogen

GROQ_API_KEY=your_groq_api_key
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-120b
```
- **Маршрутизация**:
  - `POST /api/generate` — генерация и раскадровка презентации (по умолчанию `GEMINI_MODEL` — Gemini Hydrogen), ответ в формате `text/event-stream` (SSE / `ReadableStream`).
  - `POST /api/edit-block` — быстрые точечные правки текста/блока (по умолчанию `GROQ_MODEL` через OpenAI-совместимый API Groq).
  - **Fallback**: при HTTP 429 / 5xx или таймауте основного провайдера серверный роутер автоматически переключается на резервный провайдер и сообщает об этом в заголовке/событии стрима.
  - **Переключатель в UI**: пользователь может принудительно выбрать `Auto (Smart Routing)`, `Gemini Hydrogen` или `Groq (GPT)`.

## 3. Модель данных презентации
```typescript
export type LayoutType =
  | 'title'
  | 'columns-2'
  | 'columns-3'
  | 'quote'
  | 'big-number'
  | 'comparison'
  | 'timeline'
  | 'chart-focus'
  | 'table-focus'
  | 'image-split';

export type BlockType = 'heading' | 'text' | 'list' | 'quote' | 'metric' | 'image' | 'chart' | 'table';

export interface SlideBlock {
  id: string;
  type: BlockType;
  content: string; // для текста/заголовка/цитаты
  items?: string[]; // для списков
  fontSize?: number; // px, управляется ползунком
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  color?: string;
  chartData?: {
    kind: 'bar' | 'line' | 'pie';
    labels: string[];
    values: number[];
    seriesName?: string;
  };
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  imageUrl?: string;
}

export interface Slide {
  id: string;
  order: number;
  layout: LayoutType;
  title: string;
  blocks: SlideBlock[];
  notes?: string;
}

export interface Presentation {
  id: string;
  title: string;
  themeId: string;
  createdAt: number;
  updatedAt: number;
  slides: Slide[];
}
```

## 4. Алгоритм контроля переполнения и типографики
1. **Типографика (без висячих 1-буквенных предлогов)**:
   - Функция `preventOrphans(text: string): string` заменяет пробелы после однобуквенных и двухбуквенных предлогов/союзов (`в`, `и`, `к`, `о`, `с`, `у`, `я`, `а`, `не`, `на`, `по`, `из`, `за`, `от`, `до`, `a`, `I`, `in`, `on`, `to`, `of`) на неразрывный пробел `\u00A0`.
2. **Контроль переполнения (Overflow Guard)**:
   - На канвасе каждый блок измеряется через `ResizeObserver` / `scrollHeight > clientHeight`.
   - При переполнении система предлагает 3 действия (и умеет применять авто-фикс):
     1. Автоматически уменьшить `fontSize` блока в допустимых пределах (например, до `12px`).
     2. Предложить более просторный макет из галереи.
     3. Разбить контент и перенести остаток на новый слайд.

## 5. Стриминг (SSE)
- Сервер отправляет события формата:
  - `event: meta` — заголовок презентации, количество слайдов, активный провайдер.
  - `event: slide` — готовый JSON-объект очередного слайда.
  - `event: done` — завершение генерации.
  - `event: error` — ошибка (если оба провайдера недоступны).
- Клиент читает поток через `fetch` + `ReadableStream` (`getReader()`), парсит чанки и плавно добавляет слайды в список и на канвас.
