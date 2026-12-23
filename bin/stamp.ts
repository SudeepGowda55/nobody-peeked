// Prints the certificate for one note in a local Meko. usage: npm run stamp -- <note id> [--json]
import fs from 'node:fs'
import os from 'node:os'
import { Meko } from '../core/meko.ts'
import { Registrar, type Note } from '../core/stamp.ts'

const stop = (why: string): never => { console.error(why); process.exit(1) }
const id = process.argv.slice(2).find(a => !a.startsWith('--')) ?? stop('usage: npm run stamp -- <note id> [--json]\nMEKO_URL is http://127.0.0.1:7777 unless set. MEKO_TOKEN is what `meko token` prints.')
if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) stop(`${id} is not a note id. Meko's look like 5fb90d0d-ddb8-4d2b-8faa-4563c9ef2deb.`)
const home = process.env.MEKO_HOME ?? os.homedir() + '/.meko', url = process.env.MEKO_URL ?? 'http://127.0.0.1:7777'
const saved = () => { try { return fs.readFileSync(home + '/client.token', 'utf8').trim() } catch { return stop('No token. Run: MEKO_TOKEN=$(meko token) npm run stamp -- ' + id) } }
const meko = new Meko(url, process.env.MEKO_TOKEN ?? saved())

const packs = await meko.http('GET', '/api/v1/datapacks').catch(() => stop(`No Meko answers at ${url}.`))
if (packs.status !== 200) stop(`Meko refused: ${packs.body?.error?.message ?? packs.status}`)
// No list of names and no model here: any name counts unless it is a shared one, and every tagged tip counts.
const registrar = () => new Registrar(meko, () => true, async () => 'not asked')
let claim: Note | null = null, datapack = ''
for (const p of packs.body.data) if (claim = await registrar().lookup(id, p.datapack_id)) { datapack = p.datapack_id; break }
if (!claim) stop(`No note ${id} in this Meko.`)
if (Date.now() - Date.parse(claim!.updatedAt) > 90 * 864e5) stop('This claim is older than 90 days. Meko deletes its call log after that, so no stamp can be worked out.')

const c = await registrar().stamp(id, datapack)
if (process.argv.includes('--json')) console.log(JSON.stringify(c, null, 1))
else {
  const quote = (s: string) => JSON.stringify(s), time = (t: string) => t.slice(0, 19).replace('T', ' ') + ' UTC'
  console.log(`\n${c.stamp}\n${c.rule}\n`)
  console.log(`The claim: ${quote(c.claim.text)}\n  saved by ${c.claim.agent || 'no name'}, ${time(c.claim.savedAt)}, about test ${c.test || '(no tag)'}\n`)
  for (const b of c.because) console.log(`${b.who} ${b.how}, ${time(b.at)} (Meko call ${b.call}):\n  ${b.words ? quote(b.words) : '(the original words are gone from this note, which was changed later)'}`)
  for (const g of c.gaps) console.log(`Gap, ${g.who}${g.call ? ` (Meko call ${g.call})` : ''}: ${g.why}`)
  if (c.stamp === 'CALLED') console.log(`Shown ${new Set(c.shown.map(n => n.note)).size} notes before this. No result on test ${c.test} reached them, first hand or one step back.`)
  if (c.reader.length) console.log('\nNo model read the tips here, so every tagged tip on this test counts, even one that favours neither side.')
  console.log('\nEach person needs a name of their own, sent as agent_id in every call. Only a list of common shared names is caught (meko_agent, claude_code:myrepo, cursor and the like). Two people sharing any other name count as one person.')
  console.log('\n' + c.limits)
}
