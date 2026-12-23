import { calm, Foil } from './foil.ts'

// The bars are scratched open as they scroll into view.
if (!calm) document.fonts.ready.then(() => {
  const bars = [...document.querySelectorAll<HTMLElement>('.bar')].map(b => ({ b, f: new Foil(b, 22) }))
  const move = () => { for (const { b, f } of [...bars]) { const r = b.getBoundingClientRect(), p = (innerHeight * .98 - r.top) / (innerHeight * .28); if (p > f.at) f.to(Math.min(1, p), true); if (p >= 1) { f.destroy(); bars.splice(bars.findIndex(x => x.f === f), 1) } } if (!bars.length) removeEventListener('scroll', move) }
  addEventListener('scroll', move, { passive: true }); setTimeout(move, 700)
})
