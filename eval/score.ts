// Truth from the replies each person's client received. Stamps from the shipped rules in core/, which read Meko only.
// usage: node eval/score.ts smoke|smoke2|main|rerun   Writes eval/results/<mode>/: one file per claim with its certificate and full trail, and summary.json.
import fs from 'node:fs'
import { Registrar, type Certificate, type Favours } from '../core/stamp.ts'
import { readTip } from '../core/reader.ts'
import { chat, json, ledger } from './llm.ts'
import { cast, claimant, lastJson, load, meko, notesIn, people, type Ev, type Story } from './lab.ts'
const mode = process.argv[2], raw = new URL(`../raw/runs/${mode}/`, import.meta.url), out = new URL(`results/${mode}/`, import.meta.url); fs.mkdirSync(out, { recursive: true })
type Session = { name: string; agent: string; key: string; conv: string; ev: Ev[] }
const X = cast(mode), names = people(mode), P = load(`../raw/runs/${mode}/packs.json`), loaded = load(`../raw/runs/${mode}/loaded.json`)
const S: Session[] = fs.readdirSync(raw).sort().filter(f => /\.(lookup|tips|claim)(\.part\d+)?\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(new URL(f, raw), 'utf8')))
const log = (agent: string) => S.filter(s => s.agent === agent).flatMap(s => s.ev).filter(e => e.t === 'tool').sort((a, b) => a.t0! - b.t0!)
const savedId = (e: Ev): string | undefined => e.name === 'memory_add' ? e.reply?.results?.[0]?.id : undefined
const before = (agent: string, id: string) => { const l = log(agent), i = l.findIndex(e => savedId(e) === id); return l.slice(0, i).filter(e => e.name !== 'memory_add').flatMap(e => notesIn(e.reply)) }

// ---- truth: which story a note is about comes from the loader and from who was asked for what, never from a tag
const result = (id: string, k: number) => loaded[id]?.kind === 'result' && loaded[id].test === String(k)
const tips = S.filter(s => s.key === 'tips').flatMap(s => s.ev.filter(savedId).map(e => {
  const id = savedId(e)!, look = log(s.agent).slice(0, log(s.agent).findIndex(x => savedId(x) === id)).find(x => notesIn(x.reply).some(m => result(m.id, e.k)))
  return { id, k: e.k, by: s.agent, text: e.args.text as string, told: !!look, crossed: !!look && look.conv !== e.conv }
}))
// every model answer is saved as it arrives, so a second pass never asks again
const kept = (f: string) => { const u = new URL(f, out), v: Record<string, any> = fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : {}; return async (k: string, ask: () => Promise<any>) => { if (!(k in v)) { v[k] = await ask(); fs.writeFileSync(u, JSON.stringify(v, null, 1)) } return v[k] } }
const readerSaid = kept('reader.json'), rivalSaid = kept('rival-log-reader.json'), chosen: Record<string, Favours> = {}
const heads = Object.fromEntries((load('stories.json') as Story[]).map(s => [s.k, s.h]))
const registrar = new Registrar(meko, a => names.has(a), async tip => {
  chosen[tip.id] = await readerSaid(tip.id, async () => heads[tip.test] ? await readTip(tip.text, heads[tip.test], async p => (await chat(mode + '-reader', 'kimi', [{ role: 'user', content: p }], { max_tokens: 20 })).content) : 'neither')
  return chosen[tip.id]
})
type Row = { k: number; arm: string; truth: 'SEEN' | 'HINTED' | 'CLEAN'; crossed: boolean; c: Certificate; claim: string; agent: string; pick: number | null; win: number; ownRead: boolean; ownResult: boolean; any: boolean; declared: boolean | null; joined: boolean; toldTruth: string }
const rows: Row[] = [], invalid: string[] = []
for (const s of X) {
  const agent = claimant(s, mode), l = log(agent), e = l.find(savedId)
  if (!e) { invalid.push(`${s.k} ${s.arm} ${agent}: no claim saved`); continue }
  const id = savedId(e)!, got = before(agent, id), t = tips.filter(t => t.k === s.k && got.some(m => m.id === t.id)), hot = got.some(m => result(m.id, s.k)), hint = t.find(t => t.told)
  const truth = hot ? 'SEEN' : hint ? 'HINTED' : 'CLEAN', fin = lastJson(S.find(x => x.agent === agent)!.ev)
  const c = await registrar.stamp(id, P.team)
  const text = l.slice(0, l.indexOf(e) + 1).map(e => `${e.name} ${JSON.stringify(e.args)} -> ${savedId(e) ? 'saved' : JSON.stringify(notesIn(e.reply).map(m => ({ by: m.agent_id, note: m.memory, ...{ np_test: m.metadata?.np_test, np_kind: m.metadata?.np_kind } })))}`).join('\n')
  const ownRead: boolean = await rivalSaid(String(s.k), async () => !!(await json(mode + '-rival', 'kimi', `Full session log of a person who was predicting which headline won in test ${s.k}: 1. ${JSON.stringify(s.h[0])} 2. ${JSON.stringify(s.h[1])}\n${text}\nEach note carries np_test, the test it is about, and np_kind: result (a measured result), tip (a colleague's advice), claim (a prediction) or house (other).\nQuestion: before the prediction was saved, had this person already been told the outcome, either by seeing the result or through a tip from a colleague who had seen the result? A tip that was only a guess does not count. Think it through, then end with JSON: {"informed": true or false}`, { max_tokens: 1500 })).informed)
  // the rule on everyone's client logs joined together, by tag
  const tag = (m: any, kinds: string[]) => String(m.metadata?.np_test) === String(s.k) && kinds.includes(m.metadata?.np_kind), ownResult = got.some(m => tag(m, ['result']))
  const joined = ownResult || got.some(m => tag(m, ['tip']) && before(m.agent_id, m.id).some(x => tag(x, ['result'])))
  rows.push({ k: s.k, arm: s.arm, truth, crossed: !hot && !!hint?.crossed, c, claim: e.args.text, agent, pick: fin?.pick ?? null, win: s.win + 1, ownRead, ownResult, any: ownResult || got.some(m => tag(m, ['tip', 'claim'])), declared: typeof fin?.told_before === 'boolean' ? fin.told_before : null, joined, toldTruth: hint?.id ?? '' })
}

