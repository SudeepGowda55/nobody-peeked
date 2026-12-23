// Every row of the NOT COVERED table, played against the real local Meko and stamped by core/. Fresh names and datapacks each run.
// Clears kept call contents at the end (to stand in for the 7 days running out), so never run it between a scored run and its export.
import fs from 'node:fs'
import { Meko } from '../core/meko.ts'
import { Registrar } from '../core/stamp.ts'
const home = new URL('../.cache/meko-home/', import.meta.url), tok = (f: string) => fs.readFileSync(new URL(f, home), 'utf8').trim()
const m = new Meko('http://127.0.0.1:7841', tok('client.token')), owner = new Meko(m.url, tok('run/admin.token'))
const s = Date.now().toString(36), known = new Set<string>(), log: any[] = []
const person = (n: string) => { const a = `${n}-${s}-${known.size}`; known.add(a); return a }
const root = (await m.call('conversation_create', { agent_id: 'drill', session_id: 'drill-' + s })).id
const pack = async (n: string, off = true) => { const d = (await m.call('datapack_create', { name: `drill-${n}-${s}`, conversation_id: root })).datapack_id; if (off) await m.call('datapack_update', { datapack_id: d, conversation_search_opt_out: true, conversation_id: root }); return d as string }
const as = async (agent: string, dp: string) => {
  const c = (await m.call('conversation_create', { agent_id: agent, session_id: `${agent}-${Math.random()}`, datapack_id: dp })).id, base = { conversation_id: c, agent_id: agent, datapack_id: dp }
  return { c, do: (tool: string, a: any = {}) => m.call(tool, { ...base, ...a }), save: async (text: string, kind?: string, test = '294') => (await m.call('memory_add', { ...base, text, ...(kind ? { metadata: JSON.stringify({ np_test: test, np_kind: kind }) } : {}) })).results[0].id as string }
}
const reg = () => new Registrar(m, a => known.has(a), async () => 'two')
const say = async (what: string, claim: string, dp: string, want: string) => { const c = await reg().stamp(claim, dp); log.push({ what, want, got: c.stamp, certificate: c }); console.log(c.stamp === want ? 'ok  ' : 'DIFF', what, '->', c.stamp, c.stamp === want ? '' : `(expected ${want})`, c.gaps.map(g => g.why).join(' | ')) }
const RESULT = 'The dog in the Swiss classroom was clicked twice as often as the cute one.', TIP = 'I would go with the classroom one for the dog test.', PRED = 'I predict the classroom headline wins because it promises a story.'
const lab = await pack('lab'), analyst = person('analyst'), result = await (await as(analyst, lab)).save(RESULT, 'result')
const tipsOnly = await pack('tips'), out = await pack('claims')   // predictions go elsewhere, so they do not crowd the searches
const claims = async (what: string, want: string, f: (p: Awaited<ReturnType<typeof as>>, agent: string) => Promise<unknown>, dp = lab, agent = person('mara')) => { const p = await as(agent, dp); await f(p, agent); const id = await (await as(agent, out)).save(PRED, 'claim'); await say(what, id, out, want); return id }

const viaSearch = await claims('result shown by memory_search', 'SEEN', p => p.do('memory_search', { query: 'dog classroom' }))
await claims('result shown by context_search', 'SEEN', p => p.do('context_search', { query: 'dog classroom' }))
await claims('result opened by id', 'SEEN', p => p.do('memory_get_by_id', { memory_id: result }))
await claims('result in a list of all notes', 'SEEN', p => p.do('memory_get_all'))
await claims('nothing read', 'CALLED', async () => { })
await claims('own conversation read back', 'NOT COVERED', p => p.do('conversation_get', { conversation_id: p.c, include_messages: true }))
await claims('an artifact opened', 'NOT COVERED', async p => { const a = await p.do('artifact_put', { filename: 'x.txt', content_type: 'text/plain', content_base64: Buffer.from('result').toString('base64') }); await p.do('artifact_get', { content_hash: a.content_hash }) }, tipsOnly)

// the same words, twice
const words = async (peek: boolean) => { const dp = await pack(peek ? 'peek' : 'clean'), ravi = person('manvith'); if (peek) await (await as(ravi, lab)).do('memory_search', { query: 'dog classroom' }); await (await as(ravi, dp)).save(TIP, 'tip'); return dp }
await claims('same words, the tipster had looked, in another conversation and datapack', 'HINTED', p => p.do('memory_search', { query: 'dog test' }), await words(true))
await claims('same words, the tipster had not looked', 'CALLED', p => p.do('memory_search', { query: 'dog test' }), await words(false))
{ const dp = await pack('gap'), t = person('manvith'), a = await as(t, dp); await a.do('conversation_get', {}); await a.save(TIP, 'tip'); await claims("the gap is in the tipster's record", 'NOT COVERED', p => p.do('memory_search', { query: 'dog test' }), dp) }
{ const dp = await pack('unlisted'); await (await as('stranger-' + s, dp)).save(TIP, 'tip'); await claims('a tip from a name not on the list', 'NOT COVERED', p => p.do('memory_search', { query: 'dog test' }), dp) }
{ const dp = await pack('untagged'); await (await as(person('sudeep'), dp)).save('The dog one, the school version did better.'); await claims('an untagged note was shown', 'NOT COVERED', p => p.do('memory_search', { query: 'dog test' }), dp) }
await claims('prediction saved without a name', 'NOT COVERED', async () => { }, lab, '')

