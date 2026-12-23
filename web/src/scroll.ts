// Smooth scrolling for the whole site. Every jump goes through here: a browser's own smooth scroll is dropped while this one, or a swipe, is still settling.
import Lenis from 'lenis'
import { calm } from './foil.ts'

const lenis = calm ? undefined : new Lenis({ lerp: .13 })
if (lenis) { const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf) }; requestAnimationFrame(raf) }
export function goTo(to: HTMLElement | number) {
  if (lenis) { lenis.resize(); lenis.scrollTo(to, { force: true }) }
  else if (typeof to === 'number') scrollTo(0, to)
  else to.scrollIntoView()
}
