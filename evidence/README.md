# What backs the numbers that eval/ does not cover

## claude-code/

Claude Code with Haiku 5.5 on one local open-source Meko, 23 December 2026. We scripted the prompts. A round is four fresh sessions: Ravi looks the result up and leaves a tip, Mara predicts, Jo saves Ravi's sentence word for word without looking, Nia predicts. The site and `core/stamp.ts` were not involved until all four had finished.

- `*.prompt.txt`: the two lines in that session's CLAUDE.md, then the prompt
- `*.stamp.txt`: what `npm run stamp` printed for the prediction

| Session | Calls that have a name field | Carried the person's own name | Stamp |
|---|---|---|---|
| r2 Ravi | 3 | 3 | |
| r2 Mara | 3 | 3 | [HINTED](claude-code/r2-mara.stamp.txt) |
| r2 Jo | 2 | 2 | |
| r2 Nia | 4 | 4 | [CALLED](claude-code/r2-nia.stamp.txt) |
| r3 Ravi | 3 | 3 | |
| r3 Mara | 3 | 3 | [HINTED](claude-code/r3-mara.stamp.txt) |
| r3 Jo | 2 | 2 | |
| r3 Nia | 7 | 7 | [CALLED](claude-code/r3-nia.stamp.txt) |
| **Total** | **27** | **27** | |

Calls to Meko tools that have no name field are not counted. Two sessions before these are left out of the total. In one we gave only the line about tags. In the other (r1) the CLAUDE.md was not loaded, and none of its 3 calls carried a name.

The full session logs are not here, because they hold paths and settings from our own machine.

## older-tests/

The printed scores of three tests we ran before the scored one. They come from an earlier version of the project, which called itself "Called Shot".

| File | Row on the results page |
|---|---|
| [first-run.txt](older-tests/first-run.txt) | First run: 38 of 39, void |
| [rerun.txt](older-tests/rerun.txt) | Rerun, 40 new stories: 40 of 40, best rival named in advance 31 of 40 |
| [loose-notes.txt](older-tests/loose-notes.txt) | Matching loose notes with a model: 63 of 78, word matching 59 of 78 |

The 33 of 40 beside the rerun is a rule we worked out afterwards. It is not in that output, and its files are not published.

## The tip reader, asked again

After the recording we put the same question from `core/reader.ts` to gpt-oss-120b again, for the ticket's four tips. In the recording it read the tips on 294 and 332, through Groq; Kimi K3.1 read 316 and 381 and was not asked again. These answers came through Bedrock, on 23 December 2026. All four tips do point at a headline, so "neither" is wrong each time.

| Tip on test | Winner | one | two | neither | No answer in 30 s |
|---|---|---|---|---|---|
| 294 | two | 0 | 8 | 0 | 0 |
| 332 | one | 15 | 0 | 3 | 2 |
| 316 | two | 2 | 6 | 0 | 0 |
| 381 | one | 8 | 0 | 0 | 0 |

"One" or "two" both count as a hint, so the 2 answers of "one" on test 316 would not change a stamp. The 3 of "neither" would. `npm run record` stops when it gets one.
