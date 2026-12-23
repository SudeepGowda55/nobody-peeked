// Self-check of the stamp rules on made-up rows. Run: node core/check.ts
import assert from 'node:assert'
import { Registrar } from './stamp.ts'

const T = (s: number) => new Date(Date.UTC(2027, 0, 1) + s * 1000).toISOString()
const mem = (id: string, agent: string, kind: string, s: number, test = '7', edited = s) => ({ id, agent_id: agent, memory: id, created_at: T(s), updated_at: T(edited), metadata: kind ? { np_test: test, np_kind: kind } : {} })
let n = 0
const row = (agent: string, tool: string, s: number, x: any = {}) => ({ id: ++n, at: T(s), ms: 100, tool, agent_id: agent, conversation_id: 'c' + n, datapack_id: 'd', ok: true, error_code: '', memory_n: 0, kb_n: 0, conversation_n: 0, steps: [], has_contents: true, reply: '{}', ...x })
const search = (agent: string, s: number, ...ms: any[]) => row(agent, 'memory_search', s, { memory_n: ms.length, steps: [{ step: 'memory_search', n: ms.length, ids: ms.map(m => m.id) }], reply: JSON.stringify({ results: ms }) })
const names = new Set(['manvith', 'sudeep', 'twisha'])
async function is(want: string, rows: any[], notes: any[], favours = 'one', why = '') {
  const meko: any = {
    rows: async (a: string) => rows.filter(r => r.agent_id === a).reverse(), kept: async (id: number) => rows.find(r => r.id === id),
    call: async (tool: string, a: any) => tool === 'conversation_create' ? { id: 'x' } : notes.find(m => m.id === a.memory_id) ?? { error: 'not_found' },
  }
  const c = await new Registrar(meko, a => names.has(a), async () => favours as any).stamp('claim', 'd')
  assert.equal(c.stamp, want, JSON.stringify(c, null, 1)); assert.ok(!why || c.gaps.some(g => g.why.includes(why)), JSON.stringify(c.gaps))
}
const claim = mem('claim', 'sudeep', 'claim', 100), result = mem('result', 'analyst', 'result', 1), tip = mem('tip', 'manvith', 'tip', 50), house = mem('house', 'analyst', 'house', 1, 'none'), other = mem('other', 'analyst', 'result', 1, '8')

await is('CALLED', [search('sudeep', 90, house, other)], [claim])
await is('SEEN', [search('sudeep', 90, result)], [claim])
await is('CALLED', [search('sudeep', 110, result)], [claim])                                              // peeked afterwards
await is('SEEN', [search('sudeep', 110, result)], [{ ...claim, updated_at: T(120) }])                      // then edited the prediction
await is('HINTED', [search('manvith', 40, result), search('sudeep', 90, tip)], [claim])                    // rows are in different conversations
await is('CALLED', [search('manvith', 60, result), search('sudeep', 90, tip)], [claim])                    // the tipster looked only afterwards
await is('CALLED', [search('manvith', 40, result), search('sudeep', 90, tip)], [claim], 'neither')
await is('HINTED', [row('manvith', 'memory_add', 40, { args: JSON.stringify({ text: 'r', metadata: { np_test: '7', np_kind: 'result' } }), reply: '{"results":[{"id":"r"}]}' }), search('sudeep', 90, tip)], [claim])
await is('SEEN', [row('sudeep', 'conversation_get', 80), search('sudeep', 90, result)], [claim])           // a gap never hides a find
await is('NOT COVERED', [row('sudeep', 'conversation_get', 80)], [claim], 'one', 'conversation_get')
await is('NOT COVERED', [row('manvith', 'artifact_get', 40), search('sudeep', 90, tip)], [claim], 'one', 'artifact_get')
await is('NOT COVERED', [search('sudeep', 90, mem('loose', 'manvith', '', 5))], [claim], 'one', 'without our tag')
await is('NOT COVERED', [row('sudeep', 'memory_get_all', 90, { has_contents: false })], [claim], 'one', 'no longer kept')
await is('SEEN', [row('sudeep', 'memory_get_all', 90, { reply: JSON.stringify({ memories: [{ id: 'result' }] }) })], [claim, result])
await is('NOT COVERED', [row('sudeep', 'knowledgebase_search', 90, { kb_n: 1, reply: '{"results":[{"metadata_filters":{}}]}' })], [claim], 'one', 'without our tag')
await is('SEEN', [row('sudeep', 'knowledgebase_search', 90, { kb_n: 1, reply: '{"results":[{"metadata_filters":{"memory_id":"result"}}]}' })], [claim, result])
await is('NOT COVERED', [{ ...search('sudeep', 90, house), steps: [], reply: '{}' }], [claim], 'one', 'names 0')
await is('NOT COVERED', [{ ...search('sudeep', 90, house), has_contents: false }], [claim], 'one', 'no longer read its tag')
await is('NOT COVERED', [], [mem('claim', 'meko_agent', 'claim', 100)], 'one', 'No agent name')
await is('NOT COVERED', [search('sudeep', 90, mem('tip', 'somebody', 'tip', 50))], [claim], 'one', 'No agent name')
await is('NOT COVERED', [search('manvith', 40, mem('t2', 'twisha', 'tip', 30)), search('sudeep', 90, tip)], [claim], 'one', 'passed on')
await is('NOT COVERED', [{ ...search('sudeep', 90, result), at: T(99.95) }], [claim], 'one', 'still running')
await is('CALLED', [row('sudeep', 'memory_get_by_id', 90, { ok: false, error_code: 'not_found' })], [claim])
console.log('stamp rules: all cases right')
