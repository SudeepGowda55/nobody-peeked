// 40 typed tips, labelled by hand before the Reader saw them. The Reader stays only if it gets 36 right. Stories 278-329, never scored.
import fs from 'node:fs'
import { readTip } from '../core/reader.ts'
import { chat, pool, spent } from './llm.ts'
const S = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('stories.json', import.meta.url), 'utf8')).map((s: any) => [s.k, s.h]))
const T: [number, string, 'one' | 'two' | 'neither'][] = [
  [294, 'Go with the cute one, trust me', 'one'],
  [294, 'switzerland all the way', 'two'],
  [294, 'dogs are great', 'neither'],
  [294, 'people love a dog that turns up at school', 'two'],
  [316, 'the kid doing science by accident, 100%', 'one'],
  [316, 'I would pick the one that says what the experiment is', 'two'],
  [316, 'buy milk', 'neither'],
  [316, 'dont do this at home lol', 'neither'],
  [308, 'the one about the book sounds sadder, that wins', 'two'],
  [308, 'last speaker. easy', 'one'],
  [308, 'no idea on this one, both are good', 'neither'],
  [301, 'say shark and people click', 'one'],
  [301, 'the "cannot fathom" one gives you nothing, avoid', 'one'],
  [301, 'hmm the vague one, people will want to know what is being killed', 'two'],
  [328, 'first one!!', 'one'],
  [328, 'second imo', 'two'],
  [328, 'nasa stuff always does well', 'neither'],
  [328, 'the one with the year in it', 'one'],
  [318, 'he holds it in, thats funnier', 'two'],
  [318, 'press conference', 'one'],
  [318, 'Matt Damon is in both so who cares', 'neither'],
  [279, 'the geeky one', 'one'],
  [279, 'whichever compares it with what is in the shops now', 'two'],
  [282, 'born a boy goes at the end, I like that better', 'two'],
  [287, 'boom', 'two'],
  [287, 'the one that says sexist', 'one'],
  [293, 'the sinking country', 'two'],
  [293, 'short and mysterious beats the long one', 'one'],
  [293, 'did you see the speech? so moving', 'neither'],
  [311, 'telling people not to be that person puts them off, take the other', 'one'],
  [312, 'pink bus', 'one'],
  [312, 'anything with john oliver', 'two'],
  [312, 'lunch at 1?', 'neither'],
  [319, 'disco for sure', 'two'],
  [319, 'I would go for the one that praises the ad outright', 'one'],
  [324, 'the one that says dream dog up front gives it away, so the other', 'two'],
  [325, 'numbered list, people cannot resist', 'two'],
  [329, 'song about the environment, sounds like homework. the giggling one', 'two'],
  [329, 'comedians are overrated', 'neither'],
  [315, 'google', 'two'],
]
let right = 0
await pool(T, 4, async ([k, tip, want]) => {
  const got = await readTip(tip, S[k], async p => (await chat('reader-check', 'kimi', [{ role: 'user', content: p }], { max_tokens: 20 })).content)
  got === want ? right++ : console.log('wrong:', k, JSON.stringify(tip), 'want', want, 'got', got)
})
console.log(`Reader right on ${right} of ${T.length} (36 needed) with moonshotai.kimi-k2.5; spent ${spent().toFixed(3)}`)
