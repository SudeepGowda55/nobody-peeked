import { calm, Foil } from './foil.ts'

// The pinned story: scrolling walks from Mara's prediction back to what Ravi had been shown, then plays the same words from Jo.
const story = document.querySelector<HTMLElement>('.story')!, stage = story.querySelector<HTMLElement>('.stage')!, scenes = [...story.querySelectorAll<HTMLElement>('[data-scene]')]
const cards = { ravi: story.querySelector<HTMLElement>('.card.ravi')!, jo: story.querySelector<HTMLElement>('.card.jo')! }, head = story.querySelector<HTMLElement>('.head')!
const ticks = { ravi: [...story.querySelectorAll<HTMLElement>('.rail .ravi li')], jo: [...story.querySelectorAll<HTMLElement>('.rail .jo li')] }
if (calm) story.classList.add('still')
else document.fonts.ready.then(() => {
  story.classList.add('pinned'); const foils = { ravi: new Foil(cards.ravi, 46, 'SHOWN BEFORE?'), jo: new Foil(cards.jo, 46, 'SHOWN BEFORE?') }
  const span = (p: number, a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)))
  let eased = 0
  const move = () => {
    requestAnimationFrame(move)
    const want = Math.max(0, Math.min(1, -story.getBoundingClientRect().top / (story.offsetHeight - innerHeight))); if (Math.abs(want - eased) < .0004) { if (eased === want && eased) return; eased = want } else eased += (want - eased) * .2
    const p = eased, jo = p > .68, scene = p < .24 ? 0 : jo ? 2 : 1, who = jo ? 'jo' : 'ravi'
    scenes.forEach((s, i) => s.classList.toggle('on', i === scene)); stage.dataset.who = who; stage.dataset.scene = String(scene)
    foils.ravi.to(span(p, .32, .52)); foils.jo.to(span(p, .74, .88))
    stage.classList.toggle('stamped', jo ? p > .9 : p > .54)
    const at = (t: HTMLElement) => parseFloat(t.style.getPropertyValue('--at')), t = ticks[who]
    // The playhead starts at the prediction and moves back in time.
    const stops = t.map(at).reverse(), q = jo ? span(p, .70, .84) : span(p, .02, .42), i = Math.min(stops.length - 2, Math.floor(q * (stops.length - 1))), f = q * (stops.length - 1) - i, x = stops[i] + (stops[i + 1] - stops[i]) * f
    head.style.left = x + '%'; t.forEach(k => k.classList.toggle('lit', at(k) >= x - .4))
  }
  move()
})
