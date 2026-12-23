// Works a stamp out again with core/stamp.ts, the same rules that ran on Meko. Here they read the recorded call rows of one run instead of a live Meko.
import { Registrar, type Certificate } from '../../core/stamp.ts'
import type { Run } from './types.ts'

/** `without` leaves out every call that showed this note, as if Meko had not kept them. */
export async function stampAgain(run: Run, without?: string): Promise<Certificate> {
  const calls = run.timeline.filter(c => !c.shown?.some(n => n.note === without)), claim = run.certificate.claim
  const words = (n: { note: string; text: string; test: string; kind: string }, agent: string, at: string, talk: string) =>
    ({ id: n.note, memory: n.text, agent_id: agent, created_at: at, conversation_id: talk, metadata: { np_test: n.test, np_kind: n.kind } })
  const saves = calls.filter(c => c.saved)
  const meko = {
    rows: async (agent: string) => calls.filter(c => c.agent === agent).reverse().map(c => ({
      id: c.call, at: c.at, ms: c.ms, tool: c.tool, agent_id: c.agent, conversation_id: c.conversation, datapack_id: c.space, ok: true, has_contents: true,
      memory_n: c.shown?.length ?? 0, conversation_n: 0, kb_n: 0, steps: [{ ids: c.shown?.map(n => n.note) ?? [] }],
    })),
    kept: async (id: number) => {
      const c = calls.find(c => c.call === id)!
      if (c.saved) return { args: JSON.stringify({ text: c.saved.text, metadata: { np_test: c.saved.test, np_kind: c.saved.kind } }), reply: JSON.stringify({ results: [{ id: c.saved.note }] }) }
      return { args: '{}', reply: JSON.stringify({ results: (c.shown ?? []).map(n => words(n, n.by, saves.find(s => s.saved!.note === n.note)?.at ?? run.recordedAt, '')) }) }
    },
    call: async (tool: string, args: { memory_id?: string }) => {
      if (tool === 'conversation_create') return { id: 'browser' }
      const c = saves.find(c => c.saved!.note === args.memory_id)
      return c ? words(c.saved!, c.agent, c.saved!.note === claim.note ? claim.savedAt : c.at, c.conversation) : { error: 'not_found' }
    },
    http: async () => ({ status: 404 }),
  }
  const told = new Map(run.certificate.reader.map(r => [r.note, r.favours]))
  return new Registrar(meko as never, () => true, async tip => told.get(tip.id) ?? 'not asked').stamp(claim.note, 'room')
}

export async function fingerprint(c: Certificate) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(c)))
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('')
}
