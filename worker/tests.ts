// The four tests on the page. Headlines, click rates and result notes come from eval/. The tips are invented and were written in advance.
import fs from 'node:fs'
import { quotes } from '../eval/text.ts'

export type Test = { id: string; headlines: [string, string]; rates: [number, number]; winner: 0 | 1; result: string; tip: string }
export const SOURCE = 'Upworthy Research Archive, CC BY 4.0'
const load = (f: string) => JSON.parse(fs.readFileSync(new URL('../eval/' + f, import.meta.url), 'utf8'))
// swap: which headline comes first means nothing in the archive, and without this the first one would win three times out of four.
const CHOSEN: { id: number; swap?: true; tip: string }[] = [
  { id: 294, tip: "For the dog one I'd go with the schoolroom, it sounds like something is about to happen." },
  { id: 332, tip: "For the penny one I'd take the riddle about money. Bonfires feel like shouting." },
  { id: 316, swap: true, tip: "On the grapes one I'd pick the parent who keeps saying no. Feels like a real kitchen." },
  { id: 381, tip: "For the cable company one I'd go with the late repairman. Everybody has waited in for him." },
]
const stories = load('stories.json'), notes = load('notes.json')
export const TESTS: Test[] = CHOSEN.map(({ id, swap, tip }) => {
  const s = stories.find((s: any) => s.k === id), order = swap ? [1, 0] : [0, 1], copied = quotes(tip, s.h)
  if (copied) throw new Error(`The tip for test ${id} copies "${copied}" from a headline.`)
  return { id: String(id), headlines: order.map(i => s.h[i]) as [string, string], rates: order.map(i => s.r[i]) as [number, number], winner: order.indexOf(s.win) as 0 | 1, result: notes[id].note, tip }
})
