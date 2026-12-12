export type LLMProvider = 'auto' | 'gemini' | 'groq';
export type LLMTask = 'complex' | 'fast';

interface CallLLMOptions {
  task: LLMTask;
  preferredProvider?: LLMProvider;
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}

export interface LLMResult {
  text: string;
  providerUsed: 'gemini' | 'groq';
  fallbackUsed: boolean;
}

async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  jsonMode: boolean
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: jsonMode
        ? { responseMimeType: 'application/json', temperature: 0.4 }
        : { temperature: 0.5 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini');
  return text;
}

async function callGroq(
  systemPrompt: string,
  userPrompt: string,
  jsonMode: boolean
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured');
  }
  const baseUrl = (
    process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1'
  ).replace(/\/$/, '');
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.4,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Groq error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('Empty response from Groq');
  return text;
}

export async function callLLM({
  task,
  preferredProvider = 'auto',
  systemPrompt,
  userPrompt,
  jsonMode = true,
}: CallLLMOptions): Promise<LLMResult> {
  const primary: 'gemini' | 'groq' =
    preferredProvider === 'auto'
      ? task === 'complex'
        ? 'gemini'
        : 'groq'
      : preferredProvider;

  const secondary: 'gemini' | 'groq' = primary === 'gemini' ? 'groq' : 'gemini';

  try {
    const text =
      primary === 'gemini'
        ? await callGemini(systemPrompt, userPrompt, jsonMode)
        : await callGroq(systemPrompt, userPrompt, jsonMode);
    return { text, providerUsed: primary, fallbackUsed: false };
  } catch (primaryErr) {
    try {
      const text =
        secondary === 'gemini'
          ? await callGemini(systemPrompt, userPrompt, jsonMode)
          : await callGroq(systemPrompt, userPrompt, jsonMode);
      return { text, providerUsed: secondary, fallbackUsed: true };
    } catch (secondaryErr) {
      throw new Error(
        `Оба LLM-провайдера недоступны. Primary (${primary}): ${
          primaryErr instanceof Error ? primaryErr.message : String(primaryErr)
        }. Fallback (${secondary}): ${
          secondaryErr instanceof Error
            ? secondaryErr.message
            : String(secondaryErr)
        }`
      );
    }
  }
}
