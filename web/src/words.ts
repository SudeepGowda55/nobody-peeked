// The plain words for a stamp and for each Meko call. Used by the page builder and in the browser.
import type { Call, Certificate, Run, Stamp } from './types.ts'

export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export const time = (at: string) => new Date(at).toISOString().slice(11, 23)
export const percent = (r: number) => (r * 100).toFixed(1) + '%'
export const slug = (stamp: Stamp) => stamp.toLowerCase().replace(' ', '-')
export const link = (hash: string) => `/c/${hash.slice(0, 12)}`
export const name = (agent: string) => { const n = agent.replace(/-(main|[0-9a-f]{6})$/, ''); return n === 'meko_agent' ? 'No name' : n.split('-').map(w => w.length > 1 ? w[0].toUpperCase() + w.slice(1) : w.toUpperCase()).join(' ') }
const later = (a: string, b: string) => { const s = (Date.parse(b) - Date.parse(a)) / 1000; return s < 60 ? `${s.toFixed(1)} seconds` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` }

export const MEANS: Record<Stamp, { means: string; not: string }> = {
  CALLED: { means: "Nothing in Meko's record gave the result away.", not: 'It does not mean nobody told them. A chat in the corridor leaves no record.' },
  HINTED: { means: 'They were shown a tip, and the person who wrote it had already been shown the result.', not: 'It does not mean the tip was right, that it came from the result, or that anybody meant to cheat.' },
  SEEN: { means: 'The result itself had already been shown to them.', not: 'It does not mean they read it closely, or that they meant to cheat.' },
  'NOT COVERED': { means: 'The record has a gap, so we will not say.', not: 'It is not a pass and not an accusation.' },
}

export const OFF = 'Left off this page: a sensitive story.'
/** One moment in the story of a claim, with the Meko call behind it. */
export type Moment = { who: string; did: string; kind: 'result' | 'tip' | 'claim' | 'house' | 'none'; words?: string; at?: string; call?: number; note?: string }

export function tipOf(c: Certificate) { return c.shown.find(n => n.kind === 'tip' && n.test === c.test) }

export function sentence(c: Certificate): string {
  const me = name(c.claim.agent), tip = tipOf(c)
  if (c.stamp === 'HINTED') return `${me} was shown a tip from ${name(c.because[1].who)}. ${name(c.because[1].who)} had already been shown the result.`
  if (c.stamp === 'SEEN') return `${me} had already been shown the result before saving this prediction.`
  if (c.stamp === 'NOT COVERED') return 'This prediction was saved without a name. Nobody can say what its author had been shown, so we don’t.'
  return tip ? `${me} was shown a tip from ${name(tip.by)}. Meko’s record shows no result on this test reaching ${name(tip.by)} first.` : `${me} was shown nothing about this test before saving this prediction.`
}

/** The moments that decide a stamp, oldest first. The calls are only there for the recorded runs. */
export function moments(c: Certificate, calls: Call[] = []): Moment[] {
  const me = name(c.claim.agent), tip = tipOf(c), out: Moment[] = []
  const save = (id: string) => calls.find(x => x.saved?.note === id)
  if (c.stamp === 'HINTED') { const b = c.because[1]; out.push({ who: name(b.who), did: b.how === 'saved it' ? 'had saved the result' : 'had already been shown the result', kind: 'result', words: b.words, at: b.at, call: b.call, note: b.note }) }
  if (c.stamp === 'SEEN') { const b = c.because[0]; out.push({ who: me, did: 'had already been shown the result', kind: 'result', words: b.words, at: b.at, call: b.call, note: b.note }) }
  if (tip && (c.stamp === 'HINTED' || c.stamp === 'CALLED')) {
    const by = name(tip.by), saved = save(tip.note)
    if (c.stamp === 'CALLED') out.push({ who: by, did: 'had been shown no result on this test', kind: 'none', words: calls.length && !calls.some(x => x.agent === tip.by && x.tool.endsWith('search')) ? `Meko’s record holds no search by ${by} before the tip.` : `Meko’s record shows no result on this test reaching ${by} before the tip.` })
    if (saved) out.push({ who: by, did: 'saved this tip', kind: 'tip', words: tip.text, at: saved.at, call: saved.call, note: tip.note })
    out.push({ who: me, did: `was shown ${by}’s tip`, kind: 'tip', words: tip.text, at: tip.at, call: tip.call, note: tip.note })
  }
  if (!tip && c.stamp === 'CALLED') { const asked = calls.findLast(x => x.agent === c.claim.agent && x.shown); out.push({ who: me, did: `was shown ${new Set(c.shown.map(n => n.note)).size} notes`, kind: 'none', words: 'None of them was about this test.', at: asked?.at, call: asked?.call }) }
  if (c.stamp === 'NOT COVERED') out.push({ who: 'Somebody', did: 'worked under the name “meko_agent”', kind: 'none', words: 'That is the name Meko writes down when an assistant sends none, so many people could share it.' })
  const saved = save(c.claim.note)
  out.push({ who: c.stamp === 'NOT COVERED' ? 'Somebody' : me, did: 'saved this prediction', kind: 'claim', words: c.claim.text, at: saved?.at ?? c.claim.savedAt, call: saved?.call, note: c.claim.note })
  return out
}

export const evidence = (m: Moment) => m.call || m.note ? `<p class="evidence">${m.call ? `<span>Meko call <b>${m.call}</b></span>` : ''}${m.at ? `<span><time datetime="${m.at}">${time(m.at)}</time> UTC</span>` : ''}${m.note ? `<span class="id">note ${m.note}</span>` : ''}</p>` : ''
export const momentHtml = (m: Moment, before?: Moment) => `<li class="moment ${m.kind}">${before?.at && m.at ? `<p class="gap-time">${later(before.at, m.at)} later</p>` : ''}<h3>${esc(m.who)} ${esc(m.did)}</h3>${m.words ? `<p class="words">${m.note && m.words !== OFF ? `“${esc(m.words)}”` : esc(m.words)}</p>` : ''}${evidence(m)}</li>`
export const chain = (ms: Moment[]) => `<ol class="chain">${ms.map((m, i) => momentHtml(m, ms[i - 1])).join('')}</ol>`

const WHERE: Record<string, string> = { results: 'the results', room: 'the lab’s notes', registry: 'the registry' }
/** What one logged call did, in plain words. */
export function plain(c: Call): string {
  const n = c.shown?.length ?? 0, kinds = new Set(c.shown?.map(s => s.kind))
  if (c.tool === 'conversation_create') return 'opened a conversation'
  if (c.tool === 'conversation_add_message') return 'saved the conversation, with its plan and reasoning'
  if (c.tool === 'memory_add') return c.saved?.kind === 'tip' ? 'saved a tip' : 'saved the prediction'
  if (c.tool === 'artifact_put') return 'stored the finished certificate in Meko'
  if (c.tool === 'memory_get_by_id') return `opened the ${c.shown?.[0]?.kind === 'tip' ? 'tip' : 'prediction'} to read its tag`
  if (c.tool === 'knowledgebase_search') return 'looked up the rule for this stamp in Meko’s knowledge base'
  const what = kinds.has('result') ? 'the result' : kinds.has('tip') ? (n > 1 ? `a tip and ${n - 1} house ${n > 2 ? 'notes' : 'note'}` : 'a tip') : `${n} house note${n === 1 ? '' : 's'}`
  return `searched ${WHERE[c.space] ?? 'Meko'} and was shown ${n ? what : 'nothing'}`
}
/** The calls of a run as a strip of cards, with the ones that decide the stamp marked. */
export function cards(run: Run) {
  const deciding = new Set(moments(run.certificate, run.timeline).flatMap(m => m.call ?? []))
  return run.timeline.map((c, i) => `<li class="${rowKind(c)}${deciding.has(c.call) ? ' decides' : ''}" style="--i:${i}"><b>${c.call}</b> <span>${c.person === 'No name' ? 'No name' : esc(c.person)}: ${plain(c)}</span>${deciding.has(c.call) ? '<em>Behind the stamp</em>' : ''}</li>`).join('')
}
export const rowKind = (c: Call) => c.saved?.kind ?? (c.shown?.some(s => s.kind === 'result') ? 'result' : c.shown?.some(s => s.kind === 'tip') ? 'tip' : 'plain')
export function record(calls: Call[], deciding: Set<number>): string {
  return `<ol class="record">${calls.map(c => `<li class="${rowKind(c)}${deciding.has(c.call) ? ' decides' : ''}"><p class="call"><b>${c.call}</b><time datetime="${c.at}">${time(c.at)}</time></p><div><p><b>${c.person === 'No name' ? 'An assistant with no name' : c.person === 'Registrar' ? 'The Registrar' : c.person + '’s assistant'}</b> ${plain(c)} <code>${c.tool}</code></p>${c.asked ? `<p class="asked">Searched for: ${esc(c.asked)}</p>` : ''}${[...(c.shown ?? []), ...(c.saved ? [c.saved] : [])].map(n => `<p class="kept">“${esc(n.text)}” <span class="id">note ${n.note}</span></p>`).join('')}</div></li>`).join('')}</ol>`
}
export const outcome = (r: Pick<Run, 'pick' | 'winner' | 'rates'>) => `Headline ${r.pick ? 'two' : 'one'} was called. ${r.pick === r.winner ? 'It won' : 'It lost'}, ${percent(r.rates[r.pick])} of readers clicking against ${percent(r.rates[1 - r.pick])}.`
