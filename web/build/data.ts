// Reads the recorded runs and the scored claims for the page builder, and stops the build if a certificate no longer matches its fingerprint.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import type { Certificate, Index, Run } from '../src/types.ts'
import { OFF } from '../src/words.ts'

export const RUNS = new URL('../../runs/', import.meta.url)
const read = (f: string) => JSON.parse(fs.readFileSync(new URL(f, RUNS), 'utf8'))
export const index: Index = read('index.json')
export const runs: (Run & { file: string })[] = index.runs.map(r => {
  const run = read(r.file)
  if (createHash('sha256').update(JSON.stringify(run.certificate)).digest('hex') !== run.hash) throw new Error(`${r.file}: the certificate does not match its fingerprint`)
  return { ...run, file: r.file }
})

export const thoughts: Record<string, { steps: string[]; reasoning: string; cut: boolean }> = read('thoughts.json').calls

export type Scored = { test: string; headlines: [string, string]; pick: 0 | 1; winner: 0 | 1; rates: [number, number]; certificate: Certificate; quiet: boolean }
// Three of the invented labmates carried first names from our own team. The site shows other names for them; the saved certificates are unchanged.
const NAMES: Record<string, string> = { 'manvith-main': 'magnolia-main', 'sudeep-main': 'silvester-main', 'twisha-main': 'tamsin-main' }
const as = (n: string) => NAMES[n] ?? n
// Real stories about suicide, race, sexuality, harm to children or somebody's private life. Their stamps and calls are shown, their words are not.
const QUIET = new Set(['194', '197', '200', '205', '207', '209', '213', '214', '221', '224', '230', '232', '233'])
export const scored: Scored[] = read('scored.json').list.map((s: any) => {
  const quiet = QUIET.has(s.test), c: Certificate = s.certificate, w = (t: string) => quiet ? OFF : t
  return {
    test: s.test, headlines: quiet ? [OFF, OFF] : s.headlines, pick: s.pick, winner: s.winner, rates: s.rates, quiet,
    certificate: {
      ...c, claim: { ...c.claim, text: w(c.claim.text) },
      because: c.because.map(b => ({ ...b, who: as(b.who), words: w(b.words) })),
      // Notes about other tests are listed by id only. Many of them carry other people's stories.
      shown: c.shown.map(n => ({ ...n, by: as(n.by), text: n.test === c.test || n.kind === 'house' ? w(n.text) : '' })),
    },
  }
})
