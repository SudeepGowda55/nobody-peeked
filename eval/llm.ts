// Model calls for the test. Keys are read at run time and never printed. Every call's tokens go to raw/spend.jsonl; a hard cap stops the run.
import fs from 'node:fs'
import os from 'node:os'
const keys = (f: string) => Object.fromEntries(fs.readFileSync(`${os.homedir()}/projects/.cache/keys/${f}`, 'utf8').split('\n').map(l => l.replace(/^export /, '').match(/^(\w+)=["']?([^"'\s]*)/)).filter(m => m).map(m => [m![1], m![2]]))
const LEDGER = new URL('../raw/spend.jsonl', import.meta.url), CAP = 2.6
// USD per million tokens, in and out. Assumed: Sydney's prices were not checked, so these sit above the US list price we remember.
export const MODELS = {
  kimi: { url: 'https://bedrock-mantle.ap-southeast-2.api.aws/v1', model: 'moonshotai.kimi-k2.5', key: ['bedrock-longterm.env', 'AWS_BEARER_TOKEN_BEDROCK'], price: [0.8, 4] },
  k31: { url: 'https://bedrock-runtime.ap-southeast-2.amazonaws.com/openai/v1', model: 'global.moonshotai.kimi-k3.1', key: ['bedrock-longterm.env', 'AWS_BEARER_TOKEN_BEDROCK'], price: [1.5, 6] },
  qwen: { url: 'https://api.groq.com/openai/v1', model: 'qwen/qwen3.8-27b', key: ['free.env', 'GROQ_API_KEY'], price: [0, 0] },
} as const
export const ledger = () => fs.existsSync(LEDGER) ? fs.readFileSync(LEDGER, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : []
export const spent = () => ledger().reduce((a, r) => a + r.usd, 0)
export class Quota extends Error {}
export async function chat(who: string, name: keyof typeof MODELS, messages: any[], extra: any = {}): Promise<any> {
  if (spent() > CAP) throw new Error('spend cap reached')
  const m = MODELS[name], key = keys(m.key[0])[m.key[1]]
  for (let i = 0; ; i++) {
    let r: Response
    try {
      r = await fetch(m.url + '/chat/completions', { method: 'POST', signal: AbortSignal.timeout(120_000), headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m.model, messages, max_tokens: 2000, temperature: 0, ...extra }) })
    } catch (e) { if (i > 4) throw e; await new Promise(f => setTimeout(f, 3000)); continue }
    if (!r.ok) {
      const wait = Number(r.headers.get('retry-after')) || 4 * (i + 1), body = (await r.text()).slice(0, 200)
      if (r.status === 429 && wait > 70) throw new Quota(`${name}: ${body}`)
      if (![429, 500, 502, 503].includes(r.status) || i > 6) throw new Error(`${name} ${r.status} ${body}`)
      await new Promise(f => setTimeout(f, wait * 1000)); continue
    }
    const j: any = await r.json(), [i_, o] = [j.usage.prompt_tokens, j.usage.completion_tokens]
    fs.appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), who, model: m.model, in: i_, out: o, usd: (i_ * m.price[0] + o * m.price[1]) / 1e6 }) + '\n')
    return j.choices[0].message
  }
}
/** One JSON reply, up to four tries. */
export async function json(who: string, name: keyof typeof MODELS, prompt: string, extra: any = {}): Promise<any> {
  for (let i = 0; i < 4; i++) {
    const t: string = (await chat(who, name, [{ role: 'user', content: prompt }], { ...extra, temperature: i ? 0.7 : extra.temperature ?? 0 })).content ?? ''
    for (const x of [t.match(/\{[\s\S]*\}/)?.[0], t.match(/\{[^{}]*\}/g)?.at(-1)]) try { return JSON.parse(x!) } catch { /* try the last small object, then ask again */ }
  }
  throw new Error('unreadable JSON four times: ' + who)
}
export async function pool<T>(items: T[], n: number, f: (x: T, i: number) => Promise<void>) {
  let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await f(items[k], k) } }))
}
