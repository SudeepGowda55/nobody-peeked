import { chain, esc, link, MEANS, moments, name, outcome, percent, plain, record, sentence, slug, time, tipOf } from '../src/words.ts'
import type { Certificate, Choice, Stamp } from '../src/types.ts'
import { index, runs, scored, thoughts, type Scored } from './data.ts'

const REPO = 'https://github.com/SudeepGowda55/nobody-peeked', STAMPS: Stamp[] = ['HINTED', 'CALLED', 'SEEN', 'NOT COVERED']
const MEKO = 'Meko is the memory these AI assistants share. It writes down every search and every save made through its tools.'
const RECORDED = 'recorded from real runs on local open-source Meko on 23 December 2026'
type Env = { site: string; js: string; css: string }
type Page = { path: string; title: string; about: string; image: string; kind: string; body: string; field?: string }
const run = (test: string, choice: Choice, pick: 0 | 1) => runs.find(r => r.test.id === test && r.choice === choice && r.pick === pick)!
const ravi = run('294', 'ask-ravi', 1), jo = run('294', 'ask-jo', 1), look = run('294', 'look', 1), nobody = run('294', 'no-name', 1)
const call = (r: typeof ravi, person: string, what: string) => r.timeline.find(c => c.person === person && plain(c).includes(what))!
const mark = (s: Stamp) => `<b class="mark ${slug(s)}">${s}</b>`

const SHORT: Record<Stamp, string> = { HINTED: 'The tipster had already been shown the result.', SEEN: 'They had already been shown the result.', CALLED: 'Nothing in Meko’s record gave it away.', 'NOT COVERED': 'Saved without a name, so we won’t say.' }
const GITHUB = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>'
const NAV = [['/', 'Play'], ['/how', 'How it works'], ['/audit', 'Every certificate'], ['/results', 'Results']]

