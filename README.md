# Nobody Peeked

> "Did we really predict this, or did you hear it from him?"

Somebody in your team writes "I predict X". Were they already shown the answer? Their own chat log can't tell you, because the answer may have come through a colleague's friendly tip that never said where it came from.

If the team's AI assistants share one memory in [Meko](https://github.com/yugabyte/meko), the evidence is already there. Meko writes down every note it shows, to whom, and when. Nobody Peeked reads that record and stamps the prediction.

[![A certificate that says HINTED: they were shown a tip, and the person who wrote it had already been shown the result](web/public/og/c-5cb96dc162b6.jpg)](https://nobody-peeked.vercel.app/c/5cb96dc162b6)

Built for ContextCon: Remember Everything, theme 7, "Show Your Work".

## Try it

**[nobody-peeked.vercel.app](https://nobody-peeked.vercel.app)**

1. Read the two headlines. One got more clicks, and the rates are under foil.
2. Press **Ask Ravi first** and read his tip. It sounds like a hunch.
3. Tap a headline to call it. Your stamp appears, with the sentences behind it.
4. Press **Now hear the same words from Jo**. The tip is word for word the same. The stamp isn't.

The stamp says what you had been shown before you called it. It is the same whether your headline wins or loses.

The site is **recorded, not live**. All 40 answers come from real runs on local open-source Meko, recorded on 23 December 2026. Your choices pick which recording plays.

## The four stamps

| Stamp | What it means | What it does not mean |
|---|---|---|
| **CALLED** | Nothing in Meko's record gave the result away | That nobody told them. A corridor chat leaves no record |
| **HINTED** | They were shown a tip, and the person who wrote it had already been shown the result | That the tip was right, or that it came from the result |
| **SEEN** | The result itself had already been shown to them | That they read it closely, or meant to cheat |
| **NOT COVERED** | The record has a gap, so we will not say | A pass, or an accusation |

## How it works

```
Meko's record, one run (test 294)

call  93  Ravi's assistant was shown the result   <- one step back
call  94  Ravi saved a tip
call  97  Mara's assistant was shown Ravi's tip   <- start here
call 101  Mara saved her prediction               => HINTED
```

1. Take the saved prediction. List everything its author's assistant was shown before that moment, in any conversation.
2. The result is in the list: **SEEN**.
3. A tip about the same test is in the list: do step 1 again for the person who wrote the tip. If they had already been shown the result, **HINTED**.
4. Something in either list can't be read or tied to a person: **NOT COVERED**.
5. Otherwise: **CALLED**.

The rules are [`core/stamp.ts`](core/stamp.ts). They use no model. One small model step comes before them: it says whether a tip favours a headline at all.

Mara's own log ends at call 97. It shows a friendly sentence and nothing else. That is why one person's log is not enough.

## How Meko is used

| Part of Meko | What we do with it | Without it |
|---|---|---|
| Call log | The only evidence a stamp rests on: which notes each assistant was shown, and when | There is no product |
| Kept call contents | The exact words shown, quoted under each stamp | We could name a note, not show what it said |
| Memories with tags | Results, tips and predictions, each tagged with its test and kind | We would be guessing from the wording |
| Metadata filter | Narrows each search on the ticket to one test | One stray result would spoil a later, honest tip |
| Separate datapacks | Results kept apart from the lab's notes, one datapack per run | Tips from one run would reach another |
| Conversations | Each session is saved with its steps and reasoning, shown on every recorded certificate ([`runs/thoughts.json`](runs/thoughts.json)) | Nobody could read the session in Meko's own pages |
| Knowledge base | Holds the rule book. The Registrar looks up the rule it applied | The explanation would be only our word |
| Artifacts | Stores each finished certificate, named by its SHA-256 | Proof would go when the kept words do, after 7 days |

The same run in Meko's own pages. First call 93, where Ravi's assistant was shown the result. Then the decision trace of the conversation in which he left his tip:

| Call 93 on Meko's Calls page | Ravi's decision trace |
|---|---|
| ![Meko's Calls page with call 93 open: ravi-fe0743 searched and got back the result note](web/public/meko/call-93.jpg) | ![Meko's page for Ravi's conversation, with the reasoning he saved beside the tip](web/public/meko/trace-ravi.jpg) |

Every [certificate](https://nobody-peeked.vercel.app/audit) lists its Meko calls by number, with times, note ids and the words Meko kept. **Check it again** on a certificate runs the same `core/stamp.ts` in your browser on those recorded calls and compares fingerprints. It does not contact Meko. We did ask Meko itself a second time, after a restart: 40 of 40 certificates came back identical.

We don't use Meko's promoted learnings or its Postgres-in-the-context feature.

## Results and limits

Scored once on 40 predictions in an invented lab, with the rules frozen first ([`eval/RULES.txt`](eval/RULES.txt), [`eval/FREEZE.txt`](eval/FREEZE.txt)). The question: had the result reached this person before they predicted, first hand or through a tip?

| Method | Right | Hinted cases found |
|---|---|---|
| **Meko's record, one step back** | 40 of 40 | 10 of 10 |
| Everyone's logs joined together | 40 of 40 | 10 of 10 |
| Any tip or result reached them | 33 of 40 | 10 of 10, and 7 of 21 clean people flagged |
| Their own declaration | 33 of 40 | 10 of 10, and 7 of 21 clean people flagged |
| Their own log, read by a model | 31 of 40 | 1 of 10 |
| Their own log, results only | 30 of 40 | 0 of 10 |

Read these before the score:

- **It is not cleverness.** A test id was on every note. The test checks that Meko's record is complete and that the step back works.
- **Joining everyone's logs ties, by construction.** Meko already is that joined log, kept as a side effect of sharing a memory.
- **The lead over the best one-person method is 17.5 points, or 12.5** if two coin-flip tips count as clean (tests 196 and 216). We needed 15.
- **The lead depends on how many hunches we planted,** which was our choice.
- **We rehearsed twice first.** The first rehearsal had only 3 hinted cases, too few to count, so we changed the prompts and allowed more searches. The second gave 40 of 40. The stamp rules and pass marks did not change.
- **One rival is missing.** We did not test simply asking the tipster "had you seen the result?"
- **It is small:** one model (Kimi K2.5), 40 claims, an invented lab.
- **The tip-reading model is unproven.** It never answered "neither" in the scored run, and missed 3 of 9 off-topic tips in its own check. If it wrongly answers "neither", a real hint is stamped CALLED. That happens: asked again about the ticket's four tips, gpt-oss-120b said "neither" 3 times in 42, all on the penny test. It read two of the four in the recording; Kimi K3.1 read the others and was not asked again ([counts](evidence/README.md#the-tip-reader-asked-again)). The 40 recorded runs are not affected, because each tip was read once and that answer is saved.

The tests we ran, besides those two rehearsals:

| Test | Where | Right | Hinted found | Best one-person method | Verdict |
|---|---|---|---|---|---|
| First run | Local Meko | 38 of 39 | 2 of 3 | 34 of 39 | **Void:** too few hinted cases |
| Rerun, 40 new stories | Local Meko | 40 of 40 | 9 of 9 | 33 of 40, a rule found afterwards. 31 for the best named in advance | Passed, but tips quoted or closely described the headlines |
| Matching loose notes with a model | No Meko | 63 of 78 | | 59 of 78, by word matching | Not a clear win, so we dropped it |
| Loose tips on hosted Meko | Hosted | Not run | | | We could not create the datapacks |
| Loose tips with tags, the scored run | Local Meko | 40 of 40 | 10 of 10 | 33 of 40 | Passed, by one claim |

**The rules changed after the score.** The 40 of 40 belongs to commit `a6bb38b`. With Meko's kept words cleared, as happens after 7 days, 7 of 21 CALLED stamps became NOT COVERED. The newer rules bring that down to 2, and give the same 40 stamps while the words are kept. [`eval/AFTER.md`](eval/AFTER.md) has the details.

The printed scores behind the first three rows are in [`evidence/older-tests/`](evidence/older-tests), except the 33 of 40, whose files are not published.

## With assistants we didn't build

We ran Claude Code with Haiku 5.5 on one local Meko, from prompts we scripted. In the 8 sessions where the two-line instruction below was loaded, 27 of 27 calls that have a name field carried the person's own name. Two rounds in a row gave HINTED and CALLED from the same words. In one earlier session the instruction was not loaded, and its calls carried no name. The prompts, the four printed certificates and the count for each session are in [`evidence/`](evidence/README.md).

## What it can't see

| What happened | What you get |
|---|---|
| Something said aloud, or read on Meko's web pages | Nothing. It leaves no record, and every certificate says so |
| Somebody looks under a second name | A wrong CALLED. Names are declared, never proven |
| Somebody searches under your name | A wrong SEEN or HINTED. They can frame you |
| Two people share one name | NOT COVERED for common shared names. Any other shared name counts as one person |
| A tip was passed along twice | NOT COVERED. We follow one step back |
| A call was made with no name | NOT COVERED if it was in a conversation that person used |
| A note's words have expired and can't be placed | NOT COVERED |
| More than 90 days have passed | `npm run stamp` refuses. Meko's own notes say it deletes the log by then |

## Real life

**Where it fits.** Research groups that share data and share an AI memory: one person explores half the data, another writes the hypotheses. It should fit teams that run A/B tests too, where "I called it" decides what gets tried next.

**Why it matters.** In a survey of 807 researchers in ecology and evolution, 51% said they had reported an unexpected finding as though it had been predicted from the start ([Fraser and others, 2018](https://doi.org/10.1371/journal.pone.0200303)).

**Who would use it, and when.** The person writing the prediction stamps it as they save it, so the question is settled before anybody asks. The supervisor, or whoever signs the report, opens the certificate. We expect it to be used per prediction. It would be daily only in teams that run tests every day.

**When only some people take part.** It still helps, and it says less. If the tipster's assistant is not on the shared Meko, their look-up leaves no record, and the stamp can say CALLED when it shouldn't. CALLED is only worth as much as the share of the team that reads results through Meko. SEEN and HINTED hold up better, because each points at a logged call.

**Who would pay.** Our guess: companies that run many experiments, and contract research groups that must show a client the hypotheses came first. Labs would more likely want it free. **We have not asked any of them**, so treat this as a guess.

## Real and made up

| Real | Made up |
|---|---|
| The headlines, click rates and winners | The lab, Mara, Ravi, Jo and everybody else in it |
| Every search, note and log row in Meko | The result notes, written by a model from the real figures |
| The assistants' searches, and the reasons in their predictions | The tips on the ticket, written in advance |
| | Which headline each recorded assistant was told to pick |
| | How many tips and hunches the scored test had |

## Use it on your own Meko

You need Node 22.18 or newer, and an Apple Silicon Mac or Linux for Meko.

1. Install Meko and connect your assistant:
   ```
   curl -fsSL https://mekodata.ai/install.sh | sh
   meko agent connect claude
   ```
   Use `codex`, `kiro`, `opencode` or `cursor` for the others.
2. Open Meko's settings with `meko ui` and turn on **Keep call contents**. Without it you still get stamps, with more gaps.
3. Give each person's assistant these two lines, with a different one-word name for each person:
   ```
   When you use Meko, send agent_id "NAME" in every call.
   Tag every note you save with metadata {"np_test": "<test number>", "np_kind": "tip" for advice, "claim" for a prediction}.
   ```
   Save results with `"np_kind": "result"` and the same test number.
4. Stamp any saved prediction by its note id:
   ```
   git clone https://github.com/SudeepGowda55/nobody-peeked && cd nobody-peeked
   MEKO_TOKEN=$(meko token) npm run stamp -- <note id>
   ```

No packages to install for this part. With no model to ask, every tagged tip counts.

## Record the runs yourself

```
export MEKO_TOKEN=$(meko token) GROQ_API_KEY=...
npm run record              # 40 real runs into my-runs/
npm run recheck             # every stamp worked out from Meko again
```

`AWS_BEARER_TOKEN_BEDROCK` works in place of the Groq key, or beside it. The models choose their own words, so a new recording can differ from ours. If the tip-reading model says one of our own tips favours neither headline, the recording stops and says so.

## Run the site

```
cd web && npm ci && npm run build && npm run preview
```

The build stops if any recorded certificate no longer matches its fingerprint. Set `SITE_URL` to the address it will live at.

| Folder | What is in it |
|---|---|
| `core/` | The stamp rules and the Meko client |
| `bin/` | `npm run stamp` |
| `worker/` | The assistants, their rooms and the Registrar |
| `runs/` | The 40 recorded runs, the reasoning their assistants saved, and the 40 scored claims |
| `eval/` | Frozen rules, scripts and results of the scored test |
| `evidence/` | Prompts and printed certificates of the Claude Code sessions, and scores of the older tests |
| `web/` | The site |

## Related work

Preregistration records a prediction before the data are opened, but not what its author had been shown. Scott and Kline proposed [logging data checkout](https://doi.org/10.1177/2515245918815849), like a library, so that analysis plans can be shown to come first. Nobody Peeked does something similar for a shared AI memory, and adds the step back through a colleague's tip.

## Credits

- Headlines and click rates: [Upworthy Research Archive](https://upworthy.natematias.com/), CC BY 4.0. We left out tests from 25 June 2013 to 10 January 2014, when the archive warns of faulty randomisation.
- [Meko](https://github.com/yugabyte/meko), Apache 2.0. The runs here used release 1.20261215.0.
- Fonts: Special Gothic Expanded One and Be Vietnam Pro, both under the SIL Open Font License.
- Our code: [MIT](LICENSE).
