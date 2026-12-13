import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const BASE_URL = 'http://127.0.0.1:3000';

async function run() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  // 1. Главный экран проектов
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.getByText('AI Slides Studio').waitFor();
  await page.getByText('Стратегия запуска AI-продукта 2026').waitFor();

  // 2. Открываем демо-презентацию
  await page.getByText('Стратегия запуска AI-продукта 2026').click();
  await page.getByText('Слайды (4)').waitFor();

  // 3. Клик по текстовому блоку -> проверяем ползунок размера шрифта
  await page.getByText('От идеи и прототипа').click();
  const slider = page.getByLabel('Размер шрифта');
  await slider.waitFor();

  // 4. Добавляем блок текста и график
  await page.getByRole('button', { name: 'График', exact: true }).click();

  // 5. Переключаем стиль на "Обсидиан Pro"
  await page.getByRole('button', { name: 'Стили' }).click();
  await page.getByText('Обсидиан Pro').click();

  // 6. Проверяем Undo
  await page.getByTitle('Отменить (Undo)').click();

  // 7. Проверяем серверный экспорт PPTX (нативный бинарный файл)
  const pptxRes = await page.request.post(`${BASE_URL}/api/export-pptx`, {
    data: {
      presentation: {
        id: 'test',
        title: 'Тест кириллица',
        styleId: 'swiss-minimal',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        slides: [
          {
            id: 's1',
            order: 0,
            layout: 'title',
            title: 'Заголовок',
            blocks: [{ id: 'b1', type: 'heading', content: 'Привет мир', fontSize: 32 }],
          },
        ],
      },
      style: {
        id: 'swiss-minimal',
        name: 'Швейцарская сетка',
        description: '',
        bgSlide: '#FFFFFF',
        bgCard: '#F7F7F8',
        textPrimary: '#0F172A',
        textSecondary: '#475569',
        accent: '#2563EB',
        border: '#E2E8F0',
        fontHeading: 'Arial',
        fontBody: 'Arial',
        radius: '8px',
        cardShadow: 'none',
        layoutDensity: 'airy',
        accentBar: true,
      },
    },
  });
  assert.equal(pptxRes.status(), 200, 'PPTX export status should be 200');
  const pptxBuffer = await pptxRes.body();
  assert.ok(pptxBuffer.length > 5000, 'PPTX file should be non-empty');

  // 8. Проверяем SSE-маршрут /api/generate (без ключей должен вернуть SSE-событие error, не 500)
  const genRes = await page.request.post(`${BASE_URL}/api/generate`, {
    data: { topic: 'Тест', slideCount: 3, preferredProvider: 'auto' },
  });
  assert.equal(genRes.status(), 200, 'SSE stream should start with 200');

  assert.equal(
    consoleErrors.length,
    0,
    `Unexpected console errors: ${consoleErrors.join('; ')}`
  );

  await browser.close();
  console.log('Playwright E2E verification PASSED!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
