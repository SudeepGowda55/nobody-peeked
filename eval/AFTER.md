# What changed after the scored run

The run of 23 December 2026 was scored with the stamp rules in commit `a6bb38b`. The rules that ship are newer. **The score (40 of 40) belongs to the old rules.** This page says what changed, why, and what the new rules say about the same 40 claims.

## Why

Meko can keep the exact words of each call for 7 days. After that it holds only the fact that the call happened, with the ids of the notes a search returned. An independent check cleared those words early. 7 of the 21 CALLED stamps turned into NOT COVERED. No SEEN or HINTED changed. Nothing was wrong with those 7 claims: the old rules needed words that Meko no longer had.

The same check found that two assistants sharing one name, such as `claude_code:myrepo`, could get SEEN for something only the other had read.

A second check, on made-up rows, found four more ways to get a wrong stamp: a tip reworded later, a shared name we hadn't listed, a search sent without a name, and a result saved at the same moment as the prediction. Points 1, 3, 4 and 5 deal with them, and say what is still open. None of them happens in the 40 scored claims.

## What changed in `core/stamp.ts`

1. **A person's own save no longer counts against them.** Saving a prediction is itself a call. When it ended in the same millisecond as the note's timestamp, it looked like an earlier save. Now the call that saved the prediction or tip is recognised by the note's id, or, once the words have expired, by who saved it, where and when. Any other save still running at that moment is a gap.
2. **A saved note is found again after its words expire.** The note itself stays in Meko unless somebody deletes it. We find it by who saved it, in which conversation and when, then read its tag. If two saves in that conversation overlap, or there isn't exactly one match, that is a gap.
3. **A note changed later is never quoted as the words shown.** Meko lets people reword a note. Once the original words have expired, a tip or prediction that was reworded after it was shown is a gap. A result reworded later can still give SEEN, because rewording doesn't change its tag, but the certificate says the original words are gone. The same goes for a result that a person saved themselves.
4. **Common shared names give NOT COVERED.** The list has a blank name, `meko_agent`, anything with a colon such as `claude_code:myrepo`, common client names such as `cursor`, `gemini_cli` or `claude-code/myrepo`, and stock words such as `assistant`. Capitals, spaces, `-`, `_` and `/` make no difference. It applies to the person predicting and to the person who left the tip. **Only listed names are caught.** Two people sharing any other name count as one person, and that can give a wrong SEEN, so each person needs a name of their own.
5. **A call without a name is a gap when it is in a conversation the person used.** Meko logs a search sent with no name as `meko_agent`. If it is in the same conversation as the prediction or the tip, it may have been theirs, so the stamp is NOT COVERED unless the record already shows SEEN or HINTED. In any other conversation it can't be tied to anybody. Then the stamp can be a wrong CALLED, and the small print on every certificate says so.
6. **Gaps stay on SEEN and HINTED certificates too,** including gaps in the tipster's record. `npm run stamp` prints them.
7. **With no model to read tips, every tagged tip counts.** `npm run stamp` works this way and says so. The scored run asked a model whether each tip favoured a headline.
8. **The small print is more exact.** It now also names somebody else using your name, listing notes over Meko's REST API, searches without a name, and calls older than 90 days.

## The same 40 claims, stamped again

Done on a copy of the scored data. The original was not started.

| | SEEN | HINTED | CALLED | NOT COVERED | Same as the saved certificate |
|---|---|---|---|---|---|
| Scored run | 9 | 10 | 21 | 0 | |
| New rules, words kept | 9 | 10 | 21 | 0 | 40 of 40 |
| New rules, words cleared | 9 | 10 | 19 | 2 | 38 of 40 |

The two that differ are tests **208** and **232**, both CALLED before and NOT COVERED now. In both, one note was opened by its id. Meko's log does not say which note that was, so once the words are gone the log can't tell us. No stamp turned into a different finding.

With the words cleared, all 19 SEEN and HINTED certificates still quote the same notes, words and calls. Three of them (199, 207 and 227) now also list a gap: a note opened by its id.

## How long a stamp can be checked again

The certificate saved at the time is the lasting proof. Meko's own database notes say calls older than 90 days are deleted (read there, not tested). A stamp worked out from a log with missing rows can be wrong. `npm run stamp` refuses a prediction older than 90 days. A younger one can still miss a call that is already past 90 days.

## Checks

- `core/check.ts` is unchanged since the freeze and still passes.
- `core/check-after.ts` holds the made-up rows for the new rules, and passes.
- The 30 cases of `eval/drill.ts` were played again on another copy with these rules: 30 of 30 as expected. That includes the known holes, which still give the wrong stamp we expect.
- Rewording, calls without a name and saves at the same moment were also played on a real local Meko, with words kept and with words cleared. No real assistant was involved in those.
