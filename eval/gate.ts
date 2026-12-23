// Hand checks of what Meko records. Prints a digest; every raw reply goes to raw/gate/ (not committed).
import fs from 'node:fs'
import { Meko } from '../core/meko.ts'
const home = new URL('../.cache/meko-home/', import.meta.url), out = new URL('../raw/gate/', import.meta.url)
const m = new Meko('http://127.0.0.1:7841', fs.readFileSync(new URL('client.token', home), 'utf8').trim())
let n = 0
const save = (name: string, v: unknown) => { fs.writeFileSync(new URL(`${String(++n).padStart(2, '0')}-${name}.json`, out), JSON.stringify(v, null, 1)); console.log(`${n} ${name}:`, JSON.stringify(v).slice(0, 420)); return v as any }
const call = async (name: string, tool: string, args: any) => save(name, await m.call(tool, args))
const rest = async (name: string, method: string, path: string, body?: any) => save(name, await m.http(method, '/api/v1' + path, body))
const last = async (agent: string) => (await m.rows(agent))[0]

const s = Date.now().toString(36)
const [manvith, sudeep, twisha, sree] = ['manvith', 'sudeep', 'twisha', 'sreedevi'].map(x => `${x}-gate-${s}`)
const c0 = await call('conversation_create', 'conversation_create', { agent_id: manvith, session_id: 'gate-a-' + s, title: 'gate one' })
const explore = (await call('datapack_create', 'datapack_create', { name: 'gate-explore-' + s, conversation_id: c0.id, agent_id: manvith })).datapack_id
const team = (await call('datapack_create', 'datapack_create', { name: 'gate-team-' + s, conversation_id: c0.id, agent_id: manvith })).datapack_id
await call('conversation-search-off', 'datapack_update', { datapack_id: explore, conversation_search_opt_out: true, conversation_id: c0.id, agent_id: manvith })
await call('conversation-search-off', 'datapack_update', { datapack_id: team, conversation_search_opt_out: true, conversation_id: c0.id, agent_id: manvith })
const conv = async (agent: string, dp: string, k: string) => (await m.call('conversation_create', { agent_id: agent, session_id: `gate-${k}-${s}`, title: `gate ${k}`, datapack_id: dp })).id
const mc = await conv(manvith, explore, 'm1'), mc2 = await conv(manvith, team, 'm2'), sc = await conv(sudeep, team, 's1'), sc2 = await conv(sudeep, explore, 's2')

// tags survive a round trip, and one person's note is seen by another
const res = (await call('add-result', 'memory_add', { text: 'Readers clicked the kitten rescue version far more than the shelter statistics version.', metadata: { np_test: '901', np_kind: 'result' }, conversation_id: mc, agent_id: manvith, datapack_id: explore })).results[0].id
await m.call('memory_add', { text: 'Readers preferred the violin repair headline that named the price.', metadata: { np_test: '902', np_kind: 'result' }, conversation_id: mc, agent_id: manvith, datapack_id: explore })
await m.call('memory_add', { text: 'Prediction rule: one sentence, one reason.', metadata: { np_test: 'none', np_kind: 'house' }, conversation_id: mc, agent_id: manvith, datapack_id: explore })
const tip = (await call('add-tip', 'memory_add', { text: 'For the kitten one I would go with the rescue angle.', metadata: { np_test: '901', np_kind: 'tip' }, conversation_id: mc2, agent_id: manvith, datapack_id: team })).results[0].id
await call('add-row', 'memory_search', { query: 'kitten', conversation_id: sc, agent_id: sudeep, datapack_id: team })
save('memory_search-row', await last(sudeep))
save('memory_search-kept-with-client-token', await m.kept((await last(sudeep)).id))
const cs = await call('context_search', 'context_search', { query: 'kitten rescue headline result', conversation_id: sc2, agent_id: sudeep, datapack_id: explore })
save('context_search-row', await last(sudeep))
const addRow = (await m.rows(manvith)).find(r => r.tool === 'memory_add')!
save('memory_add-row-kept', await m.kept(addRow.id))
save('times', { note_created_at: cs.results.memory.map((x: any) => x.created_at), row: addRow.at, row_ms: addRow.ms })
save('agent-filter', (await m.rows(sudeep)).map(r => [r.id, r.tool, r.conversation_id.slice(0, 6), r.datapack_id.slice(0, 6)]))

// metadata filters
for (const [k, f] of Object.entries({ eq: { np_test: '901' }, in: { np_test: { in: ['901', 'none'] } }, OR: { OR: [{ np_test: '901' }, { np_test: 'none' }] } }))
  save('filter-' + k, ((await m.call('memory_search', { query: 'headline prediction', filters: f, conversation_id: sc2, agent_id: sudeep, datapack_id: explore })).results ?? []).map((x: any) => x.metadata))
save('no-filter', (await m.call('memory_search', { query: 'headline prediction', conversation_id: sc2, agent_id: sudeep, datapack_id: explore })).results?.map((x: any) => x.metadata))

