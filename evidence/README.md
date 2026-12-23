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
