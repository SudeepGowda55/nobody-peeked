# What changed after the scored run

The run of 23 December 2026 was scored with the stamp rules in commit `a6bb38b`. The rules that ship are newer. **The score (40 of 40) belongs to the old rules.** This page says what changed, why, and what the new rules say about the same 40 claims.

## Why

Meko keeps the exact words of each call for 7 days, then only the fact that the call happened. An independent check cleared those words early. 7 of the 21 CALLED stamps turned into NOT COVERED. No SEEN or HINTED changed. Nothing was wrong with those 7 claims: the old rules needed words that Meko no longer had.

The same check found that two assistants sharing one name, such as `claude_code:myrepo`, could get SEEN for something only the other had read.

## What changed in `core/stamp.ts`

1. **A person's own save no longer counts against them.** Saving a prediction is itself a call. When it ended in the same millisecond as the note's timestamp, it looked like an earlier save.
2. **A saved note is found again after its words expire.** The note itself stays in Meko. We find it by who saved it, in which conversation and when, then read its tag. If two saves overlap, or nothing matches, the stamp is still NOT COVERED.
3. **A shared name gives NOT COVERED, never SEEN.** This covers a blank name, `meko_agent`, anything like `client:project`, and bare client names such as `cursor`. It applies to the person predicting and to the person who left the tip.
4. **With no model to read tips, every tagged tip counts.** `npm run stamp` works this way and says so. The scored run asked a model whether each tip favoured a headline.
5. **The small print is more exact.** It now says that somebody else using your name is not covered, and that listing notes over Meko's REST API leaves no record.

## The same 40 claims, stamped again

Done on a copy of the scored data with `eval/again.ts`. The original was not started.

| | SEEN | HINTED | CALLED | NOT COVERED | Same as the saved certificate |
|---|---|---|---|---|---|
| Scored run | 9 | 10 | 21 | 0 | |
| New rules, words kept | 9 | 10 | 21 | 0 | 40 of 40 |
| New rules, words cleared | 9 | 10 | 19 | 2 | 38 of 40 |

The two that differ are tests **208** and **232**, both CALLED before and NOT COVERED now. In both, one note was opened by its id. Meko's log does not say which note that was, so once the words are gone nobody can tell. No stamp turned into a different finding.

With the words cleared, all 19 SEEN and HINTED certificates still quote the same notes, words and calls.

So the certificate saved at the time is the lasting proof. A later check can only confirm it or say that the record no longer reaches.

## Checks

- `core/check.ts` is unchanged since the freeze and still passes.
- `core/check-after.ts` holds the made-up rows for the new rules.
- The 30 cases of `eval/drill.ts` were played again on the copy with the new rules: 30 of 30 as expected.