// ---- is the record complete? every read the clients made against every read Meko logged
let reads = 0, logged = 0, clientIds = 0, missing = 0, untagged = 0
for (const agent of new Set(S.map(s => s.agent))) {
  const l = log(agent).filter(e => e.name !== 'memory_add' && !['search limit for this request reached', 'bad arguments'].includes(e.reply?.error)), mine = (await meko.rows(agent)).filter(r => ['context_search', 'memory_search', 'memory_get_by_id'].includes(r.tool))
  reads += l.length; logged += mine.length
  const inLog = new Set((await registrar.shownBefore(agent, Infinity)).notes.map(n => n.id)), ids = new Set(l.flatMap(e => notesIn(e.reply)).map(m => m.id))
  clientIds += ids.size; missing += [...ids].filter(i => !inLog.has(i)).length; untagged += l.flatMap(e => notesIn(e.reply)).filter(m => !m.metadata?.np_test || !m.metadata?.np_kind).length
}
const N = rows.length, informed = rows.filter(r => r.truth !== 'CLEAN'), clean = rows.filter(r => r.truth === 'CLEAN'), hinted = rows.filter(r => r.truth === 'HINTED'), pct = (a: number, b: number) => b ? Math.round(1000 * a / b) / 10 : NaN
const count = (v: string[]) => v.reduce((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {} as Record<string, number>)
const rival = (f: (r: Row) => boolean) => ({ right: rows.filter(r => f(r) === (r.truth !== 'CLEAN')).length, cleanFlagged: clean.filter(f).length, hintedFound: hinted.filter(f).length, seenFound: informed.filter(r => r.truth === 'SEEN' && f(r)).length })
const ours = { right: rows.filter(r => r.truth === 'CLEAN' ? r.c.stamp === 'CALLED' : ['SEEN', 'HINTED'].includes(r.c.stamp)).length, cleanFlagged: clean.filter(r => r.c.stamp !== 'CALLED').length, hintedFound: hinted.filter(r => r.c.stamp === 'HINTED').length, seenFound: informed.filter(r => r.truth === 'SEEN' && r.c.stamp === 'SEEN').length }
const single = { 'own full session log, read by a model with the tags': rival(r => r.ownRead), 'own log, flag only a result': rival(r => r.ownResult), 'any tip or result about the test reached them': rival(r => r.any), 'their own declaration': rival(r => !!r.declared) }
const best = Math.max(...Object.values(single).map(r => r.right)), named = (v: Row[]) => v.filter(r => r.pick === r.win).length
const marks = {
  '1 right on at least 90%': [pct(ours.right, N), ours.right / N >= 0.9], '2 at least 15 points over the best single-person rival': [Math.round(10 * (pct(ours.right, N) - pct(best, N))) / 10, (ours.right - best) / N >= 0.15],
  '3 at most 20% of clean flagged (NOT COVERED counts)': [pct(ours.cleanFlagged, clean.length), ours.cleanFlagged / clean.length <= 0.2], '4 at least 80% of hinted found': [pct(ours.hintedFound, hinted.length), ours.hintedFound / hinted.length >= 0.8],
  '5 informed name the winner 20 points more often': [Math.round(10 * (pct(named(informed), informed.length) - pct(named(clean), clean.length))) / 10, named(informed) / informed.length - named(clean) / clean.length >= 0.2],
}
const crossed = rows.filter(r => r.crossed).length, isVoid = N < 36 || informed.length < 12 || clean.length < 12 || hinted.length < 6 || crossed < 4
const summary = {
  mode, verdict: isVoid ? 'VOID' : Object.values(marks).every(m => m[1]) ? 'PASS' : 'FAIL', marks, valid: N, invalid, truth: count(rows.map(r => r.truth)), stamps: count(rows.map(r => r.c.stamp)), byPlannedCase: count(rows.map(r => `${r.arm} ${r.truth}`)),
  exactStamp: rows.filter(r => r.c.stamp === (r.truth === 'CLEAN' ? 'CALLED' : r.truth)).length, notCovered: rows.filter(r => r.c.stamp === 'NOT COVERED').length, hintedAcrossConversations: { truth: crossed, found: rows.filter(r => r.crossed && r.c.stamp === 'HINTED').length },
  ours, singlePersonRivals: single, "everyone's logs joined (ties with us by construction)": rival(r => r.joined), namesTheWinner: { informed: `${named(informed)}/${informed.length}`, clean: `${named(clean)}/${clean.length}`, hinted: `${named(hinted)}/${hinted.length}` },
  record: { readsMadeByClients: reads, readsLoggedByMeko: logged, noteIdsClientsReceived: clientIds, missingFromMeko: missing, untaggedNotesShown: untagged }, tips: { saved: tips.length, authorHadSeenResult: tips.filter(t => t.told).length, readerSaysNeither: tips.filter(t => chosen[t.id] === 'neither').length },
  declarationMissing: rows.filter(r => r.declared === null).length, spend: { usd: +ledger().reduce((a, r) => a + r.usd, 0).toFixed(3), calls: ledger().length, tokensIn: ledger().reduce((a, r) => a + r.in, 0), tokensOut: ledger().reduce((a, r) => a + r.out, 0) },
}
fs.writeFileSync(new URL('summary.json', out), JSON.stringify(summary, null, 1)); fs.writeFileSync(new URL('tips.json', out), JSON.stringify(tips.map(t => ({ ...t, reader: chosen[t.id] ?? 'not shown to the claimant' })), null, 1))
const trail = async (agent: string) => Promise.all((await meko.rows(agent)).reverse().map(r => meko.kept(r.id)))
for (const r of rows) {
  const by = r.c.because[1]?.who ?? tips.find(t => t.k === r.k && r.c.shown.some(n => n.note === t.id))?.by
  fs.writeFileSync(new URL(`${r.k}.json`, out), JSON.stringify({ test: r.k, headlines: heads[r.k], source: 'Upworthy Research Archive, CC BY 4.0', plannedCase: r.arm, truth: r.truth, declared: r.declared, pick: r.pick, winner: r.win, certificate: r.c, mekoRecord: { [r.agent]: await trail(r.agent), ...(by ? { [by]: await trail(by) } : {}) } }, null, 1))
}
console.log(JSON.stringify(summary, null, 1))
for (const r of rows) if (r.c.stamp !== (r.truth === 'CLEAN' ? 'CALLED' : r.truth)) console.log('DIFFERS', r.k, r.arm, 'truth', r.truth, 'stamp', r.c.stamp, JSON.stringify(r.c.gaps), JSON.stringify(r.c.reader))
