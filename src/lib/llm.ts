// Optional "AI polish": an open-source model (Qwen2.5 1.5B Instruct) running
// entirely in the browser via WebLLM + WebGPU. No API key, no server, no cost.
// The grounded template is always the source of truth; the model only rephrases it,
// and ungroundedTerms() flags anything it adds.
import type { MLCEngineInterface } from '@mlc-ai/web-llm'

export const MODEL_ID = 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC'
let engine: MLCEngineInterface | null = null

export const webgpuAvailable = () => typeof navigator !== 'undefined' && 'gpu' in navigator

export async function loadModel(onProgress: (text: string, pct: number) => void) {
  if (engine) return engine
  const webllm = await import('@mlc-ai/web-llm')
  engine = await webllm.CreateMLCEngine(MODEL_ID, {
    initProgressCallback: (r) => onProgress(r.text, r.progress),
  })
  return engine
}

export async function polish(draftBody: string, facts: string[]): Promise<string> {
  if (!engine) throw new Error('Model not loaded')
  const res = await engine.chat.completions.create({
    temperature: 0.4,
    max_tokens: 400,
    messages: [
      {
        role: 'system',
        content:
          'You edit cold emails. Rewrite the email to sound natural, warm and concise (under 130 words). ' +
          'Rules: keep the greeting and sign-off; keep every fact; DO NOT add any new names, companies, numbers, schools or claims; ' +
          'do not use flattery like "huge fan" or "visionary"; output only the email body.',
      },
      { role: 'user', content: `Facts you may use:\n- ${facts.join('\n- ')}\n\nEmail:\n${draftBody}` },
    ],
  })
  return (res.choices[0]?.message?.content ?? '').trim()
}
