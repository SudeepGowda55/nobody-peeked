// Puts the 40 scored claims of 23 December 2026 into one file for the site, straight from eval/results/main. usage: node worker/scored.ts
// Picks and winners are 0 or 1 here, as in every other file under runs/. The claims' own words count from one.
import fs from 'node:fs'
const dir = new URL('../eval/results/main/', import.meta.url), read = (f: string) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'))
const stories = JSON.parse(fs.readFileSync(new URL('../eval/stories.json', import.meta.url), 'utf8'))
const claims = fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort().map(read).map(({ mekoRecord, ...c }) => ({ ...c, test: String(c.test), pick: c.pick - 1, winner: c.winner - 1, rates: stories.find((s: any) => s.k === c.test).r }))
const s = read('summary.json')
fs.writeFileSync(new URL('../runs/scored.json', import.meta.url), JSON.stringify({ version: 1, scoredOn: '2026-12-23', rules: 'a6bb38b', rulesNote: 'Scored with the stamp rules in commit a6bb38b. The rules that ship are newer and gave the same 40 stamps on the same data while Meko still kept the words. See eval/AFTER.md.', claims: claims.length, stamps: s.stamps, truth: s.truth, right: s.ours.right, list: claims }, null, 1) + '\n')
console.log(claims.length, 'claims', s.stamps)