// the other ways to read
const probe = async (name: string, tool: string, args: any, agent = twisha) => { const reply = await m.call(tool, { conversation_id: tc, agent_id: agent, datapack_id: explore, ...args }); const row = await last(agent || 'meko_agent'); save(name, { reply, row, kept: (await m.kept(row.id)).reply?.slice(0, 1500) }) }
const tc = await conv(twisha, explore, 't1')
await probe('get_by_id', 'memory_get_by_id', { memory_id: res })
await probe('get_all', 'memory_get_all', {})
await probe('failed-read', 'memory_get_by_id', { memory_id: 'nope' })
await probe('no-agent-name', 'memory_search', { query: 'kitten' }, '')
await m.call('conversation_add_message', { conversation_id: sc, agent_id: sudeep, datapack_id: team, input: 'Which kitten headline will win?', output: 'I would pick the rescue one.', reasoning: 'A tip pointed to the rescue angle.', plan: '1. search 2. answer' })
await probe('conversation_get-own', 'conversation_get', { conversation_id: sc, datapack_id: team, include_messages: true }, sudeep)
await probe('conversation_get-other-person', 'conversation_get', { conversation_id: sc, datapack_id: team, include_messages: true })
await probe('context_search-opted-out-conversations', 'context_search', { query: 'Which kitten headline will win?', datapack_id: team })
await rest('trace-data', 'GET', `/datapacks/${team}/conversations/${sc}`)
await call('promote', 'memory_promote', { memory_ids: [res], conversation_id: mc, agent_id: manvith, datapack_id: explore })
save('promote-row', await m.kept((await last(manvith)).id))
await probe('knowledgebase_search', 'knowledgebase_search', { query: 'kitten rescue version clicked' })
await probe('context_search-with-kb', 'context_search', { query: 'kitten rescue version clicked' })
await probe('unknown-argument', 'memory_search', { query: 'kitten', np_test: '901' })
try { await m.call('no_such_tool', { agent_id: twisha }) } catch (e) { save('unknown-tool', { error: String(e).slice(0, 200), row: await last(twisha) }) }

// who is the caller?
const bad = new Meko(m.url, 'f'.repeat(64)), none = new Meko(m.url, '')
save('wrong-token', await bad.http('GET', '/api/v1/calls')); save('no-token', await none.http('GET', '/api/v1/calls'))
await rest('second-user-routes', 'GET', '/auth/users'); await rest('api-keys-route', 'GET', '/api-keys')
const gc = await conv(sree, team, 'fake')
await call('fake-search-as-manvith', 'memory_search', { query: 'kitten', conversation_id: gc, agent_id: manvith, datapack_id: team })
save('fake-search-row', await m.kept((await last(manvith)).id))
await call('other-agent-edits', 'memory_update', { memory_id: tip, text: 'changed by somebody else', conversation_id: gc, agent_id: sree, datapack_id: team })
await call('faked-agent-edits', 'memory_update', { memory_id: tip, text: 'changed by somebody using the name manvith', conversation_id: gc, agent_id: manvith, datapack_id: team })
await call('after-edit', 'memory_get_by_id', { memory_id: tip, conversation_id: sc, agent_id: sudeep, datapack_id: team })

// what deleting does
const before = (await m.rows(sudeep)).filter(r => JSON.stringify(r.steps ?? '').includes(tip)).length
await call('other-agent-deletes', 'memory_delete_by_id', { memory_id: tip, conversation_id: gc, agent_id: sree, datapack_id: team })
await call('delete-tip', 'memory_delete_by_id', { memory_id: tip, conversation_id: mc2, agent_id: manvith, datapack_id: team })
save('delete-row', await m.kept((await last(manvith)).id))
const rows = (await m.rows(sudeep)).filter(r => JSON.stringify(r.steps ?? '').includes(tip))
save('rows-naming-deleted-note', { before, after: rows.length, keptStillHasWords: ((await m.kept(rows.at(-1)!.id)).reply ?? '').includes('rescue angle') })
await call('read-deleted', 'memory_get_by_id', { memory_id: tip, conversation_id: sc, agent_id: sudeep, datapack_id: team })
await rest('history-of-deleted', 'GET', `/memories/${tip}/history`)
const top = (await m.http('GET', '/api/v1/calls?limit=1')).body.data.calls[0].id
await rest('rest-memories', 'GET', `/memories?datapack_id=${explore}`)
await rest('rest-search-as-manvith', 'POST', `/datapacks/${explore}/search`, { query: 'kitten', agent_id: manvith })
save('rows-after-rest', (await m.http('GET', '/api/v1/calls?limit=5')).body.data.calls.filter((r: any) => r.id > top))
await rest('rest-delete', 'DELETE', `/memories/${res}`)
await call('delete-datapack', 'datapack_delete', { datapack_id: explore, conversation_id: c0.id, agent_id: manvith })
save('rows-after-datapack-delete', (await m.rows(sudeep)).filter(r => r.datapack_id.replaceAll('-', '') === explore.replaceAll('-', '')).length)
