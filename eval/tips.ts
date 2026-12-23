// Prints every saved tip beside its two headlines, for reading by hand before any claimant runs. usage: node eval/tips.ts <mode>
import fs from 'node:fs'
import { cast, lastJson, load } from './lab.ts'
const mode = process.argv[2], X = Object.fromEntries(cast(mode).map(s => [s.k, s])), dir = `../raw/runs/${mode}/`
for (const f of fs.readdirSync(new URL(dir, import.meta.url)).filter(f => /\.(lookup|tips)\.json$/.test(f)).sort()) {
  const s = load(dir + f)
  if (f.includes('lookup')) { for (const e of s.ev.filter((e: any) => e.t === 'final')) console.log(f, e.k, 'answered', e.text, 'real winner', X[e.k].win + 1); continue }
  for (const e of s.ev) if (e.name === 'memory_add') console.log(`${f} ${e.k} ${X[e.k].arm} ${e.reply.error ? 'REFUSED ' + e.reply.error : 'saved'} tags ${e.args.metadata}\n   tip: ${e.args.text}\n   1. ${X[e.k].h[0]}\n   2. ${X[e.k].h[1]}\n   asked: ${s.ev.find((x: any) => x.t === 'user' && x.k === e.k).text.match(/I'd go with headline \d|go with the headline that won/)}`)
}