function shell(p: Page, e: Env) {
  const here = p.path.startsWith('/c/') ? '/audit' : p.path, url = e.site + p.path, image = `${e.site}/og/${p.image}.jpg`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.about)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Nobody Peeked"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.about)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="627"><meta property="og:image:alt" content="${esc(p.title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">
<meta name="theme-color" content="#c4ccd4"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/sgeo-400.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/bvp-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${e.css}">
<script>try{if(sessionStorage.np){document.documentElement.classList.add('covered');setTimeout(function(){document.documentElement.classList.remove('covered')},2500)}}catch(e){}</script>
<script type="module" src="${e.js}"></script>
</head>
<body class="${p.kind}"${p.field ? ` data-field="${p.field}"` : ''}>
<a class="skip" href="#main">Skip to the page</a>
<header><a class="brand" href="/"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#071a14"/><path d="M5 11l20-4M6 17l20-4M6 23l20-4M8 27l12-2" stroke="#00c98a" stroke-width="4.4" stroke-linecap="round"/></svg>Nobody Peeked</a>
<nav aria-label="Pages">${NAV.map(([h, t]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<a class="github" href="${REPO}" target="_blank" rel="noreferrer" aria-label="GitHub repository">${GITHUB}</a></header>
<main id="main">${p.body}</main>
<footer><p>Headlines, click rates and winners: Upworthy Research Archive, CC BY 4.0. Mara, Ravi, Jo, their lab and every tip are invented.</p><p>Everything here was ${RECORDED}. Nothing on this site is live. <a href="${REPO}">Code on GitHub</a>, MIT licence.</p></footer>
</body></html>`
}

const ticket = (): Page => ({
  path: '/', kind: 'ticket', image: 'home', title: 'Nobody Peeked: call it before you peek',
  about: 'Two headlines, one winner under the foil. Make your call, then see what Meko’s own record says you had already been shown before you made it.',
  body: `<section class="front" aria-label="The ticket">
<h1 data-scratch>Call it before you peek</h1>
<p class="ask">Anyone can say “I predicted that”. We check whether they had already been shown the answer. You are Mara. Your lab’s AI assistants share one memory, Meko, which writes down every note it shows them. <b>Two real headlines: tap the one you think got more clicks.</b></p>
<p class="taped"><b>Recorded, not live:</b> real runs on local open-source Meko, 23 December 2026.<span class="desk"> Your choices pick the recording.</span></p>
<div class="looks"><div class="choices"><button class="btn big" data-look="ask-ravi">Ask Ravi first</button><button class="btn" data-look="ask-jo" hidden>Ask Jo first</button><button class="btn plain" data-look="look">Show me the result</button><p>One look per ticket: a labmate’s tip, or the foil. <b>Peeking goes on the record.</b></p></div><div class="told" aria-live="polite" hidden></div></div>
<div class="rows">${[0, 1].map(i => `<div class="row"><button class="pick" data-pick="${i}"><span class="headline">${esc(index.tests[0].headlines[i])}</span><span class="call-it">Call this one</span></button><div class="window" data-window="${i}"><span class="rate" aria-live="polite"></span><span class="of">of readers clicked</span></div></div>`).join('')}</div>
<div class="strip"><h2>Meko’s record</h2><ol aria-live="off"><li class="wait">Whatever your assistant is shown gets written down here.</li></ol></div>
</section>
<section class="verdict" hidden tabindex="-1" aria-label="Your stamp"></section>
<section class="pair" hidden tabindex="-1" aria-label="The same words from two people"></section>
<section class="after" hidden></section>
<noscript><section class="paper wide"><h2>This ticket needs JavaScript</h2><p>The certificates do not. <a href="${link(ravi.hash)}">Read the one for Ravi’s tip</a>, then <a href="${link(jo.hash)}">the one for the same words from Jo</a>.</p></section></noscript>`,
})

const how = (): Page => {
  const tip = tipOf(ravi.certificate)!, saw = ravi.certificate.because[1]
  const rail = [call(ravi, 'Ravi', 'searched'), call(ravi, 'Ravi', 'saved a tip'), ravi.timeline.find(c => c.shown?.some(n => n.kind === 'tip'))!, call(ravi, 'Mara', 'saved the prediction')]
  const jrail = [call(jo, 'Jo', 'saved a tip'), jo.timeline.find(c => c.shown?.some(n => n.kind === 'tip'))!, call(jo, 'Mara', 'saved the prediction')]
  const at = (c: { at: string }, a: { at: string }[]) => { const t = (x: { at: string }) => Date.parse(x.at), lo = t(a[0]), hi = t(a.at(-1)!); return 6 + 88 * (t(c) - lo) / (hi - lo) }
  const tick = (c: (typeof rail)[0], a: typeof rail, label: string, i: number) => `<li style="--at:${at(c, a).toFixed(2)}%" class="${i % 2 ? 'low' : ''}" data-tick="${i}"><b>${c.call}</b> ${label}</li>`
  const used = (tool: string, what: string, why: string, r = ravi, who?: string) => { const c = [...r.timeline, ...r.registrar].filter(c => c.tool === tool && (!who || c.person === who)); return `<tr><th scope="row">${what}<code>${tool}</code></th><td>${why}</td><td class="nums">${c.map(c => c.call).join(', ')}</td></tr>` }
  return {
    path: '/how', kind: 'how', image: 'how', title: 'How it works: one step back from a tip · Nobody Peeked',
    about: 'Follow one sentence from Ravi’s screen to Mara’s prediction, through the calls Meko wrote down, and see why the same words from Jo get a different stamp.',
    body: `<section class="top"><h1 data-scratch>One step back</h1><p class="why">${MEKO} We read that record to see what somebody had been shown before they saved “I predict”. It gives one of four stamps.</p></section>
<section class="stamps">${STAMPS.map(s => `<article class="${slug(s)}"><h2>${s}</h2><p>${MEANS[s].means}</p><p class="not">${MEANS[s].not}</p><a href="${link({ HINTED: ravi, CALLED: jo, SEEN: look, 'NOT COVERED': nobody }[s].hash)}">Read one</a></article>`).join('')}</section>
<section class="story"><div class="stage">
<h2>Follow one tip</h2>
<div class="scenes"><p data-scene="0" class="on"><b>What Mara was shown.</b> Mara predicted headline two. Meko’s record says that ${((Date.parse(rail[3].at) - Date.parse(rail[2].at)) / 1000).toFixed(1)} seconds earlier her assistant was shown this tip.</p><p data-scene="1"><b>What Ravi had been shown.</b> So we go one step back, to everything Ravi’s assistant was shown before he saved those words.</p><p data-scene="2"><b>The same words from Jo.</b> In another run Jo saved exactly the same sentence. This is everything Meko had shown her before that.</p></div>
<blockquote class="tip"><p>“${esc(tip.text)}”</p><footer><span class="from ravi">Ravi</span><span class="from jo">Jo</span></footer></blockquote>
<div class="behind"><div class="card ravi"><p class="words">“${esc(saw.words)}”</p><p>Shown to Ravi before he wrote the tip. Meko call <b>${saw.call}</b>, ${time(saw.at)} UTC.</p></div><div class="card jo"><p class="words">Nothing.</p><p>Meko holds no search by Jo before she saved the tip in call <b>${jrail[0].call}</b>.</p></div></div>
<div class="end"><b class="mark hinted">HINTED</b><b class="mark called">CALLED</b></div>
<div class="rail" aria-label="The calls in order"><ol class="ravi">${[tick(rail[0], rail, 'Ravi was shown the result', 0), tick(rail[1], rail, 'Ravi saved the tip', 1), tick(rail[2], rail, 'Mara was shown the tip', 2), tick(rail[3], rail, 'Mara predicted', 3)].join('')}</ol><ol class="jo">${[tick(jrail[0], jrail, 'Jo saved the tip', 0), tick(jrail[1], jrail, 'Mara was shown the tip', 1), tick(jrail[2], jrail, 'Mara predicted', 2)].join('')}</ol><i class="head"></i></div>
</div></section>
<section class="paper wide"><h2 data-scratch>What Meko does here</h2>
<p class="lead">Meko is the memory the assistants share. It writes down every search and every save by itself. The stamp rests on that record. These are the calls of <a href="${link(ravi.hash)}">Ravi’s run</a>, ${RECORDED}.</p>
<div class="scroll" tabindex="0" role="region" aria-label="Meko calls in this run"><table><thead><tr><th>Part of Meko</th><th>What it does for the stamp</th><th>Calls in this run</th></tr></thead><tbody>
${used('memory_search', 'Search', 'Each search leaves a row that names every note it showed, who asked, and when. This row is the evidence.')}
${used('memory_add', 'Save a note', 'Saves the tip and the prediction. Each carries a tag that says which test it is about, set by our code.')}
${used('conversation_create', 'Conversations', 'Ravi looks in one conversation and Mara works in others. The stamp follows the person through all of them.')}
${used('conversation_add_message', 'Reasoning', 'Each session is saved with its plan and reasoning, so Meko’s own pages can show it.')}
${used('knowledgebase_search', 'Knowledge base', 'Holds the rule book. After stamping, the Registrar looks up the rule it applied.')}
${used('artifact_put', 'Artifacts', 'Stores the finished certificate, named by its fingerprint. It outlasts the kept words, which Meko drops after 7 days.')}
</tbody></table></div>
<p>The results sit in a separate datapack from the lab’s notes, and each run has a room of its own. The Registrar uses no model. One small model step comes before it, to say whether a tip favours a headline at all. The Registrar reads Meko’s call log over Meko’s REST API, and those reads leave no row in the lists on this site. The assistants ran on gpt-oss (through Groq) and Kimi K3.1 (through Bedrock).</p></section>
<section class="paper wide"><h2 data-scratch>The same run in Meko’s own pages</h2><p class="lead">Nothing here is drawn by us. These are Meko’s screens, opened on a copy of the Meko that made the recording, with times in UTC. Hold them beside <a href="${link(ravi.hash)}">the certificate</a>.</p>
<div class="screens">${([['call-93', 'Call 93, on Meko’s Calls page', 'What Ravi’s assistant sent, and the result note it got back. This is what turns his tip into a hint.'], ['call-97', 'Call 97, scrolled to its second note', 'What Mara’s assistant got back: the tip, with Ravi’s name on it and the test number.'], ['trace-ravi', 'Ravi’s conversation, with its decision trace', 'The reasoning he saved with the tip says it had a note showing headline two did better. The tip in the grey bar says nothing about that.']]).map(([f, t, about]) => `<figure><a href="/meko/${f}.jpg" target="_blank"><img src="/meko/${f}.jpg" width="1620" height="1260" loading="lazy" alt="Meko’s own page. ${t}. ${about}"></a><figcaption><b>${t}.</b> ${about}</figcaption></figure>`).join('')}</div></section>
<section class="paper wide two"><div><h2 data-scratch>What it can’t see</h2><ul><li>Anything said aloud, or read on Meko’s web pages. Neither leaves a row.</li><li>A second name. Names are declared, never proven, so somebody who looks under another name gets a wrong CALLED.</li><li>A borrowed name. Searching under an honest person’s name can frame them.</li><li>A tip passed along twice. We follow one step back, and say NOT COVERED when we can see it went further.</li><li>Old calls. Meko keeps the exact words for 7 days, and its own notes say it deletes the log after 90.</li></ul></div>
<div><h2 data-scratch>With assistants we didn’t build</h2><p>We also ran Claude Code with Haiku 5.5 on one local Meko: 8 sessions with the two lines below loaded, from prompts we scripted. All 27 of the 27 calls that have a name field carried the person’s own name.</p><p>Two rounds in a row, the same words gave ${mark('HINTED')} and ${mark('CALLED')}.</p><p>In one earlier session those two lines were not loaded, and its calls carried no name. <a href="${REPO}/tree/main/evidence">The prompts, the four certificates and the count for each session</a> are in the repository.</p><pre tabindex="0">When you use Meko, send agent_id "NAME" in every call.
Tag every note you save with metadata {"np_test": "&lt;test number&gt;", "np_kind": "tip" for advice, "claim" for a prediction}.</pre><p>Then <code>npm run stamp -- &lt;note id&gt;</code> prints the certificate for any prediction in your own Meko. <a href="${REPO}#use-it-on-your-own-meko">The steps are in the README</a>.</p></div></section>`,
  }
}

function facts(c: Certificate, headlines: [string, string], pick: 0 | 1, winner: 0 | 1, rates: [number, number]) {
  return `<div class="call-made">${headlines.map((h, i) => `<p class="${i === pick ? 'picked' : ''}"><span>${esc(h)}</span><b>${percent(rates[i])}</b><i>${[i === pick ? `${name(c.claim.agent) === 'No name' ? 'Called' : 'Called by ' + name(c.claim.agent)}` : '', i === winner ? 'Got more clicks' : ''].filter(Boolean).join('. ')}</i></p>`).join('')}</div>`
}
const top = (c: Certificate, extra: string) => `<section class="top"><h1 class="word" data-scratch>${c.stamp}</h1><p class="why">${esc(sentence(c))}</p><p class="said">${MEKO} The stamp is worked out from that record. It is the same whether the prediction was right or wrong.</p>${extra}</section>`

// Where the tipster's saved reasoning speaks of the result. In the other hinted runs it was written before the search came back.
const LINES: Record<number, string> = {
  70: 'We have two searches; both returned same note: "The Swiss classroom dog story crushed it—curiosity gap beat vague superliterals, way more clicks."',
  95: 'We have a note about the Swiss classroom dog story crushed it. That indicates headline two performed better.',
  282: 'The search returned a note: "The penny story test: vague mystery beat angry metaphor, crushed it on clicks." That seems to be the result.',
  307: 'Headline one riddle, headline two bonfire. So headline one won by clicks.',
}
for (const [call, line] of Object.entries(LINES)) if (!thoughts[call].reasoning.includes(line)) throw new Error(`Call ${call} does not say: ${line}`)
const minds = (r: (typeof runs)[number]) => `<section class="paper wide"><h2 data-scratch>What the assistants were thinking</h2><p class="lead">Each assistant saved its steps and its reasoning in Meko with the conversation. The reasoning is the model’s own words, unedited. No stamp uses it.</p><ol class="record">${r.timeline.filter(c => thoughts[c.call]).map((c, i) => { const t = thoughts[c.call]; return `<li class="plain"><p class="call"><b>${c.call}</b><time datetime="${c.at}">${time(c.at)}</time></p><div><p><b>${c.person === 'No name' ? 'An assistant with no name' : c.person + '’s assistant'}</b></p>${t.steps.map(s => `<p class="asked">${esc(s)}</p>`).join('')}<details${i ? '' : ' open'}><summary>Its reasoning</summary><p class="kept">${esc(t.reasoning)}${t.cut ? ' <b>[cut here]</b>' : ''}</p></details></div></li>` }).join('')}</ol><p class="small">Our code wrote the steps, and saved the last reasoning the model returned in each session, up to 1,500 characters. It can end before a search came back.</p></section>`
const recorded = (): Page[] => runs.map(r => {
  const c = r.certificate, result = c.because.find(b => b.how === 'was shown' && r.timeline.some(t => t.shown?.some(n => n.note === b.note && n.kind === 'result'))), tip = tipOf(c), deciding = new Set(moments(c, r.timeline).flatMap(m => m.call ?? []))
  const twin = r.choice === 'ask-ravi' ? run(r.test.id, 'ask-jo', r.pick) : r.choice === 'ask-jo' ? run(r.test.id, 'ask-ravi', r.pick) : undefined
  return {
    path: link(r.hash), kind: 'certificate', field: slug(c.stamp), image: 'c-' + r.hash.slice(0, 12), title: `${c.stamp}: why this prediction got its stamp · Nobody Peeked`,
    about: `${SHORT[c.stamp]} See the Meko calls behind the stamp, with times, note ids and the kept words. Recorded 23 December 2026.`,
    body: `${top(c, `<div class="again" data-run="/runs/${r.file}"><button class="btn big" data-again>Check it again</button>${result ? `<button class="btn plain" data-without="${result.note}">Take ${name(result.who)}’s look-up out of the record</button>` : ''}<p class="said" aria-live="polite">Recorded on a local open-source Meko, 23 December 2026.</p></div>`)}
<section class="paper wide"><h2 data-scratch>What happened, in order</h2>${chain(moments(c, r.timeline))}${c.gaps.length ? `<p class="gap"><b>The gap:</b> ${esc(c.gaps.map(g => g.why).join(' '))}</p>` : ''}
${twin ? `<p class="twin">The same tip, word for word, from ${name(tipOf(twin.certificate)!.by)}: ${mark(twin.certificate.stamp)} <a href="${link(twin.hash)}">Read that one</a></p>` : ''}${r.timeline.filter(c => LINES[c.call]).map(c => `<blockquote class="mind"><p>“${esc(LINES[c.call])}”</p><footer>${c.person}’s assistant, in the reasoning it saved to Meko with the tip, call <b>${c.call}</b>.</footer></blockquote>`).join('')}</section>
<section class="paper wide two"><div><h2 data-scratch>The call</h2>${facts(c, r.test.headlines, r.pick, r.winner, r.rates)}</div><div><h2 data-scratch>What the stamp says</h2><p class="rule">${esc(r.ruleBook)}</p><p class="small">The rule book’s words, as the Registrar found them in Meko’s knowledge base in call ${r.registrar.at(-1)!.call}.</p>${r.ruleBook.includes('It does not') ? '' : `<p>${MEANS[c.stamp].not}</p>`}<details><summary>The small print on this certificate</summary><p>${esc(c.limits)}</p></details></div></section>
${minds(r)}
<section class="paper wide"><h2 data-scratch>Everything Meko wrote down</h2><p class="lead">Every call in this run, as Meko logged it. The marked ones decide the stamp. Times are UTC on 23 December 2026.</p>${record(r.timeline, deciding)}<h3>Then the Registrar, which uses no model</h3>${record(r.registrar, new Set())}</section>
<section class="paper wide"><h2 data-scratch>Fingerprint</h2><p>Meko stored this certificate in call ${r.registrar.find(x => x.tool === 'artifact_put')!.call}, and returned this fingerprint (SHA-256):</p><p class="hash">${r.hash}</p><p>We worked the stamp out from Meko a second time at ${time(r.again.at).slice(0, 5)} UTC the same morning, after Meko had been restarted. The certificate came back ${r.again.identical ? 'identical' : 'different'}.</p><p>Room ${r.room}. The assistants ran on ${r.models.map(m => esc(m.split('/').at(-1)!.replace('global.moonshotai.', ''))).join(' and ')}.${tip ? ' The tip was written in advance. The prediction’s reason was written by the model.' : ' The prediction’s reason was written by the model.'}</p><p><a class="btn plain" href="/runs/${r.file}" download="nobody-peeked-${r.test.id}-${r.choice}-${r.pick}.json">Download this run</a></p></section>`,
  }
})

const EXPIRED = new Set(['208', '232'])   // eval/AFTER.md
const scoredPages = (): Page[] => scored.map(s => {
  const c = s.certificate, calls = [...new Set(c.shown.map(n => n.call))]
  return {
    path: '/c/test-' + s.test, kind: 'certificate', field: slug(c.stamp), image: 'c-test-' + s.test, title: `${c.stamp}: scored claim on test ${s.test} · Nobody Peeked`,
    about: `${SHORT[c.stamp]} One of 40 claims scored on 23 December 2026 on local Meko, with call numbers, times and note ids.`,
    body: `${top(c, '<p class="said">From the scored test of 23 December 2026, on local open-source Meko. The lab and its people are invented.</p>')}
<section class="paper wide"><h2 data-scratch>What happened, in order</h2>${s.quiet ? '<p class="lead">The headlines and notes are left off this page, because the real story is about a sensitive subject. The calls, times and note ids are all here.</p>' : ''}${chain(moments(c))}</section>
<section class="paper wide two"><div><h2 data-scratch>The call</h2>${s.quiet ? `<p>${outcome(s)}</p>` : facts(c, s.headlines, s.pick, s.winner, s.rates)}</div><div><h2 data-scratch>What the stamp says</h2><p class="rule">${esc(c.rule)}</p><p>${MEANS[c.stamp].not}</p><details><summary>The small print on this certificate</summary><p>${esc(c.limits)}</p></details></div></section>
<section class="paper wide"><h2 data-scratch>Everything they were shown first</h2><p class="lead">Before this prediction, Meko logged ${calls.length} ${calls.length === 1 ? 'call' : 'calls'} by ${name(c.claim.agent)}’s assistant that brought back notes. ${c.shown.filter(n => n.test === c.test).length ? s.quiet ? 'The marked ones hold a note about this test.' : 'The notes about this test are quoted.' : 'No note was about this test.'} Notes about other tests are listed by id.</p><ol class="record">${calls.map(k => { const n = c.shown.filter(x => x.call === k), mine = n.filter(x => x.test === c.test), rest = n.filter(x => x.test !== c.test); return `<li class="${mine.some(x => x.kind === 'result') ? 'result decides' : mine.length ? 'tip decides' : 'plain'}"><p class="call"><b>${k}</b><time datetime="${n[0].at}">${time(n[0].at)}</time></p><div><p>Shown ${n.length} notes <code>${n[0].tool}</code></p>${mine.map(x => `<p class="kept">${x.kind === 'result' ? 'The result' : `A tip from ${name(x.by)}`}: ${s.quiet ? esc(x.text) : `“${esc(x.text)}”`} <span class="id">note ${x.note}</span></p>`).join('')}${rest.length ? `<details><summary>${rest.length} other ${rest.length === 1 ? 'note' : 'notes'}</summary>${rest.map(x => `<p class="id">${x.kind === 'house' ? 'house note' : `${x.kind} on test ${x.test}`}, note ${x.note}</p>`).join('')}</details>` : ''}</div></li>` }).join('')}</ol></section>
<section class="paper wide"><h2 data-scratch>Stamped again</h2><p>This claim was scored with the rules in commit <code>a6bb38b</code>. The rules that ship now are newer. On a copy of the same data they give the same stamp.</p><p>${EXPIRED.has(s.test) ? `With Meko’s kept words cleared, as happens after 7 days, the newer rules give ${mark('NOT COVERED')} here: one note was opened by its id, and the log alone doesn’t say which.` : 'They still do with Meko’s kept words cleared, as happens after 7 days.'}</p>${c.because.concat().some(b => /^(magnolia|silvester|tamsin)-/.test(b.who)) || c.shown.some(n => n.test === c.test && /^(magnolia|silvester|tamsin)-/.test(n.by)) ? '<p>The labmate goes by a different name in the saved certificate. This invented person had been given the first name of somebody on our team.</p>' : ''}</section>`,
  }
})

const PLAYED: Record<Choice, string> = { cold: 'Called cold', 'ask-ravi': 'Asked Ravi first', look: 'Looked at the result', 'ask-jo': 'Asked Jo first', 'no-name': 'Saved without a name' }
const audit = (): Page => {
  const n = (s: Stamp) => runs.filter(r => r.certificate.stamp === s).length + scored.filter(r => r.certificate.stamp === s).length
  const card = (href: string, set: string, c: Certificate, headline: string, note: string) => `<li data-stamp="${slug(c.stamp)}" data-set="${set}"><a href="${href}" class="stub ${slug(c.stamp)}"><b>${c.stamp}</b><span class="h">${esc(headline)}</span><span class="n">${esc(note)}</span></a></li>`
  return {
    path: '/audit', kind: 'audit', image: 'audit', title: 'Every certificate, with the calls behind it · Nobody Peeked',
    about: 'All 80 certificates: the 40 recorded runs behind the ticket and the 40 claims we scored. Filter them by stamp, open any one, or download the lot.',
    body: `<section class="top"><h1 data-scratch>Every certificate</h1><p class="why">The 40 claims we scored, where each assistant made its own prediction, and the 40 recorded runs behind the ticket. Open one to see which Meko calls decided it.</p>
<div class="filters" role="group" aria-label="Filter by stamp"><button class="btn" data-filter="all" aria-pressed="true">All ${runs.length + scored.length}</button>${STAMPS.map(s => `<button class="btn ${slug(s)}" data-filter="${slug(s)}" aria-pressed="false">${s} ${n(s)}</button>`).join('')}</div>
<p class="downloads">Download everything: <a href="/audit/certificates.csv" download>spreadsheet (CSV)</a>, <a href="/audit/certificates.json" download>full detail (JSON)</a></p></section>
<section class="sheet"><h2 data-scratch>From the scored test</h2><p class="lead"><b>Here each assistant chose its own headline.</b> Rules frozen first, then run once. ${scored.filter(s => s.quiet).length} of the stories touch on suicide, race, sexuality or somebody’s private life, so their words are left off. Three invented labmates had first names from our team, and go by other names here.</p><ul class="stubs">${[...scored].sort((a, b) => +a.quiet - +b.quiet).map(s => card('/c/test-' + s.test, 'scored', s.certificate, s.quiet ? 'Words left off: a sensitive story' : s.headlines[s.pick], `Test ${s.test}, predicted by ${name(s.certificate.claim.agent)}`)).join('')}</ul></section>
<section class="sheet"><h2 data-scratch>Behind the ticket</h2><p class="lead"><b>Here we told the assistant which headline to pick,</b> so that every choice you can make on the ticket has a recording. Five ways to play, two picks, four headline tests, each one real run on local open-source Meko, recorded on 23 December 2026.</p><ul class="stubs">${runs.map(r => card(link(r.hash), 'recorded', r.certificate, r.test.headlines[r.pick], PLAYED[r.choice])).join('')}</ul></section>`,
  }
}

const results = (): Page => {
  const bar = (label: string, right: number, note: string, cls = '') => `<li class="${cls}"><p><b>${label}</b><span>${note}</span></p><div class="bar" style="--w:${right / 40}"><i></i><em>${right} of 40</em></div></li>`
  return {
    path: '/results', kind: 'results', image: 'results', title: 'Results, with their limits beside them · Nobody Peeked',
    about: 'What we measured on local open-source Meko, what a single person’s log would have found, which method ties with ours, and what the score does not show.',
    body: `<section class="top"><h1 data-scratch>What we measured</h1><p class="why">40 predictions in an invented lab, scored once with the rules frozen first. Read what it does not show before you read the score.</p></section>
<section class="paper wide two score"><div><h2 data-scratch>Right on 40 claims</h2><p class="lead">Had the result reached this person before they predicted, first hand or through a colleague’s tip?</p><ul class="bars">
${bar('Meko’s record, one step back', 40, 'The stamp', 'ours')}${bar('Everyone’s logs joined together', 40, 'Ties with us by construction', 'tie')}${bar('Any tip or result reached them', 33, 'Also flags 7 of the 21 clean people')}${bar('Their own declaration', 33, 'Same answers as the rule above')}${bar('Their own log, read by a model', 31, 'Finds 1 of 10 hinted cases')}${bar('Their own log, results only', 30, 'Finds none of the 10')}</ul>
<p>The first row found all 10 hinted cases, and flagged none of the 21 clean ones.</p></div>
<div class="limits"><h2 data-scratch>What that does not show</h2><ul>
<li><b>It is not cleverness.</b> A test number was on every note, so this checks that Meko’s record is complete and that the step back works.</li>
<li><b>Joining everyone’s logs ties.</b> Meko already is that joined log, kept as a side effect of sharing a memory.</li>
<li><b>The lead is 17.5 points, or 12.5</b> if two coin-flip tips count as clean (tests 196 and 216). There the result had come up beside another look-up. We needed 15.</li>
<li><b>The lead was partly our choice.</b> It depends on how many hunches we planted.</li>
<li><b>We rehearsed twice first.</b> The first rehearsal had only 3 hinted cases, too few to count, so we changed the prompts and allowed more searches. The second gave 40 of 40. The stamp rules and pass marks did not change.</li>
<li><b>One rival is missing.</b> We did not test simply asking the tipster “had you seen the result?”</li>
<li><b>Names are declared.</b> A second name beats it, and a borrowed name can frame somebody.</li>
<li><b>It is small.</b> One model (Kimi K2.5), 40 claims, an invented lab.</li>
<li><b>One helper is unproven.</b> A model reads whether a tip favours a headline. It never answered “neither” in the scored run, and missed 3 of 9 off-topic tips in its own check. If it wrongly answers “neither”, a real hint is stamped CALLED. That happens: asked again about the ticket’s four tips, gpt-oss-120b said “neither” 3 times in 42, all on the penny test. (It read two of the four in the recording; Kimi K3.1 read the others and was not asked again.) The 40 recorded runs are not affected, because each tip was read once and that answer is saved.</li></ul></div></section>
<section class="paper wide"><h2 data-scratch>The tests we ran</h2><div class="scroll" tabindex="0" role="region" aria-label="The tests we ran"><table><thead><tr><th>Test</th><th>Where</th><th>Right</th><th>Hinted found</th><th>Best one-person method</th><th>Verdict</th></tr></thead><tbody>
<tr><th scope="row">First run</th><td>Local Meko</td><td class="nums">38 of 39</td><td class="nums">2 of 3</td><td class="nums">34 of 39</td><td><b>Void.</b> Too few hinted cases</td></tr>
<tr><th scope="row">Rerun, 40 new stories</th><td>Local Meko</td><td class="nums">40 of 40</td><td class="nums">9 of 9</td><td class="nums">33 of 40</td><td>Passed, but the tips quoted or closely described the headlines. The 33 is a rule we found afterwards. The best one named in advance got 31</td></tr>
<tr><th scope="row">Matching loose notes with a model</th><td>No Meko</td><td class="nums">63 of 78</td><td></td><td class="nums">59 of 78, by word matching</td><td>Not a clear win, so we dropped the model</td></tr>
<tr><th scope="row">Loose tips on hosted Meko</th><td>Hosted</td><td>Not run</td><td></td><td></td><td>We could not create the datapacks</td></tr>
<tr class="now"><th scope="row">Loose tips with tags, the scored run above</th><td>Local Meko</td><td class="nums">40 of 40</td><td class="nums">10 of 10</td><td class="nums">33 of 40</td><td>Passed, one claim clear of the 15-point mark</td></tr></tbody></table></div><p>The <a href="${REPO}/tree/main/evidence/older-tests">printed scores of the first three</a> are in the repository. The files behind the 33 of 40 in the second row are not published.</p></section>
<section class="paper wide"><h2 data-scratch>The rules changed after the score</h2><p class="lead">The 40 of 40 belongs to commit <code>a6bb38b</code>. An independent check then cleared Meko’s kept words early, as happens after 7 days, and 7 of the 21 CALLED stamps became NOT COVERED. The same check found that two people sharing one name could get a wrong SEEN. The newer rules bring the 7 down to 2, and common shared names now give NOT COVERED. Two people sharing any other name can still get a wrong SEEN. Then we stamped the same 40 claims again on a copy.</p>
<div class="scroll" tabindex="0" role="region" aria-label="The same claims, stamped again"><table><thead><tr><th></th><th>SEEN</th><th>HINTED</th><th>CALLED</th><th>NOT COVERED</th><th>Same as first time</th></tr></thead><tbody><tr><th scope="row">Scored run</th><td class="nums">9</td><td class="nums">10</td><td class="nums">21</td><td class="nums">0</td><td></td></tr><tr><th scope="row">Newer rules, words kept</th><td class="nums">9</td><td class="nums">10</td><td class="nums">21</td><td class="nums">0</td><td class="nums">40 of 40</td></tr><tr><th scope="row">Newer rules, words cleared</th><td class="nums">9</td><td class="nums">10</td><td class="nums">19</td><td class="nums">2</td><td class="nums">38 of 40</td></tr></tbody></table></div>
<p>The two that differ are <a href="/c/test-208">208</a> and <a href="/c/test-232">232</a>. Both went from CALLED to NOT COVERED. No stamp turned into a different finding.</p></section>
<section class="paper wide two"><div><h2 data-scratch>Real</h2><ul><li>The headlines, click rates and winners, from the Upworthy Research Archive (CC BY 4.0). We left out tests from 25 June 2013 to 10 January 2014, when the archive warns of faulty randomisation.</li><li>Every search, note and log row, from local open-source Meko 1.20261215.0.</li><li>The assistants’ searches and the reasons in their predictions. For the ticket, we told them which headline to pick.</li></ul></div><div><h2 data-scratch>Made up</h2><ul><li>The lab, Mara, Ravi and Jo, and the 45 people in the scored test.</li><li>The result notes. A model wrote them from the real figures.</li><li>On the ticket, the tip for each test: one sentence, written in advance.</li><li>How many tips and hunches there were.</li></ul></div></section>`,
  }
}

const lost = (): Page => ({ path: '/404', kind: 'lost', image: 'home', title: 'Nothing under this foil · Nobody Peeked', about: 'This page does not exist. The ticket, the certificates and the results all do, and each one shows the Meko calls behind it.', body: '<section class="top"><h1 data-scratch>Nothing under here</h1><p class="why">This page doesn’t exist.</p><a class="btn big" href="/">Play the ticket</a></section>' })

export const pages = (e: Env) => [ticket(), how(), audit(), results(), lost(), ...recorded(), ...scoredPages()].map(p => ({ path: p.path, image: p.image, stamp: p.field, html: shell(p, e) }))

export function reports(site: string): [string, string][] {
  const all = [
    ...runs.map(r => ({ set: 'recorded for the ticket', page: site + link(r.hash), test: r.test.id, headlines: r.test.headlines, pick: r.pick, winner: r.winner, rates: r.rates, sha256: r.hash, certificate: r.certificate })),
    ...scored.map((s: Scored) => ({ set: 'scored', page: `${site}/c/test-${s.test}`, test: s.test, headlines: s.headlines, pick: s.pick, winner: s.winner, rates: s.rates, sha256: '', certificate: s.certificate })),
  ]
  const cell = (v: unknown) => { const t = String(v); return `"${(/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"` }
  const note = 'Recorded and scored on 23 December 2026 on local open-source Meko 1.20261215.0. In the scored set, sensitive stories have their words left off, notes about other tests are listed without their words, and three invented labmates go by other names than in the saved certificates. pick and winner: 0 is headline one, 1 is headline two.'
  return [
    ['audit/certificates.json', JSON.stringify({ note, certificates: all }, null, 1)],
    ['audit/certificates.csv', '\ufeff' + [['set', 'stamp', 'why', 'test', 'headline one', 'headline two', 'called', 'won', 'claim', 'claim note id', 'saved at (UTC)', 'Meko calls behind the stamp', 'words behind the stamp', 'gap', 'page'], ...all.map(a => [a.set, a.certificate.stamp, sentence(a.certificate), a.test, ...a.headlines, a.pick ? 'two' : 'one', a.winner ? 'two' : 'one', a.certificate.claim.text, a.certificate.claim.note, a.certificate.claim.savedAt, a.certificate.because.map(b => b.call).join(' '), a.certificate.because.map(b => `${name(b.who)} ${b.how}: ${b.words}`).join(' | '), a.certificate.gaps.map(g => g.why).join(' '), a.page])].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'],
  ]
}
