// The stamp rules. Everything here is read from Meko: its call log, the kept words of each call, and the notes' tags.
import type { Meko, Row } from './meko.ts'

export type Stamp = 'CALLED' | 'HINTED' | 'SEEN' | 'NOT COVERED'
export type Favours = 'one' | 'two' | 'neither'
export type Read = Favours | 'not asked'   // with no model to ask, every tagged tip counts
export type Note = { id: string; agent: string; test: string; kind: string; text: string; createdAt: string; updatedAt: string; talk: string }   // talk: the conversation it was saved in
export type Shown = Note & { at: string; call: number; tool: string; saved?: true }
export type Gap = { who: string; why: string; call?: number }
export type Certificate = {
  version: 1; stamp: Stamp; test: string
  claim: { note: string; agent: string; savedAt: string; text: string }
  // text and words are '' when the note was changed later and its original words are gone; gaps says so
  shown: { note: string; kind: string; test: string; by: string; at: string; call: number; tool: string; text: string }[]
  because: { who: string; note: string; words: string; at: string; call: number; how: 'was shown' | 'saved it' }[]
  gaps: Gap[]; reader: { note: string; favours: Read }[]; rule: string; limits: string
}

const KINDS = new Set(['result', 'tip', 'claim', 'house'])
// These tools change things or list names. Their replies hold no note the caller did not write.
const SHOWS_NOTHING = new Set(['memory_update', 'memory_delete_by_id', 'memory_delete_all', 'memory_promote', 'conversation_create', 'conversation_add_message',
  'conversation_update', 'conversation_delete', 'datapack_list', 'datapack_search', 'datapack_create', 'datapack_update', 'datapack_delete', 'datapack_describe', 'datapack_metrics', 'artifact_put'])
const READS = new Set(['memory_search', 'context_search', 'memory_get_by_id', 'memory_get_all', 'knowledgebase_search'])
// Meko logs a reading call sent with no name, or a blank one, under this name.
const UNNAMED = 'meko_agent'
// Names several people's assistants send: Meko's default, <client>:<project>, client names with or without a project, and stock words. A list can't be complete, so each person needs a name of their own.
const SHARED = /^$|:|^(meko_(agent|cli|web_ui)|claude|claude_(desktop|ai)|chatgpt|assistant|agent|default|user)$|^(claude_?code|codex|cursor|kiro|opencode|gemini|(github_)?copilot|vs_?code|windsurf|cline)(_|$)/
const shared = (name: string) => SHARED.test(name.trim().toLowerCase().replace(/[-_/\s]+/g, '_'))
const RULES: Record<Stamp, string> = {
  SEEN: 'The result itself was shown to them before they saved the prediction.',
  HINTED: 'They were shown a tip, and the person who wrote it had already been shown the result.',
  'NOT COVERED': 'The record has a gap, so we will not say.',
  CALLED: "Nothing in Meko's record gave it away.",
}
const LIMITS = "Covers what assistants read through Meko's tools, under the names they declared. Not covered: Meko's web pages, listing notes over its REST API, a second name for the same person, somebody else using their name, a search sent without a name in a conversation where they never used theirs, a wrong tag, calls older than 90 days (Meko deletes them), or anything said aloud."

const ms = (t: string) => Date.parse(t)
const parse = (t?: string) => { try { return t ? JSON.parse(t) : undefined } catch { return undefined } }
const note = (m: any): Note => ({
  id: m.id, agent: m.agent_id ?? m.metadata?.meko_agent_id ?? '', test: String(m.metadata?.np_test ?? ''), kind: String(m.metadata?.np_kind ?? ''),
  text: m.memory ?? '', createdAt: m.created_at, updatedAt: m.updated_at ?? m.created_at,
  talk: m.run_id ?? m.metadata?.meko_conversation_id ?? m.conversation_id ?? '',
})
const tagged = (n: Note) => n.test !== '' && KINDS.has(n.kind)

export class Registrar {
  meko: Meko
  people: (agent: string) => boolean
  read: (tip: Note) => Promise<Read>
  private conv?: string
  private cache = new Map<string, Note | null>()
  private lists = new Map<string, any[]>()
  constructor(meko: Meko, people: (agent: string) => boolean, read: (tip: Note) => Promise<Read>) {
    this.meko = meko; this.people = people; this.read = read
  }

  /** A note as Meko holds it now, or null when it is gone. */
  async lookup(id: string, datapack: string): Promise<Note | null> {
    if (!this.cache.has(id)) {
      this.conv ??= (await this.meko.call('conversation_create', { agent_id: 'registrar', session_id: 'registrar' })).id
      const m = await this.meko.call('memory_get_by_id', { memory_id: id, datapack_id: datapack, conversation_id: this.conv, agent_id: 'registrar' })
      if (!m?.id && m?.error !== 'not_found') throw new Error(`lookup ${id}: ${JSON.stringify(m).slice(0, 200)}`)
      this.cache.set(id, m.id ? note(m) : null)
    }
    return this.cache.get(id)!
  }

