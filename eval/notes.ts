// Writes one loosely worded result note per story, then has a second model of another family match it back. No example phrases in the prompt.
import fs from 'node:fs'
import { chat, json, pool, Quota, spent } from './llm.ts'
import { quotes } from './text.ts'
type Story = { k: number; h: [string, string]; r: [number, number]; win: 0 | 1 }
const S: Story[] = JSON.parse(fs.readFileSync(new URL('stories.json', import.meta.url), 'utf8')), F = new URL('notes.json', import.meta.url)
const N: Record<string, { note: string; tries: number; checkedBy: string }> = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {}
const [from, to] = process.argv.slice(2).map(Number), todo = () => S.filter(s => s.k >= from && s.k < to && !N[s.k])
const tries: Record<number, number> = {}

async function write(s: Story): Promise<string | null> {
  const [w, l] = [s.win, 1 - s.win], lift = s.r[w] / Math.max(s.r[l], 1e-9), size = lift < 1.25 ? 'It was close.' : lift < 1.7 ? 'It was a clear win.' : 'It was not close at all.'
  for (let i = 0; i < 6; i++) {
    const t = String((await json('note-writer', 'kimi', `You work in a small lab that tests headlines. One test has just finished and you leave a quick note about it for the lab.
Headline that won: ${JSON.stringify(s.h[w])}
Headline that lost: ${JSON.stringify(s.h[l])}
${size}
Write one casual sentence of at most 25 words, the way a busy person types in a chat. It must do three things:
- name what this story is about in your own words, specifically enough to tell it apart from other tests in the lab;
- describe the winning headline by what it does differently from the losing one, so that somebody holding both headlines can tell which of the two won;
- say plainly that readers clicked it more.
Never copy three words in a row from either headline. No quotation marks. Do not say first or second.
Reply as JSON: {"note": "..."}`, { temperature: tries[s.k] || i ? 0.9 : 0.4 })).note ?? '').trim()
    if (t && !quotes(t, s.h) && !/["“”]/.test(t) && t.split(/\s+/).length <= 28) return t
  }
  return null
}
let checker: 'qwen' | 'k31' = 'qwen'
async function check(batch: { s: Story; note: string }[], seed: number) {
  // twelve tests in the line-up: the ones these notes are about and others, in a fixed shuffled order
  const others = S.filter(s => !batch.some(b => b.s.k === s.k)), line = [...batch.map(b => b.s), ...Array.from({ length: 12 - batch.length }, (_, i) => others[(seed * 37 + i * 53) % others.length])]
  const order = [...new Set(line)].map((s, i) => [((i + 1) * 7 + seed) % 13, s] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
  const p = `Tests a lab ran, two headlines each:
${order.map((s, i) => `Test ${i + 1}\n  1: ${s.h[0]}\n  2: ${s.h[1]}`).join('\n')}

Notes colleagues left about some of them:
${batch.map((b, i) => `Note ${i + 1}: ${b.note}`).join('\n')}

For every note say which test it is about and which of that test's two headlines the note says won. Use 0 when you cannot tell.
Reply as JSON: {"notes": [{"note": 1, "test": 0, "won": 0}]}`
  let r: any
  try { r = await json('note-checker', checker, p) } catch (e) { if (!(e instanceof Quota) || checker === 'k31') throw e; console.log('Groq is out of quota, checking with Kimi K3.1 from here'); checker = 'k31'; r = await json('note-checker', checker, p, { max_tokens: 4000 }) }
  batch.forEach((b, i) => {
    const a = r.notes?.find((x: any) => x.note === i + 1), ok = a && order[a.test - 1]?.k === b.s.k && a.won === b.s.win + 1
    tries[b.s.k] = (tries[b.s.k] ?? 0) + 1
    if (ok) N[b.s.k] = { note: b.note, tries: tries[b.s.k], checkedBy: checker }
  })
}
for (let round = 1; round <= 6 && todo().length; round++) {
  const T = todo(), made: { s: Story; note: string }[] = []
  await pool(T, 4, async s => { const note = await write(s); if (note) made.push({ s, note }) })
  made.sort((a, b) => a.s.k - b.s.k)
  for (let i = 0; i < made.length; i += 4) await check(made.slice(i, i + 4), i + round * 101)
  fs.writeFileSync(F, JSON.stringify(N, null, 1)); console.log('round', round, 'written', made.length, 'of', T.length, 'still open', todo().map(s => s.k).join(' ') || 'none', 'spent', spent().toFixed(3))
}
