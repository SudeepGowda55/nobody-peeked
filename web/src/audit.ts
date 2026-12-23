import { calm, Foil } from './foil.ts'

const cards = [...document.querySelectorAll<HTMLElement>('.stubs li')], buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')], sheets = [...document.querySelectorAll<HTMLElement>('.sheet')]
const live = new Set<Foil>()
function show(kind: string) {
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.filter === kind))
  for (const c of cards) c.hidden = kind !== 'all' && c.dataset.stamp !== kind
  for (const s of sheets) s.hidden = !s.querySelector('li:not([hidden])')
  for (const f of live) f.destroy(); live.clear()
  if (calm) return
  // Only the tickets in view get foiled, then scratched open one after another.
  cards.filter(c => { const r = c.getBoundingClientRect(); return !c.hidden && r.top < innerHeight && r.bottom > 0 }).forEach((c, i) => { const f = new Foil(c.firstElementChild as HTMLElement); live.add(f); f.auto(340, 40 + i * 45).then(() => live.delete(f)) })
}
for (const b of buttons) b.addEventListener('click', () => show(b.dataset.filter!))