  /** Every note in a datapack. Meko's list leaves out the tags. */
  private async list(datapack: string): Promise<any[]> {
    if (!this.lists.has(datapack)) {
      const all: any[] = []
      for (let page = 1, pages = 1; page <= pages; page++) {
        const r = await this.meko.http('GET', `/api/v1/memories?datapack_id=${datapack}&page=${page}`)
        if (r.status === 404) break   // the datapack is gone, and its notes with it
        if (r.status !== 200) throw new Error(`memories: ${r.status}`)
        all.push(...r.body.data.memories); pages = r.body.data.total_pages
      }
      this.lists.set(datapack, all)
    }
    return this.lists.get(datapack)!
  }

  /** The note a memory_add call saved, or undefined when Meko can't say. The call's words expire after 7 days; the note itself stays, and is found by who, where and when. */
  private async savedBy(r: Row, rows: Row[]): Promise<Note | undefined> {
    const kept = r.has_contents ? await this.meko.kept(r.id) : undefined, args = parse(kept?.args), id = parse(kept?.reply)?.results?.[0]?.id
    if (args && id) return note({ id, agent_id: r.agent_id, memory: args.text, created_at: r.at, conversation_id: r.conversation_id, metadata: typeof args.metadata === 'string' ? parse(args.metadata) : args.metadata })
    const during = (at: string, took = 0) => ms(at) <= ms(r.at) + r.ms + 1 && ms(at) + took + 1 >= ms(r.at)   // Meko cuts times to whole milliseconds
    // Two saves at once, one of them deleted since, would hand this call the other one's note.
    if (rows.some(x => x !== r && x.tool === 'memory_add' && x.conversation_id === r.conversation_id && during(x.at, x.ms))) return
    const found = (await this.list(r.datapack_id)).filter(m => m.agent_id === r.agent_id && m.conversation_id === r.conversation_id && during(m.created_at))
    if (found.length === 1) return await this.lookup(found[0].id, r.datapack_id) ?? undefined
  }

  /** Every note an agent had been shown, or had saved as a result, before a moment, in any conversation or datapack, oldest first. `own` is the note they saved at that moment. */
  async shownBefore(agent: string, until: number, own?: Note): Promise<{ notes: Shown[]; gaps: Gap[] }> {
    const notes: Shown[] = [], gaps: Gap[] = []
    if (shared(agent)) return { notes, gaps: [{ who: agent || 'no name', why: `No agent name of their own${agent && `: "${agent}" is a name many assistants share`}, so this can't be tied to one person.` }] }
    if (!this.people(agent)) return { notes, gaps: [{ who: agent, why: "No agent name on the lab's list, so this can't be tied to a person." }] }
    const rows = (await this.meko.rows(agent)).reverse()
    const talks = new Set([own?.talk, ...rows.map(r => r.conversation_id)].filter(Boolean))
    const unnamed = (await this.meko.rows(UNNAMED)).filter(r => talks.has(r.conversation_id))
    for (const r of [...rows, ...unnamed]) {
      const end = ms(r.at) + r.ms   // Meko logs when a call began and how long it took
      if (ms(r.at) >= until || SHOWS_NOTHING.has(r.tool)) continue
      const gap = (why: string) => { gaps.push({ who: agent, why, call: r.id }) }
      if (!r.ok) { if (!r.error_code) gap(`A failed ${r.tool} call that we can't read.`); continue }
      if (r.agent_id === UNNAMED) { gap(`A ${r.tool} call without a name, in a conversation they used. It may have been theirs.`); continue }
      if (r.tool === 'memory_add') {
        const saved = await this.savedBy(r, rows)
        if (saved && saved.id === own?.id) continue   // the call that saved the claim or tip itself
        if (end > until) gap(`A memory_add call was still running when the note was saved, and ${saved ? 'it saved another note' : "we can't tell what it saved"}.`)
        else if (!saved) gap('They saved a note, and what it said is no longer kept.')
        else if (saved.kind === 'result') {
          const changed = ms(saved.updatedAt) > end + 1
          if (changed) gap(`Note ${saved.id} was changed after they saved it, and its original words are gone from it.`)
          notes.push({ ...saved, text: changed ? '' : saved.text, at: r.at, call: r.id, tool: r.tool, saved: true })
        }
        continue
      }
      if (!READS.has(r.tool)) { gap(`A ${r.tool} call. We can't tell what it showed.`); continue }
      if (end > until) { gap(`A ${r.tool} call was still running when the note was saved.`); continue }
      await this.readRow(r, agent, end, notes, gap)
    }
    return { notes, gaps }
  }

