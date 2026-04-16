# Am I done?

This is a self-check, not a grading rubric. There's no single "correct" answer — different decisions about edge cases are valid. But your implementation should clear these bars.

## Minimum bar

- [ ] `GET /api/incidents` returns valid JSON
- [ ] Every incident has a severity from a consistent, known set (not raw legacy strings)
- [ ] All timestamps are valid ISO 8601 (no unix timestamps, no millisecond-vs-second confusion)
- [ ] No future-dated incidents (or they're flagged/handled — your call, but not silently passed through)
- [ ] Fewer unique incidents than the 20 in the legacy system (duplicates should be handled)
- [ ] No incidents with empty/missing titles passed through unchanged
- [ ] `GET /api/incidents/:id` returns a single incident or 404
- [ ] Your tests pass: `npm test`
- [ ] Your verify script passes: `npm run verify`

## Stretch

- [ ] `POST /api/incidents/sync` triggers a sync and reports results
- [ ] `GET /api/incidents/stats` returns summary statistics
- [ ] Assignees are normalized (emails, usernames, team names → consistent format)
- [ ] Status values are normalized to a clean enum

## The real check

Look at your test suite. Does it encode your decisions about every edge case you found in the data? If someone else ran your scaffolding with a fresh agent session, would they get the same result you did?

If yes — you're done. If not — your tests are your spec, and they need more cases.
