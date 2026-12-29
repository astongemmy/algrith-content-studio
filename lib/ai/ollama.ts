
const OLLAMA_URL = 'http://127.0.0.1:11434';
const MODEL = 'qwen3.5:4b';

export async function generateWithAI<T>(prompt: string): Promise<T> {
  const response = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      think: false,
      keep_alive: '10m',
      format: 'json',
      options: {
        temperature: 0.2,
        num_predict: 3000,
        num_ctx: 8192,
      },
      messages: [
        {
          role: 'system',
          content: `
            You are Algrith, a JavaScript educational content creator.

            Return exactly one complete, valid JSON object.
            Never include reasoning, self-corrections, or commentary.
            Never reconsider or revise your answer inside the JSON.
            Keep all explanations concise.
            Do not truncate the response.
          `,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    }),
    signal: AbortSignal.timeout(300_000),
  });

  if (!response.ok) {
    throw new Error(
      `Ollama returned ${response.status}: ${await response.text()}`
    );
  }

  const result = await response.json();
  const content = result.message?.content?.trim();

  if (!content) {
    throw new Error(
      `Ollama returned empty content: ${JSON.stringify(result)}`
    );
  }

  try {
    return JSON.parse(content) as T;
  } catch {
    throw new Error(
      `Ollama returned invalid JSON. ` +
      `Done reason: ${result.done_reason}. ` +
      `Output tokens: ${result.eval_count}. ` +
      `Response: ${content.slice(-500)}`
    );
  }
}
