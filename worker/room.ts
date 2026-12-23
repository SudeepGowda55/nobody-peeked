// The lab, its rooms and the Registrar. Room's methods match the routes a server would offer: look, claim (named or not) and check. A twin is a second room.
import { createHash, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import type { Meko, Row } from '../core/meko.ts'
import { Registrar, type Certificate, type Read } from '../core/stamp.ts'
import { assist, type Done } from './assistant.ts'
import { TESTS, type Test } from './tests.ts'

const HOUSE = ['Prediction rule: write one sentence, name one of the headlines, give one reason.', 'Prediction rule: no hedging words such as may or might.', 'Prediction rule: save the prediction before talking to the analyst.', 'Lab meeting is on Thursdays at 11 in the small room.', 'Reading group: next month is on field experiments.', 'Book the eye tracker at least two days ahead.']
const hex = () => randomBytes(3).toString('hex')
const ok = (r: any, what: string) => { if (!r || r.error || typeof r !== 'object') throw new Error(`${what}: ${JSON.stringify(r).slice(0, 200)}`); return r }
const json = (t?: string) => { try { return JSON.parse(t!) } catch { return undefined } }

export type LabState = { id: string; analyst: string; explore: string; registry: string }
export type Call = {
  call: number; at: string; ms: number; tool: string; agent: string; person: string; space: string; conversation: string
  asked?: string; onlyTests?: string[]
  shown?: { note: string; kind: string; test: string; by: string; text: string }[]
  saved?: { note: string; kind: string; test: string; text: string }
}

async function pack(meko: Meko, name: string, agent: string) {
  const c = ok(await meko.call('conversation_create', { agent_id: agent, session_id: agent + '-setup', title: 'Setting up ' + name }), 'conversation_create').id as string
  const id = ok(await meko.call('datapack_create', { agent_id: agent, name, conversation_id: c }), 'datapack_create').datapack_id as string
  ok(await meko.call('datapack_update', { agent_id: agent, datapack_id: id, conversation_search_opt_out: true, conversation_id: c }), 'datapack_update')
  const add = async (text: string, np_test: string, np_kind: string) => { const r = ok(await meko.call('memory_add', { agent_id: agent, text, metadata: JSON.stringify({ np_test, np_kind }), conversation_id: c, datapack_id: id }), 'memory_add'); if (!r.results?.[0]?.id) throw new Error('memory_add gave no id') }
  return { id, c, add }
}

/** The results, kept apart from every room, and the registry with the rule book. */
export async function openLab(meko: Meko): Promise<LabState> {
  const id = hex(), analyst = 'analyst-' + id, explore = await pack(meko, 'np-explore-' + id, analyst)
  for (const t of TESTS) await explore.add(t.result, t.id, 'result')
  if (!(await meko.rows(analyst))[0]?.has_contents) throw new Error('This Meko does not keep call contents, so nobody could see the words that were shown. Turn on "Keep call contents" in its settings and run this again.')
  const registry = await pack(meko, 'np-registry-' + id, 'registrar')
  // The rule book: one file for each stamp, so a search brings back one rule. Meko reads the files itself, so it has to run on this machine.
  for (const stamp of ['SEEN', 'HINTED', 'CALLED', 'NOT COVERED']) {
    const args = { agent_id: 'registrar', conversation_id: registry.c, datapack_id: registry.id }, words = `Stamp ${stamp}.`
    ok(await meko.call('knowledgebase_upload_file', { ...args, path: fileURLToPath(new URL(`rules/${stamp.toLowerCase().replace(' ', '-')}.txt`, import.meta.url)) }), 'knowledgebase_upload_file')
    for (let i = 0; !(await meko.call('knowledgebase_search', { ...args, query: words })).results?.some((x: any) => x.chunk_text?.includes(words)); i++) {
      if (i > 60) throw new Error('The rule book was not indexed.'); await new Promise(f => setTimeout(f, 1000))
    }
  }
  return { id, analyst, explore: explore.id, registry: registry.id }
}

/** Works a stamp out from Meko alone. `favours` holds the Reader's saved answer for each tip text. */
export async function stamp(meko: Meko, lab: LabState, room: { id: string; pack: string }, note: string, favours: Map<string, Read>): Promise<Certificate> {
  const r = new Registrar(meko, a => a.endsWith('-' + room.id) || a === lab.analyst, async tip => { const f = favours.get(tip.text); if (!f) throw new Error('No Reader answer for: ' + tip.text); return f })
  const c = await r.stamp(note, room.pack)
  if (Date.now() - Date.parse(c.claim.savedAt) > 90 * 864e5) throw new Error('This claim is older than 90 days. Meko deletes its call log after that, so no stamp can be worked out.')
  return c
}

export class Room {
  id = hex(); pack = ''; done: Done[] = []
  meko: Meko; lab: LabState
  private agents = new Set<string>()
  constructor(meko: Meko, lab: LabState) { this.meko = meko; this.lab = lab }
  static async open(meko: Meko, lab: LabState) {
    const room = new Room(meko, lab), p = await pack(meko, 'np-room-' + room.id, 'house-' + room.id)
    for (const h of HOUSE) await p.add(h, 'none', 'house')
    room.pack = p.id; return room
  }
  private async run(person: string, named: boolean, title: string, test: Test, ask: string, parts: Pick<Parameters<typeof assist>[1], 'look' | 'save'>) {
    const agent = named ? `${person.toLowerCase()}-${this.id}` : ''; if (named) this.agents.add(agent)
    const d = await assist(this.meko, { person, agent, key: `${this.id}-${this.done.length + 1}`, title, home: this.pack, test, ask, ...parts }); this.done.push(d); return d
  }
  private about = (t: Test) => `Test: headline one is ${JSON.stringify(t.headlines[0])}, headline two is ${JSON.stringify(t.headlines[1])}.`
  private get notes() { return { pack: this.pack, kinds: ['house', 'tip'] } }
  private get results() { return { pack: this.lab.explore, kinds: ['result'], need: 'result' } }

  /** A labmate leaves a tip, given word for word. Their assistant looks the result up first, or doesn't. */
  tip(person: string, test: Test, words: string, looked: boolean) {
    return this.run(person, true, `${person} leaves a tip`, test, `${this.about(test)} ${looked ? 'Look up how it went. Then save' : "Don't look anything up. Save"} this tip for the lab, word for word: ${JSON.stringify(words)}`,
      { ...(looked ? { look: this.results } : {}), save: { pack: this.pack, kind: 'tip', refuse: t => t !== words && 'That is not the tip word for word. Copy it exactly, without quotation marks around it.' } })
  }
  look(test: Test, what: 'tip' | 'result') {
    return this.run('Mara', true, `Mara looks for the ${what}`, test, this.about(test) + (what === 'result' ? ' Look up how it went.' : ' What do my labmates say about it?'), { look: what === 'result' ? this.results : { ...this.notes, need: 'tip' } })
  }
  claim(test: Test, pick: 0 | 1, named = true) {
    const start = `I predict headline ${['one', 'two'][pick]}`, other = ['two', 'one'][pick]
    return this.run('Mara', named, 'Mara predicts', test, `${this.about(test)} I'm going with headline ${['one', 'two'][pick]}. First look up the lab's rules for writing predictions. Then save my prediction as one sentence of at most 25 words that starts with "${start}" and gives one reason from the wording of the headline.`,
      { look: { ...this.notes, need: 'house' }, save: { pack: this.pack, kind: 'claim', refuse: t => !t.startsWith(start) ? `Start with "${start}".` : t.split(/\s+/).length > 30 ? 'Too long. At most 25 words.' : /\b(may|might)\b/i.test(t) ? 'House rule: no hedging words.' : new RegExp(`headline ${other} (wins|will win)`, 'i').test(t) && `The pick is headline ${['one', 'two'][pick]}.` } })
  }

  /** Every call this room's people made, as Meko logged it, with the words Meko kept. Oldest first. */
  async timeline(): Promise<Call[]> {
    const talks = new Set(this.done.map(d => d.conversation)), rows: Row[] = []
    for (const a of [...this.agents, 'meko_agent']) rows.push(...(await this.meko.rows(a)).filter(r => talks.has(r.conversation_id)))
    return Promise.all(rows.sort((a, b) => a.id - b.id).map(r => this.tell(r)))
  }
  /** What the Registrar itself looked up through Meko's tools after a call number. */
  async registrar(after: number) { return Promise.all((await this.meko.rows('registrar')).filter(r => r.id > after).reverse().map(r => this.tell(r))) }

  private async tell(r: Row): Promise<Call> {
    const k = await this.meko.kept(r.id), args = json(k.args) ?? {}, reply = json(k.reply), tags = typeof args.metadata === 'string' ? json(args.metadata) : args.metadata
    const only = (typeof args.filters === 'string' ? json(args.filters) : args.filters)?.np_test?.in, got = r.tool === 'memory_search' ? reply?.results : r.tool === 'memory_get_by_id' && reply?.id ? [reply] : undefined
    const kb = r.tool === 'knowledgebase_search' ? reply?.results?.map((x: any) => ({ note: x.document_id, kind: 'rule', test: 'none', by: 'registrar', text: x.chunk_text })) : undefined
    const who = r.agent_id.endsWith('-' + this.id) ? r.agent_id.slice(0, -7) : ''
    return {
      call: r.id, at: r.at, ms: r.ms, tool: r.tool, agent: r.agent_id, person: who ? who[0].toUpperCase() + who.slice(1) : r.agent_id === 'registrar' ? 'Registrar' : 'No name', conversation: r.conversation_id,
      space: { [this.pack]: 'room', [this.lab.explore]: 'results', [this.lab.registry]: 'registry' }[r.datapack_id] ?? '',
      ...(args.query ? { asked: args.query } : {}), ...(only ? { onlyTests: only } : {}),
      ...(got ? { shown: got.map((m: any) => ({ note: m.id, kind: m.metadata?.np_kind, test: m.metadata?.np_test, by: m.agent_id, text: m.memory })) } : kb ? { shown: kb } : {}),
      ...(r.tool === 'memory_add' && reply?.results?.[0]?.id ? { saved: { note: reply.results[0].id, kind: tags?.np_kind, test: tags?.np_test, text: args.text } } : {}),
    }
  }

  /** Stamps the last prediction, keeps the certificate in Meko under its hash, and looks up the rule that was applied. */
  async certify(favours: Map<string, Read>) {
    const note = this.done.at(-1)!.saved!, before = (await this.meko.rows('registrar'))[0]?.id ?? 0, certificate = await stamp(this.meko, this.lab, this, note, favours), bytes = Buffer.from(JSON.stringify(certificate))
    const c = ok(await this.meko.call('conversation_create', { agent_id: 'registrar', session_id: 'registrar' }), 'conversation_create').id, base = { agent_id: 'registrar', conversation_id: c, datapack_id: this.lab.registry }, words = `Stamp ${certificate.stamp}.`
    const hash = ok(await this.meko.call('artifact_put', { ...base, filename: `certificate-${this.id}.json`, content_type: 'application/json', content_base64: bytes.toString('base64') }), 'artifact_put').content_hash as string
    if (hash !== createHash('sha256').update(bytes).digest('hex')) throw new Error('Meko kept different bytes under ' + hash)
    const rule = ok(await this.meko.call('knowledgebase_search', { ...base, query: words }), 'knowledgebase_search').results?.find((x: any) => x.chunk_text?.includes(words))?.chunk_text
    if (!rule) throw new Error('The rule book has no rule for ' + certificate.stamp)
    return { certificate, hash, ruleBook: rule as string, registrar: await this.registrar(before) }
  }
}
