import { calm, crumbs, Foil } from './foil.ts'
import { goTo } from './scroll.ts'
import { cards, esc, evidence, link, moments, name, percent, sentence, slug, time, tipOf, type Moment } from './words.ts'
import type { Choice, Index, Result, Run, Stamp, Tip } from './types.ts'

const $ = <T extends HTMLElement = HTMLElement>(q: string, from: ParentNode = document) => from.querySelector<T>(q)!, $$ = <T extends HTMLElement = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)]
const get = async <T>(f: string): Promise<T> => { const r = await fetch('/runs/' + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json() }
const picks = $$<HTMLButtonElement>('.pick'), windows = $$('.window'), rates = $$('.rate'), looks = $$<HTMLButtonElement>('[data-look]'), choices = $('.choices'), told = $('.told'), strip = $('.strip ol'), verdict = $('.verdict'), pair = $('.pair')
const WAIT = strip.innerHTML
let index: Index, at = 0, path: Choice = 'cold', called = false, foils: Foil[] = [], pick: 0 | 1 = 0, done = new Set<Choice>()
const test = () => index.tests[at]
const load = (choice: Choice, p = pick) => get<Run>(`${test().id}/${choice}-${p}.json`)
const you = (s: string) => s.replace(/^Mara was/, 'You were').replace(/^Mara had/, 'You had').replace('Mara', 'you')
const oops = () => { told.hidden = false; told.innerHTML = '<p>That recording did not load. Check your connection and try again.</p>' }

function lay() {
  foils.forEach(f => f.destroy()); foils = windows.map(w => { w.classList.remove('open'); const f = new Foil(w, 26, 'SCRATCH'); f.scratch([f.w - 46, f.h - 9], [f.w - 8, f.h - 25], 13); f.scratch([f.w - 10, f.h - 14], [f.w - 34, f.h - 3], 11); return f })
  rates.forEach(r => { r.textContent = '' })
  test().headlines.forEach((h, i) => { $('.headline', picks[i]).textContent = h })
  picks.forEach(p => { p.disabled = false; p.classList.remove('yours') }); looks.forEach(b => { b.disabled = false }); $('[data-look="ask-jo"]').hidden = at === 0
  choices.hidden = false; told.hidden = true; strip.innerHTML = WAIT; verdict.hidden = pair.hidden = true; path = 'cold'; called = false; done = new Set()
}

function open(r: Pick<Result, 'rates'>) { rates.forEach((e, i) => { e.textContent = percent(r.rates[i]); windows[i].classList.add('open') }) }
function tell(who: string, words: string, note: string) {
  choices.hidden = true; told.hidden = false
  told.innerHTML = `<blockquote><p>“${esc(words)}”</p><footer>${who}</footer></blockquote><p>${note} <b>Now tap a headline to call it.</b></p>`
  strip.innerHTML = `<li class="${path === 'look' ? 'result' : 'tip'}"><b>Written down</b> Your assistant was shown ${path === 'look' ? 'the result' : 'this tip'}.</li>`
}
async function look(choice: Choice) {
  if (path !== 'cold' || called) return
  path = choice; looks.forEach(b => { b.disabled = true })
  try {
    if (choice === 'look') {
      const r = await get<Result>(test().result); open(r); foils.forEach(f => f.auto(650))
      tell('The lab’s result note', r.note, 'You peeked, and it’s on the record.')
    } else tell(choice === 'ask-ravi' ? 'Ravi’s tip' : 'Jo’s tip', (await get<Tip>(test().tip)).text, 'Sounds like a hunch.')
  } catch { path = 'cold'; looks.forEach(b => { b.disabled = false }); oops() }
}
looks.forEach(b => b.addEventListener('click', () => look(b.dataset.look as Choice)))

// Scratching by hand. A short drag is needed, so a tap or a scroll past the foil is not a peek.
windows.forEach((w, i) => {
  let last: [number, number] | null = null, gone = 0
  const spot = (e: PointerEvent): [number, number] => { const r = w.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  w.addEventListener('pointerdown', e => { last = spot(e); gone = 0; w.setPointerCapture(e.pointerId) })
  w.addEventListener('pointermove', e => {
    if (!last || foils[i].gone) return
    const now = spot(e); gone += Math.hypot(now[0] - last[0], now[1] - last[1])
    if (gone > 14) {
      if (called || (path !== 'cold' && path !== 'look')) { last = null; $('.hold')?.remove(); const p = document.createElement('p'); p.className = 'hold'; p.textContent = 'You already took a tip on this ticket. One look each: call it, and the foil comes off.'; told.append(p); return }
      if (path === 'cold') look('look')
      foils[i].scratch(last, now, 30); crumbs(e.clientX, e.clientY, 2)
    }
    last = now
  })
  for (const k of ['pointerup', 'pointercancel'] as const) w.addEventListener(k, () => { last = null })
})

const actions = (list: [string, string, boolean?][]) => `<div class="actions">${list.map(([d, t, big]) => d.startsWith('/') ? `<a class="btn plain" href="${d}">${t}</a>` : `<button class="btn${big ? ' big' : ''}" data-do="${d}">${t}</button>`).join('')}</div>`
function next(run: Run): [string, string, boolean?][] {
  const out: [string, string, boolean?][] = []
  if (run.choice === 'ask-ravi') out.push(['pair', 'Now hear the same words from Jo', true])
  else if (run.choice === 'ask-jo') out.push(['pair', 'Put it beside the same words from Ravi', true])
  else if (!done.has('ask-ravi')) out.push(['pair', 'Now see how a tip changes the stamp', true])
  if (run.choice !== 'no-name') out.push(['no-name', 'Save a prediction without a name'])
  out.push(['next', at + 1 < index.tests.length ? 'Take the next ticket' : 'Back to the first ticket'], [link(run.hash), 'Open the certificate'])
  return out
}
const quote = (m: Moment, lead = '') => `<article class="quote ${m.kind}"><h3>${lead}${esc(m.who === 'Mara' ? you(`Mara ${m.did}`) : `${m.who} ${m.did}`)}</h3><p class="words">${m.note ? `“${esc(m.words!)}”` : esc(m.words!)}</p>${evidence(m)}</article>`

async function reveal(section: HTMLElement, field: string) {
  section.hidden = false; section.className = section.classList[0] + ' ' + field
  const host = document.createElement('div'); host.className = 'cover'; section.append(host)
  const f = calm ? undefined : new Foil(host, Math.min(150, innerHeight * .2))
  await new Promise(r => setTimeout(r, 60))
  goTo(section)
  await f?.auto(1050, 620); host.remove(); section.focus({ preventScroll: true })
}
// Two questions, answered apart. The stamp answers only the first.
const FIRST: Record<Stamp, string> = { CALLED: 'Not in Meko’s record.', HINTED: 'Maybe, through a tip.', SEEN: 'Yes.', 'NOT COVERED': 'We can’t say.' }
function stamp(run: Run) {
  const c = run.certificate, ms = moments(c, run.timeline), claim = ms.at(-1)!, [first, second] = ms.filter(m => m.kind !== 'claim' && !m.did.startsWith('saved')).reverse()
  if (run.choice === 'cold') Object.assign(first, { who: 'Your assistant', did: 'looked in the lab’s notes first', words: `It was shown ${new Set(c.shown.map(n => n.note)).size}. None was about this test.` })
  verdict.innerHTML = `<h2 class="word">${c.stamp}</h2>
<div class="answers"><p><b>Had the result reached you first?</b> ${FIRST[c.stamp]} ${esc(run.choice === 'no-name' ? sentence(c) : you(sentence(c)))}</p><p><b>Were you right?</b> ${run.pick === run.winner ? 'Yes' : 'No'}. Headline ${run.pick ? 'two' : 'one'} got ${percent(run.rates[run.pick])} of readers clicking, against ${percent(run.rates[1 - run.pick])}. <i>The stamp is the same whether you win or lose.</i></p></div>
<div class="quotes">${quote(first)}${second ? quote(second, first.at && second.at ? `${((Date.parse(first.at) - Date.parse(second.at)) / 1000).toFixed(1)} seconds earlier, ` : '') : ''}</div>
<div class="strip"><h3>Meko’s record of this run</h3><ol>${cards(run)}</ol></div>
<div class="call"><p>${run.choice === 'no-name' ? 'An assistant that sent no name saved' : 'Your assistant saved'}: “${esc(c.claim.text)}” <span class="nowrap">Meko call <b>${claim.call}</b></span></p><p class="small">Recorded, not live: a real run on local open-source Meko, 23 December 2026, ${time(run.recordedAt).slice(0, 8)} UTC.</p></div>${actions(next(run))}`
}
async function play(choice: Choice) {
  const run = await load(choice); done.add(choice); strip.innerHTML = cards(run); stamp(run); pair.hidden = true
  open(run); foils.forEach(f => f.auto(700, 1500))
  await reveal(verdict, slug(run.certificate.stamp))
}
picks.forEach((b, i) => b.addEventListener('click', async () => {
  if (called) return
  called = true; pick = i as 0 | 1; picks.forEach((p, j) => { p.disabled = true; p.classList.toggle('yours', j === i) }); looks.forEach(l => { l.disabled = true }); choices.hidden = true; $('.told > p')?.remove()
  try { await play(path) } catch { called = false; picks.forEach(p => { p.disabled = false; p.classList.remove('yours') }); if (path === 'cold') { choices.hidden = false; looks.forEach(l => { l.disabled = false }) } oops() }
}))

async function both() {
  const [r, j] = await Promise.all([load('ask-ravi'), load('ask-jo')]); done.add('ask-ravi').add('ask-jo')
  const side = (run: Run) => { const c = run.certificate, tip = tipOf(c)!, who = name(tip.by), ms = moments(c, run.timeline); return `<article class="half ${slug(c.stamp)}"><p class="word">${c.stamp}</p><div class="plate"><h3>Before ${who} wrote it</h3>${ms[0].note ? `<p class="words">“${esc(ms[0].words!)}”</p><p>${who} had already been shown the result.</p>` : `<p class="words">Nothing.</p><p>${esc(ms[0].words!)}</p>`}${evidence(ms[0])}<p class="then">Then ${who} saved the tip, and Mara was shown it. Meko calls <b>${ms[1].call}</b> and <b>${ms[2].call}</b>.</p><a href="${link(run.hash)}">Open this certificate</a></div></article>` }
  pair.innerHTML = `<h2>Same words, two stamps</h2><blockquote><p>“${esc(tipOf(r.certificate)!.text)}”</p><footer>Ravi and Jo each saved this exact sentence, in separate rooms. Reading it can’t tell you which is which. <b>Meko’s record can.</b></footer></blockquote><div class="halves">${side(r)}${side(j)}</div><p class="small">Recorded, not live: two real runs on local open-source Meko, 23 December 2026.</p>${actions([...(done.has('no-name') ? [] : [['no-name', 'Save a prediction without a name', true] as [string, string, boolean]]), ['next', at + 1 < index.tests.length ? 'Take the next ticket' : 'Back to the first ticket'], ['/how', 'See how one step back works']])}`
  await reveal(pair, 'both')
}
document.addEventListener('click', async e => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-do]'); if (!b) return
  b.disabled = true
  try {
    if (b.dataset.do === 'pair') await both()
    if (b.dataset.do === 'no-name') await play('no-name')
    if (b.dataset.do === 'next') { at = (at + 1) % index.tests.length; lay(); goTo(0); picks[0].focus({ preventScroll: true }) }
  } catch { b.textContent = 'That recording did not load. Try again' }
  b.disabled = false
})

get<Index>('index.json').then(x => { index = x; document.fonts.ready.then(lay) }).catch(oops)
