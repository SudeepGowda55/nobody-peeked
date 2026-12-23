// Copies the steps and the reasoning each recorded assistant saved in Meko into runs/thoughts.json, by call number. usage: node worker/thoughts.ts, with MEKO_URL and MEKO_TOKEN of the Meko that made the runs.
// They are kept apart from the runs, so the certificates and their fingerprints stay as they were.
import fs from 'node:fs'
import { Meko } from '../core/meko.ts'

const RUNS = new URL('../runs/', import.meta.url), read = (f: string) => JSON.parse(fs.readFileSync(new URL(f, RUNS), 'utf8'))
const meko = new Meko(process.env.MEKO_URL ?? 'http://127.0.0.1:7777', process.env.MEKO_TOKEN ?? ''), calls: Record<string, { steps: string[]; reasoning: string; cut: boolean }> = {}
for (const r of read('index.json').runs) for (const c of read(r.file).timeline) if (c.tool === 'conversation_add_message') {
  const k = await meko.kept(c.call), a = JSON.parse(k.args)
  if (k.agent_id !== c.agent || k.conversation_id !== c.conversation || !a.reasoning) throw new Error(`Call ${c.call} in this Meko is not the one in ${r.file}, or its words are gone.`)
  calls[c.call] = { steps: a.plan, reasoning: a.reasoning, cut: a.reasoning.length === 1500 }   // worker/assistant.ts saves the first 1,500 characters
}
const about = 'From the kept words of each conversation_add_message call. Our code wrote the steps. The reasoning is the last that the model returned in that session, in its own words, cut at 1,500 characters by our code. No stamp uses either.'
fs.writeFileSync(new URL('thoughts.json', RUNS), JSON.stringify({ version: 1, about, calls }, null, 1) + '\n')
console.log(Object.keys(calls).length, 'saved sessions,', Object.values(calls).filter(c => c.cut).length, 'cut')
