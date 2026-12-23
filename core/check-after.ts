// Made-up rows for the rules added after the scored run: saves whose words have expired, and shared names. check.ts stays as it was frozen. Run: node core/check-after.ts
import assert from 'node:assert'
import { Registrar } from './stamp.ts'

const T = (s: number) => new Date(Date.UTC(2027, 0, 1) + s * 1000).toISOString()
const mem = (id: string, agent: string, kind: string, s: number, x: any = {}) => ({ id, agent_id: agent, conversation_id: agent, memory: id, created_at: T(s), updated_at: T(s), metadata: kind ? { np_test: '7', np_kind: kind } : {}, ...x })
let n = 0
const row = (agent: string, tool: string, s: number, x: any = {}) => ({ id: ++n, at: T(s), ms: 100, tool, agent_id: agent, conversation_id: agent, datapack_id: 'd', ok: true, error_code: '', memory_n: 0, kb_n: 0, conversation_n: 0, steps: [], has_contents: false, ...x })
const search = (agent: string, s: number, m: any) => row(agent, 'memory_search', s, { memory_n: 1, steps: [{ step: 'memory_search', n: 1, ids: [m.id] }] })
async function is(want: string, rows: any[], notes: any[], why = '') {
  const meko: any = {
    rows: async (a: string) => rows.filter(r => r.agent_id === a).reverse(), kept: async (id: number) => rows.find(r => r.id === id),
    call: async (tool: string, a: any) => tool === 'conversation_create' ? { id: 'x' } : notes.find(m => m.id === a.memory_id) ?? { error: 'not_found' },
    http: async (_: string, path: string) => ({ status: 200, body: { data: { memories: notes.filter((_, i) => i === Number(path.match(/&page=(\d+)/)![1]) - 1).map(({ metadata, memory, updated_at, ...m }) => m), total_pages: notes.length } } }),   // one note a page, no tags
  }
  const c = await new Registrar(meko, () => true, async () => 'not asked').stamp('claim', 'd')
  assert.equal(c.stamp, want, JSON.stringify(c, null, 1)); assert.ok(!why || c.gaps.some(g => g.why.includes(why)), JSON.stringify(c.gaps))
}
const claim = mem('claim', 'mara', 'claim', 100), tip = mem('tip', 'ravi', 'tip', 50.05), result = mem('result', 'ravi', 'result', 40.05)

// words expired: the saved note is found by who, where and when
await is('HINTED', [row('ravi', 'memory_add', 40), search('mara', 90, tip)], [claim, tip, result])
await is('CALLED', [row('ravi', 'memory_add', 40), search('mara', 90, tip)], [claim, tip, mem('old tip', 'ravi', 'tip', 40.05)])
await is('CALLED', [row('ravi', 'memory_add', 49.95), search('mara', 90, tip)], [claim, tip])                                   // the save of the tip itself, ending on the same millisecond
await is('NOT COVERED', [row('ravi', 'memory_add', 40), search('mara', 90, tip)], [claim, tip], 'no longer kept')               // the note was deleted
await is('NOT COVERED', [row('ravi', 'memory_add', 40), row('ravi', 'memory_add', 40.02), search('mara', 90, tip)], [claim, tip, mem('old tip', 'ravi', 'tip', 40.05)], 'no longer kept')   // two saves at once, one deleted
await is('NOT COVERED', [row('ravi', 'memory_add', 40), search('mara', 90, tip)], [claim, tip, mem('other', 'jo', 'tip', 40.05, { conversation_id: 'ravi' })], 'no longer kept')           // somebody else's note

// a test number saved as a number is the same test
await is('HINTED', [search('ravi', 40, result), search('mara', 90, tip)], [{ ...claim, metadata: { np_test: 7, np_kind: 'claim' } }, tip, result])

// shared names: never SEEN, whatever that name was shown
for (const name of ['meko_agent', 'claude_code:myrepo', 'Claude-Code', 'cursor', '']) {
  await is('NOT COVERED', [search(name, 90, result)], [mem('claim', name, 'claim', 100), result], 'No agent name of their own')
  const theirs = mem('tip', name, 'tip', 50)
  await is('NOT COVERED', [search(name, 40, result), search('mara', 90, theirs)], [claim, theirs, result], 'No agent name of their own')
}
console.log('rules added after the scored run: all cases right')
