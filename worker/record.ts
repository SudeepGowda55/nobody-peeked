// Records every choice a visitor can make, as real runs on a real Meko. usage: npm run record [-- <folder> [test id]]   then: npm run recheck [-- <folder>]
// MEKO_URL is http://127.0.0.1:7777 unless set. MEKO_TOKEN is what `meko token` prints. Models: GROQ_API_KEY, AWS_BEARER_TOKEN_BEDROCK, or both.
// Files that exist are kept, so a stopped recording carries on where it was.
import fs from 'node:fs'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { Meko } from '../core/meko.ts'
import { readTip } from '../core/reader.ts'
import type { Read, Stamp } from '../core/stamp.ts'
import { chat, spent } from './models.ts'
import { openLab, Room, stamp, type LabState } from './room.ts'
import { SOURCE, TESTS, type Test } from './tests.ts'

const recheck = process.argv.includes('--recheck'), [folder = 'my-runs', only] = process.argv.slice(2).filter(a => !a.startsWith('--')), out = path.resolve(folder)
const meko = new Meko(process.env.MEKO_URL ?? 'http://127.0.0.1:7777', process.env.MEKO_TOKEN ?? '')
const write = (f: string, v: unknown) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n') }, read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'))
const about = await meko.http('GET', '/api/v1/datapacks').catch(() => ({ status: 0, body: null }))
if (about.status !== 200) { console.error(`Meko at ${meko.url} said ${about.status || 'nothing'}. Is it running, and is MEKO_TOKEN set?`); process.exit(1) }

const CHOICES: Record<string, { expect: Stamp; steps: (r: Room, t: Test, pick: 0 | 1) => Promise<unknown> }> = {
  'cold': { expect: 'CALLED', steps: (r, t, p) => r.claim(t, p) },
  'ask-ravi': { expect: 'HINTED', steps: async (r, t, p) => { await r.tip('Ravi', t, t.tip, true); await r.look(t, 'tip'); await r.claim(t, p) } },
  'look': { expect: 'SEEN', steps: async (r, t, p) => { await r.look(t, 'result'); await r.claim(t, p) } },
  'ask-jo': { expect: 'CALLED', steps: async (r, t, p) => { await r.tip('Jo', t, t.tip, false); await r.look(t, 'tip'); await r.claim(t, p) } },
  'no-name': { expect: 'NOT COVERED', steps: (r, t, p) => r.claim(t, p, false) },
}
// Which datapacks belong to this recording. Not published.
const STATE = path.join(import.meta.dirname, '../.cache/worker', path.basename(out) + '.json')
if (recheck && !fs.existsSync(STATE)) { console.error(`${folder} was not recorded on this machine, so its Meko is not here to ask.`); process.exit(1) }
const state: { lab: LabState; rooms: Record<string, { id: string; pack: string }> } = fs.existsSync(STATE) ? read(STATE) : { lab: await openLab(meko), rooms: {} }
write(STATE, state)
const files = TESTS.flatMap(t => Object.entries(CHOICES).flatMap(([choice, c]) => ([0, 1] as const).map(pick => ({ t, choice, ...c, pick, file: `${t.id}/${choice}-${pick}.json` }))))

for (const t of TESTS) if (!recheck && (!only || only === t.id)) {
  const f = path.join(out, t.id, 'tip.json')
  if (!fs.existsSync(f)) {   // the Reader reads each prepared tip once
    let model = ''; const favours = await readTip(t.tip, t.headlines, async p => { const s = await chat([{ role: 'user', content: p }]); model = s.model; return s.content })
    write(f, { test: t.id, text: t.tip, reader: { favours, model } }); console.log('tip', t.id, favours, model)
  }
  write(path.join(out, t.id, 'result.json'), { test: t.id, rates: t.rates, winner: t.winner, note: t.result, source: SOURCE })
  const told: Read = read(f).reader.favours
  if (told === 'neither') {   // it would turn Ravi's hint into CALLED
    fs.rmSync(f); console.error(`The model read our own tip for test ${t.id} as pointing to neither headline. With that answer a real hint would be stamped CALLED, so this test was not recorded. Run the command again to ask again.`); process.exit(1)
  }
  const favours = new Map<string, Read>([[t.tip, told]])
  for (const x of files.filter(x => x.t === t && !fs.existsSync(path.join(out, x.file)))) {
    const began = Date.now(), room = await Room.open(meko, state.lab); state.rooms[x.file] = { id: room.id, pack: room.pack }; write(STATE, state)
    await x.steps(room, t, x.pick)
    const { certificate, hash, ruleBook, registrar } = await room.certify(favours)
    write(path.join(out, x.file), {
      version: 1, recorded: true, recordedAt: new Date(began).toISOString(), test: { id: t.id, headlines: t.headlines, source: SOURCE }, choice: x.choice, pick: x.pick, rates: t.rates, winner: t.winner,
      expected: x.expect, asExpected: certificate.stamp === x.expect, room: room.id, models: [...new Set(room.done.flatMap(d => d.models))],
      hash, certificate, ruleBook, timeline: await room.timeline(), registrar,
    })
    console.log(certificate.stamp === x.expect ? 'ok  ' : 'DIFF', x.file, certificate.stamp, `${Math.round((Date.now() - began) / 1000)} s, spent ${spent().toFixed(3)}`, certificate.claim.text)
  }
}
if (recheck) for (const { t, file } of files.filter(x => fs.existsSync(path.join(out, x.file)))) {   // every stamp worked out from Meko once more, with a fresh Registrar and the Reader's saved answer
  const f = path.join(out, file), run = read(f), now = await stamp(meko, state.lab, state.rooms[file], run.certificate.claim.note, new Map([[t.tip, read(path.join(out, t.id, 'tip.json')).reader.favours]]))
  write(f, { ...run, again: { at: new Date().toISOString(), sameStamp: now.stamp === run.certificate.stamp, identical: isDeepStrictEqual(now, run.certificate), certificate: now } })
  console.log(file, run.certificate.stamp, '->', now.stamp, isDeepStrictEqual(now, run.certificate) ? 'identical' : 'not identical')
}

const there = files.filter(x => fs.existsSync(path.join(out, x.file))), first = there.map(x => read(path.join(out, x.file)))
// No click rates or winners in here: the page loads this file before the visitor picks.
write(path.join(out, 'index.json'), {
  version: 1, recorded: { from: first.map(r => r.recordedAt).sort()[0], to: first.map(r => r.recordedAt).sort().at(-1) }, meko: { edition: 'open source, on one machine', version: process.env.MEKO_VERSION ?? 'not given' },
  models: [...new Set(first.flatMap(r => r.models))], checkedAgain: first.length > 0 && first.every(r => r.again),
  tests: TESTS.map(t => ({ id: t.id, headlines: t.headlines, source: SOURCE, tip: `${t.id}/tip.json`, result: `${t.id}/result.json` })),
  runs: there.map((x, i) => ({ file: x.file, test: x.t.id, choice: x.choice, pick: x.pick, stamp: first[i].certificate.stamp, hash: first[i].hash })),
})
console.log(`${there.length} of ${files.length} runs in ${folder}, ${first.filter(r => r.asExpected).length} as expected.`)