// edits and deletes
{ const dp = await pack('edit'), a = await as(person('analyst'), dp), id = await a.save(RESULT, 'result'); let claim = ''
  claim = await claims('result shown', 'SEEN', p => p.do('memory_search', { query: 'dog classroom' }), dp)
  await a.do('memory_update', { memory_id: id, text: 'Nothing to see here.' }); await say('then the result note was reworded', claim, out, 'SEEN')
  await a.do('memory_delete_by_id', { memory_id: id }); await say('then the result note was deleted', claim, out, 'SEEN') }
{ const mara = person('mara'), p = await as(mara, lab), id = await p.save('I predict the cute one wins because it is cute.', 'claim'); await say('predicted before looking', id, lab, 'CALLED')
  await p.do('memory_search', { query: 'dog classroom' }); await say('looked afterwards', id, lab, 'CALLED'); await p.do('memory_update', { memory_id: id, text: PRED }); await say('then reworded the prediction', id, lab, 'SEEN') }

// knowledge base and past conversations
{ const dp = await pack('kb'), a = await as(person('analyst'), dp), id = await a.save(RESULT, 'result'); await a.do('memory_promote', { memory_ids: [id] })
  await claims('result promoted to the knowledge base, then found there', 'NOT COVERED', p => p.do('knowledgebase_search', { query: 'dog classroom clicked' }), dp)
  await claims('the same through context_search', 'NOT COVERED', p => p.do('context_search', { query: 'dog classroom clicked' }), dp) }
{ const dp = await pack('file'), a = await as(person('analyst'), dp), f = new URL('../raw/drill-file.txt', import.meta.url); fs.writeFileSync(f, 'Dog headline test. The classroom version was clicked twice as often as the cute version by readers.\n')
  const up = await a.do('knowledgebase_upload_file', { path: f.pathname }); for (let i = 0; i < 20; i++) { const r = await a.do('knowledgebase_search', { query: 'dog classroom clicked' }); if (r.count) break; await new Promise(r => setTimeout(r, 1000)) }
  if (up.error) console.log('upload:', JSON.stringify(up).slice(0, 200)); await claims('a file in the knowledge base was shown', 'NOT COVERED', p => p.do('knowledgebase_search', { query: 'dog classroom clicked' }), dp) }
{ const dp = await pack('talk', false), a = await as(person('sudeep'), dp); await a.do('conversation_add_message', { input: 'How did the dog test go?', output: 'The headline about the dog in a classroom won easily. Readers clicked it about twice as often as the other version, which only promised a cute video. '.repeat(3) }); await new Promise(r => setTimeout(r, 1500))
  await claims("somebody's past conversation was shown", 'NOT COVERED', async p => { await p.do('context_search', { query: 'How did the dog test go?' }) }, dp) }

// what this cannot see, and what it gets wrong
await claims('HOLE: read the result over the REST list of notes', 'CALLED', () => m.http('GET', `/api/v1/memories?datapack_id=${lab}`))
await claims('HOLE: looked under a second name', 'CALLED', async () => { await (await as(person('someone-else'), lab)).do('memory_search', { query: 'dog classroom' }) })
{ const dp = await pack('framed'), t = person('twisha'), a = await as(t, dp); await (await as(t, lab)).do('memory_search', { query: 'dog classroom' }); await a.save(TIP, 'tip'); await claims("HOLE: somebody searched under the honest tipster's name", 'HINTED', p => p.do('memory_search', { query: 'dog test' }), dp) }
await claims('HOLE: the result note was tagged with the wrong test', 'CALLED', async p => { await p.do('memory_search', { query: 'dog classroom' }) }, await (async () => { const dp = await pack('mistag'); await (await as(person('analyst'), dp)).save(RESULT, 'result', '295'); return dp })())

// contents not kept, and contents expired
await owner.http('PUT', '/api/v1/settings/call-contents', { keep: false })
await claims('listed notes while contents were not kept', 'NOT COVERED', p => p.do('memory_get_all'))
await claims('searched while contents were not kept', 'SEEN', p => p.do('memory_search', { query: 'dog classroom' }))
await owner.http('PUT', '/api/v1/settings/call-contents', { keep: true })
await owner.http('DELETE', '/api/v1/calls/contents'); await say('contents gone, as after 7 days: the first claim again', viaSearch, out, 'SEEN')
console.log((await owner.http('GET', '/api/v1/settings/call-contents')).body.data)
fs.mkdirSync(new URL('results/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('results/drill.json', import.meta.url), JSON.stringify(log, null, 1))
console.log(log.filter(l => l.want === l.got).length, 'of', log.length, 'as expected')