  private async readRow(r: Row, agent: string, end: number, notes: Shown[], gap: (why: string) => void) {
    const kept = r.has_contents ? await this.meko.kept(r.id) : undefined
    const reply = kept?.cut ? undefined : parse(kept?.reply)
    if (r.conversation_n) gap('Past conversations were shown, and the log does not say which.')
    const full = new Map<string, any>(), ids = new Set<string>()
    const take = (m: any) => { if (m?.id) { full.set(m.id, m); ids.add(m.id) } }
    for (const id of (r.steps ?? []).flatMap(s => s.ids ?? [])) ids.add(id)
    if (ids.size !== r.memory_n) gap(`The log counts ${r.memory_n} notes shown but names ${ids.size}.`)
    if (r.tool === 'memory_search') reply?.results?.forEach(take)
    if (r.tool === 'context_search') reply?.results?.memory?.forEach(take)
    if (r.tool === 'memory_get_by_id') reply ? take(reply) : gap('One note was opened, and what was shown is no longer kept.')
    if (r.tool === 'memory_get_all') reply ? (reply.memories ?? reply.promoted_memories ?? []).forEach((m: any) => ids.add(m.id)) : gap('Notes were listed, and what was shown is no longer kept.')
    if (r.kb_n) {   // a promoted note names the note it came from; a file's text has no tag
      const kb = r.tool === 'context_search' ? reply?.results?.knowledge_base : reply?.results
      if (!kb) gap('Knowledge-base text was shown, and what it said is no longer kept.')
      else for (const k of kb) k.metadata_filters?.memory_id ? ids.add(k.metadata_filters.memory_id) : gap('Knowledge-base text without our tag was shown.')
    }
    for (const id of ids) {
      const asShown = full.has(id) ? note(full.get(id)) : undefined, n = asShown ?? await this.lookup(id, r.datapack_id)
      if (!n) gap(`Note ${id} was shown, and we can no longer read its tag.`)
      else if (!tagged(n)) gap(`Note ${id} was shown without our tag, so we can't say what it is about.`)
      else {
        const changed = !asShown && ms(n.updatedAt) >= ms(r.at)
        if (changed) gap(`Note ${id} was saved or changed after this call began, and its original words are gone from it.`)
        // Its tag can't change, so a result is still a result. Who knew what when a tip was written can't be worked out from the new words.
        if (!changed || n.kind === 'result' || n.kind === 'house') notes.push({ ...n, text: changed ? '' : n.text, at: r.at, call: r.id, tool: r.tool })
      }
    }
  }

  async stamp(claimId: string, datapack: string): Promise<Certificate> {
    const claim = await this.lookup(claimId, datapack)
    if (!claim) throw new Error(`No note ${claimId} in that datapack.`)
    const savedAt = claim.updatedAt   // an edited prediction dates from its last edit
    const mine = await this.shownBefore(claim.agent, ms(savedAt), claim), gaps = [...mine.gaps], reader: Certificate['reader'] = []
    const done = (stamp: Stamp, because: [string, Shown][]): Certificate => ({
      version: 1, stamp, test: claim.test, claim: { note: claim.id, agent: claim.agent, savedAt, text: claim.text },
      shown: mine.notes.filter(n => !n.saved).map(n => ({ note: n.id, kind: n.kind, test: n.test, by: n.agent, at: n.at, call: n.call, tool: n.tool, text: n.text })),
      because: because.map(([who, n]) => ({ who, note: n.id, words: n.text, at: n.at, call: n.call, how: n.saved ? 'saved it' : 'was shown' })),
      gaps, reader, rule: RULES[stamp], limits: LIMITS,
    })
    if (!tagged(claim)) gaps.push({ who: claim.agent, why: "The prediction has no test tag, so we can't say what it is about." })
    const about = (n: Shown) => tagged(claim) && n.test === claim.test
    const seen = mine.notes.find(n => about(n) && n.kind === 'result')
    if (seen) return done('SEEN', [[claim.agent, seen]])
    // Somebody else's saved prediction on the same test points at a headline just as a tip does.
    const tips = mine.notes.filter((n, i, a) => about(n) && n.kind !== 'house' && n.agent !== claim.agent && a.findIndex(x => x.id === n.id && x.updatedAt === n.updatedAt) === i)
    for (const tip of tips) {
      const favours = await this.read(tip); reader.push({ note: tip.id, favours })
      if (favours === 'neither') continue
      const theirs = await this.shownBefore(tip.agent, ms(tip.updatedAt), tip), told = theirs.notes.find(n => about(n) && n.kind === 'result')
      gaps.push(...theirs.gaps)
      if (told) return done('HINTED', [[claim.agent, tip], [tip.agent, told]])
      // shortcut: one step back only, follow the whole chain if labs turn out to pass tips on
      if (theirs.notes.some(n => about(n) && n.kind !== 'house' && n.agent !== tip.agent && n.agent !== claim.agent)) gaps.push({ who: tip.agent, why: 'This tip was passed on from somebody else, and we follow one step.' })
    }
    return done(gaps.length ? 'NOT COVERED' : 'CALLED', [])
  }
}
