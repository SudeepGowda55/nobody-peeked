// Made-up rows for the rules added after the scored run: expired words, changed notes, shared names, calls without a name, saves at the same moment. check.ts stays as it was frozen. Run: node core/check-after.ts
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
  return c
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
for (const name of ['meko_agent', ' meko_agent ', 'claude_code:myrepo', 'Claude-Code', 'claude-code/myrepo', 'claude_code_myrepo', 'cursor', 'cursor-agent', 'codex-cli', 'kiro-cli', 'gemini', 'gemini_cli', 'windsurf', 'vscode', 'VS Code', 'copilot', 'github_copilot', 'cline', 'chatgpt', 'assistant', 'agent', 'default', 'user', '']) {
  await is('NOT COVERED', [search(name, 90, result)], [mem('claim', name, 'claim', 100), result], 'No agent name of their own')
  const theirs = mem('tip', name, 'tip', 50)
  await is('NOT COVERED', [search(name, 40, result), search('mara', 90, theirs)], [claim, theirs, result], 'No agent name of their own')
}
for (const name of ['claudette', 'agent-mara', 'user_ravi', 'clinevere']) await is('SEEN', [search(name, 90, result)], [mem('claim', name, 'claim', 100), result])   // a person's own name

// words expired, and the note was changed after it was shown
const kept = (r: any, m: any) => ({ ...r, has_contents: true, reply: JSON.stringify({ results: [m] }) }), later = (m: any, s = 95) => ({ ...m, memory: 'new words', updated_at: T(s) })
const quotes = (c: any, ...words: string[]) => { assert.deepEqual(c.because.map((b: any) => b.words), words); assert.ok(!JSON.stringify(c).includes('new words'), JSON.stringify(c)) }
const sees = search('ravi', 92, result), told = search('mara', 90, tip)                                                                    // ravi looks only after mara was shown his tip, then rewords it
await is('CALLED', [sees, kept(told, tip)], [claim, later(tip), result])
await is('NOT COVERED', [sees, told], [claim, later(tip), result], 'original words are gone')
await is('NOT COVERED', [sees, told], [claim, { ...later(tip), metadata: { np_test: '7', np_kind: 'claim' } }, result], 'original words are gone')
await is('HINTED', [search('ravi', 40, result), told, search('mara', 97, tip)], [claim, later(tip), result])                               // shown again after the change, so the new words are the words shown
quotes(await is('SEEN', [search('mara', 90, result)], [claim, later(result)], 'original words are gone'), '')
quotes(await is('SEEN', [kept(search('mara', 90, result), result)], [claim, later(result)]), 'result')

// a person's own saved result, words expired, then changed
quotes(await is('SEEN', [row('mara', 'memory_add', 40)], [claim, later(mem('mine', 'mara', 'result', 40.05))], 'original words are gone'), '')
quotes(await is('HINTED', [row('ravi', 'memory_add', 40), told], [claim, tip, later(result)], 'original words are gone'), 'tip', '')      // the tipster's gap stays on the certificate

// a call without a name, in a conversation the person used
const noName = (conv: string, tool: string, s: number, x: any = {}) => ({ ...search('meko_agent', s, result), tool, conversation_id: conv, ...x })
await is('NOT COVERED', [noName('mara', 'memory_search', 90)], [claim, result], 'without a name')
await is('NOT COVERED', [noName('mara', 'conversation_get', 90)], [claim, result], 'without a name')
await is('NOT COVERED', [noName('real', 'memory_search', 90)], [{ ...claim, conversation_id: undefined, run_id: 'real' }, result], 'without a name')   // memory_get_by_id names the conversation run_id
await is('NOT COVERED', [noName('ravi', 'context_search', 40), told], [claim, tip, result], 'without a name')
await is('NOT COVERED', [noName('mara', 'memory_search', 99.95)], [claim, result], 'without a name')
await is('CALLED', [noName('mara', 'memory_search', 110), noName('mara', 'conversation_create', 80), noName('mara', 'memory_get_by_id', 85, { ok: false, error_code: 'not_found' })], [claim, result])
const stray = await is('CALLED', [noName('elsewhere', 'memory_search', 90)], [claim, result])                                               // can't be tied to anybody, so the small print says so
assert.ok(stray.limits.includes('without a name'))

// saves at the same moment as the claim or tip
const saves = (agent: string, s: number, m: any, x: any = {}) => row(agent, 'memory_add', s, { has_contents: true, args: JSON.stringify({ text: m.memory, metadata: m.metadata }), reply: JSON.stringify({ results: [{ id: m.id }] }), ...x })
const mine = mem('mine', 'mara', 'result', 99.97), also = { conversation_id: 'mara-2' }
await is('CALLED', [saves('mara', 99.95, claim)], [claim])
await is('CALLED', [row('mara', 'memory_add', 99.95)], [claim])
await is('NOT COVERED', [saves('mara', 99.95, claim), saves('mara', 99.96, mine)], [claim, mine], 'still running')
await is('NOT COVERED', [saves('mara', 99.95, claim), saves('mara', 99.96, mine, also)], [claim, { ...mine, ...also }], 'still running')
await is('NOT COVERED', [row('mara', 'memory_add', 99.95), row('mara', 'memory_add', 99.96)], [claim, mine], 'still running')                // words expired, the same conversation: we can't say which save was which
await is('NOT COVERED', [row('mara', 'memory_add', 99.95), row('mara', 'memory_add', 99.96, also)], [claim, { ...mine, ...also }], 'still running')
await is('NOT COVERED', [saves('ravi', 50, tip), saves('ravi', 50, mem('mine', 'ravi', 'result', 50.02)), told], [claim, tip], 'still running')
await is('SEEN', [saves('mara', 99.9, mine), saves('mara', 100, claim)], [claim, mine])                                                      // finished on the same millisecond
await is('CALLED', [saves('mara', 99.95, claim), row('mara', 'memory_update', 119)], [later(claim, 120)])                                    // a reworded claim: its own save is long over
await is('CALLED', [row('mara', 'memory_add', 99.95), row('mara', 'memory_update', 119)], [later(claim, 120)])
console.log('rules added after the scored run: all cases right')
