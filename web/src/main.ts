import './style.css'
import Lenis from 'lenis'
import { calm, crumbs, Foil, start } from './foil.ts'

const root = document.documentElement
root.classList.add('js')
start()

// Moving between pages: foil goes over this one in strokes from the click, then comes off the next one the same way.
function sheetOver() { const host = document.createElement('div'); host.className = 'sweep'; document.body.append(host); return { host, foil: new Foil(host, Math.min(210, innerHeight * .26)) } }
function outward(f: Foil, y0: number) {
  const rows = Math.ceil(f.h / (f.brush * .6)) + 1, ys = [...Array(rows)].map((_, i) => i * f.h / (rows - 1)).sort((a, b) => Math.abs(a - y0) - Math.abs(b - y0))
  f.path = ys.flatMap((y, i) => { const l: [number, number] = [-f.brush, y + f.brush * .12], r: [number, number] = [f.w + f.brush, y - f.brush * .12]; return i % 2 ? [r, l] : [l, r] })
}
let y0 = innerHeight / 2
try { y0 = Number(sessionStorage.np) * innerHeight || y0 } catch { /* private window */ }
const arriving = root.classList.contains('covered')
try { sessionStorage.removeItem('np') } catch { /* private window */ }
if (arriving && !calm) { const { host, foil } = sheetOver(); outward(foil, y0); requestAnimationFrame(() => requestAnimationFrame(() => { root.classList.remove('covered'); foil.auto(620).then(() => host.remove()) })) }
else root.classList.remove('covered')
addEventListener('click', e => {
  const a = (e.target as Element).closest('a')
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download') || a.origin !== location.origin || (a.pathname === location.pathname && a.hash) || calm) return
  e.preventDefault(); const { host, foil } = sheetOver(), y = e.clientY || innerHeight / 2
  outward(foil, y); foil.mc.fillRect(0, 0, foil.w, foil.h); foil.mc.globalCompositeOperation = 'destination-out'
  const t0 = performance.now(), go = () => { const p = Math.min(1, (performance.now() - t0) / 380); foil.to(p); if (p < 1) return requestAnimationFrame(go); host.classList.add('full'); try { sessionStorage.np = String(y / innerHeight || .5) } catch { /* no reveal on the next page */ } location.href = a.href }
  go()
})
addEventListener('pageshow', e => { if (e.persisted) { document.querySelectorAll('.sweep').forEach(x => x.remove()); root.classList.remove('covered'); try { sessionStorage.removeItem('np') } catch { /* private window */ } } })

if (!calm) {
  const lenis = new Lenis({ lerp: .13 }), raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf) }; requestAnimationFrame(raf)
}

// Headings are scratched out of the foil when they come into view.
const heads = new IntersectionObserver(all => { for (const x of all) if (x.isIntersecting) { heads.unobserve(x.target); const f = (x.target as unknown as { foil?: Foil }).foil; f?.auto(x.target.tagName === 'H1' ? 760 : 520, arriving && x.target.tagName === 'H1' ? 380 : 60) } }, { threshold: .35 })
document.fonts.ready.then(() => { if (!calm) document.querySelectorAll<HTMLElement>('[data-scratch]').forEach(h => { (h as unknown as { foil: Foil }).foil = new Foil(h); heads.observe(h) }); root.classList.add('ready') })

// The coin.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) {
  const coin = document.createElement('div'); coin.className = 'coin'; coin.setAttribute('aria-hidden', 'true'); coin.innerHTML = '<div><i>?</i><i>!</i></div>'; document.body.append(coin)
  const face = coin.firstElementChild as HTMLElement; let x = -99, y = -99, px = x, py = y, tx = 0, ty = 0, flip = 0, over = false, down = false
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; root.classList.add('coined'); x = e.clientX; y = e.clientY; over = !!(e.target as Element).closest?.('a,button,summary'); const v = Math.hypot(e.movementX, e.movementY); if (v > 34 || (down && v > 3)) crumbs(x, y, 1, .4) }, { passive: true })
  addEventListener('pointerdown', () => { down = true }); addEventListener('pointerup', () => { down = false })
  document.addEventListener('mouseleave', () => root.classList.remove('coined'))
  const spin = () => { const vx = x - px, vy = y - py; px = x; py = y; tx += (Math.max(-50, Math.min(50, vx * 2.4)) - tx) * .16; ty += (Math.max(-50, Math.min(50, vy * 2.4)) - ty) * .16; flip += ((over ? 180 : 0) - flip) * .17; coin.style.transform = `translate(${x}px,${y}px) scale(${down ? .86 : 1})`; face.style.transform = `rotateY(${flip + tx}deg) rotateX(${-ty}deg)`; requestAnimationFrame(spin) }
  spin()
  // Buttons lean towards it.
  addEventListener('pointermove', e => { const b = (e.target as Element).closest?.<HTMLElement>('.btn'); document.querySelectorAll<HTMLElement>('.btn.lean').forEach(o => { if (o !== b) { o.classList.remove('lean'); o.style.translate = '' } }); if (b) { const r = b.getBoundingClientRect(); b.classList.add('lean'); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .09}px ${(e.clientY - r.top - r.height / 2) * .16}px` } }, { passive: true })
}
addEventListener('click', e => { if ((e.target as Element).closest('.btn,.pick')) crumbs(e.clientX, e.clientY, 14) })

const page = document.body.classList[0]
if (page === 'ticket') import('./ticket.ts')
if (page === 'how') import('./how.ts')
if (page === 'certificate') import('./certificate.ts')
if (page === 'audit') import('./audit.ts')
if (page === 'results') import('./results.ts')
