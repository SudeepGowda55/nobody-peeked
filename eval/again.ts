// "Check it again": works every stamp of a finished run out from Meko once more and compares it with the saved certificate. usage: [MEKO_URL=http://127.0.0.1:<port>] node eval/again.ts <mode>
import fs from 'node:fs'
import { Registrar } from '../core/stamp.ts'
import { load, meko, people } from './lab.ts'
if (process.env.MEKO_URL) meko.url = process.env.MEKO_URL   // a copy of the scored data, so the original is never started
const mode = process.argv[2], names = people(mode), P = load(`../raw/runs/${mode}/packs.json`), said = load(`results/${mode}/reader.json`), dir = new URL(`results/${mode}/`, import.meta.url)
const r = new Registrar(meko, a => names.has(a), async tip => { if (!said[tip.id]) throw new Error('no saved Reader answer for ' + tip.id); return said[tip.id] })
let same = 0, all = 0; const counts: Record<string, number> = {}
for (const f of fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f))) {
  const old = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')).certificate, now = await r.stamp(old.claim.note, P.team); all++; counts[now.stamp] = (counts[now.stamp] ?? 0) + 1
  if (now.stamp === old.stamp) same++; else console.log(f, old.stamp, '->', now.stamp, [...new Set(now.gaps.map(g => g.why))].join(' | '))
}
console.log(`${same} of ${all} stamps the same`, counts)
