// Model calls: Groq first, then Kimi K3.1 on Bedrock. Keys come from the environment and are never printed.
import fs from 'node:fs'

const GROQ = 'https://api.groq.com/openai/v1', LEDGER = new URL('../.cache/worker/spend.jsonl', import.meta.url), CAP = 0.9
// USD per million tokens, in and out. Groq's free tier costs nothing. The Bedrock price is assumed, not checked.
const MODELS = [
  { url: GROQ, model: 'openai/gpt-oss-120b', key: 'GROQ_API_KEY', price: [0, 0] },
  { url: GROQ, model: 'openai/gpt-oss-20b', key: 'GROQ_API_KEY', price: [0, 0] },
  { url: `https://bedrock-runtime.${process.env.BEDROCK_REGION ?? 'ap-southeast-2'}.amazonaws.com/openai/v1`, model: 'global.moonshotai.kimi-k3.1', key: 'AWS_BEARER_TOKEN_BEDROCK', price: [1.5, 6] },
].filter(m => process.env[m.key])
const resting = new Map<string, number>()   // model -> when to try it again

export const spent = () => fs.existsSync(LEDGER) ? fs.readFileSync(LEDGER, 'utf8').trim().split('\n').reduce((a, l) => a + JSON.parse(l).usd, 0) : 0
export type Said = { content: string; tool_calls: any[]; thought: string; model: string }

export async function chat(messages: any[], tools?: any[]): Promise<Said> {
  if (!MODELS.length) throw new Error('No model key. Set GROQ_API_KEY, AWS_BEARER_TOKEN_BEDROCK, or both.')
  if (spent() > CAP) throw new Error(`Model spend cap of ${CAP} USD reached.`)
  let why = ''
  for (let round = 0; round < 4; round++) {
    for (const m of MODELS) {
      if ((resting.get(m.model) ?? 0) > Date.now()) continue
      try {
        const r = await fetch(m.url + '/chat/completions', { method: 'POST', signal: AbortSignal.timeout(90_000), headers: { Authorization: 'Bearer ' + process.env[m.key], 'Content-Type': 'application/json' }, body: JSON.stringify({ model: m.model, messages, max_tokens: 2000, temperature: 0.3, ...(tools ? { tools } : {}) }) })
        if (!r.ok) { why = `${m.model} ${r.status} ${(await r.text()).slice(0, 200)}`; if (r.status === 429) resting.set(m.model, Date.now() + (Number(r.headers.get('retry-after')) || 5) * 1000); continue }
        const j: any = await r.json(), a = j.choices[0].message, u = j.usage
        fs.mkdirSync(new URL('.', LEDGER), { recursive: true })
        fs.appendFileSync(LEDGER, JSON.stringify({ at: new Date().toISOString(), model: m.model, in: u.prompt_tokens, out: u.completion_tokens, usd: (u.prompt_tokens * m.price[0] + u.completion_tokens * m.price[1]) / 1e6 }) + '\n')
        return { content: a.content ?? '', tool_calls: a.tool_calls ?? [], thought: a.reasoning ?? a.reasoning_content ?? '', model: m.model }
      } catch (e) { why = `${m.model} ${e}` }
    }
    await new Promise(f => setTimeout(f, 6000 * (round + 1)))
  }
  throw new Error('No model answered. Last reason: ' + why)
}
