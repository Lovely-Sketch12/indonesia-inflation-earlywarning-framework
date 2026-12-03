// In-browser AI for free date ranges (no server, no cost): capability check, model preparation with progress,
// fallback chain 3B -> 1.5B -> fact summary, streaming with cancel, 45-second limit, temperature 0.
import type { WebWorkerMLCEngine } from '@mlc-ai/web-llm'
const W = () => import('@mlc-ai/web-llm')            // loaded only when the AI is used (keeps the page light)

export type Status =
  | { s: 'checking' } | { s: 'unsupported'; why: string } | { s: 'ready-to-prepare'; model: string; cached: boolean }
  | { s: 'loading'; model: string; progress: number; text: string } | { s: 'ready'; model: string } | { s: 'error'; why: string }

const MODELS = { f16: ['Qwen2.5-3B-Instruct-q4f16_1-MLC', 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC'], f32: ['Qwen2.5-3B-Instruct-q4f32_1-MLC', 'Qwen2.5-1.5B-Instruct-q4f32_1-MLC'] }
export const TIMEOUT_MS = 45000
export const shortName = (m: string) => m.replace(/-q4f\d+_1-MLC$/, '')

let engine: WebWorkerMLCEngine | null = null
let current = ''
let candidates: string[] = []
const listeners = new Set<(s: Status) => void>()
let status: Status = { s: 'checking' }
const set = (s: Status) => { status = s; listeners.forEach(f => f(s)) }
export const lastError = () => (status.s === 'error' ? status.why : '')
export const subscribe = (f: (s: Status) => void) => { listeners.add(f); f(status); return () => { listeners.delete(f) } }

/** Check WebGPU support without downloading anything. */
export async function check() {
  try {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter: () => Promise<{ features: Set<string> } | null> } }).gpu
    if (!gpu) return set({ s: 'unsupported', why: 'webgpu' })
    const ad = await gpu.requestAdapter()
    if (!ad) return set({ s: 'unsupported', why: 'adapter' })
    candidates = ad.features.has('shader-f16') ? MODELS.f16 : MODELS.f32
    if (current && engine) return set({ s: 'ready', model: current })
    const cached = await (await W()).hasModelInCache(candidates[0]).catch(() => false)
    set({ s: 'ready-to-prepare', model: candidates[0], cached })
  } catch (e) { set({ s: 'unsupported', why: String(e) }) }
}

/** Download (first time) or load from the browser cache; falls back to the smaller model if the larger one fails. */
export async function prepare(): Promise<boolean> {
  if (engine && current) { set({ s: 'ready', model: current }); return true }
  for (const m of candidates) {
    try {
      set({ s: 'loading', model: m, progress: 0, text: '' })
      engine = await (await W()).CreateWebWorkerMLCEngine(new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), m, {
        initProgressCallback: (r: { progress: number; text: string }) => set({ s: 'loading', model: m, progress: r.progress, text: r.text }),
      })
      current = m
      set({ s: 'ready', model: m })
      return true
    } catch (e) {
      engine?.unload().catch(() => undefined); engine = null
      if (m === candidates[candidates.length - 1]) { set({ s: 'error', why: String(e) }); return false }
    }
  }
  return false
}

/** Stream a summary; resolves with the text, or with reason 'timeout' / 'cancel' / 'error'. */
export async function write(system: string, user: string, onToken: (t: string) => void, signal: AbortSignal): Promise<{ text: string; end: 'done' | 'timeout' | 'cancel' | 'error'; why?: string }> {
  if (!engine) return { text: '', end: 'error', why: 'not ready' }
  let text = '', end: 'done' | 'timeout' | 'cancel' | 'error' = 'done'
  const timer = setTimeout(() => { end = 'timeout'; engine?.interruptGenerate() }, TIMEOUT_MS)
  const stop = () => { end = 'cancel'; engine?.interruptGenerate() }
  signal.addEventListener('abort', stop)
  try {
    await engine.resetChat()
    const chunks = await engine.chat.completions.create({
      stream: true, temperature: 0, top_p: 1, seed: 42, max_tokens: 700,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    })
    for await (const c of chunks) { const d = c.choices[0]?.delta?.content ?? ''; if (d) { text += d; onToken(text) } }
  } catch (e) { if (end === 'done') return { text, end: 'error', why: String(e) } }
  finally { clearTimeout(timer); signal.removeEventListener('abort', stop) }
  return { text, end }
}

/** Demo helper: remove the downloaded model files from this browser. */
export async function forget() {
  await engine?.unload().catch(() => undefined); engine = null; current = ''
  const w = await W()
  for (const m of [...MODELS.f16, ...MODELS.f32]) await w.deleteModelAllInfoInCache(m).catch(() => undefined)
  await check()
}
export const currentModel = () => shortName(current)
