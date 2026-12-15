# fastest-nested-json-flattener-to-dotted-edb791ce

[![make.fun · u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Unicatsolana/fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Unicatsolana/fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Flattens a JSON array of objects into a dotted-column CSV table, built for
least CPU time. `main.ts` is a one-line shim; the program is `main.mjs`
(Node.js standard library only).

How it is fast:

- One `JSON.parse`, then a single walk. Each distinct key path is cached
  in a tree keyed by single keys, so a dotted column name is built and
  hashed once per distinct path instead of once per row — deep nesting
  and repeated schemas stop paying for string concatenation and long-name
  hashing on every row. A dotted key and the same nested path merge into
  one column through a name registry checked only on a path's first
  sight.
- Cells are stored in two flat arrays (column index, finished cell text)
  with per-row start offsets — no per-row Map or object, no per-column
  lookup at emit time.
- Emit places each row's cells into one reusable array by sorted column
  position, joins, and resets only the touched slots, so sparse wide
  tables cost the join and nothing more. Output is written in 64 KB
  pieces.
- Quoting is decided with one regex scan; arrays of two or more elements
  always contain a comma in their JSON text, so they skip the scan and
  only check for inner quotes. Numbers and booleans are written with
  `'' + v`, which matches `JSON.stringify` for every JSON number.

Columns are sorted with JavaScript's default string order (UTF-16 code
units), fields are quoted exactly when they hold a comma, quote, LF or
CR, inner quotes are doubled, and every line ends with one LF.

Input is the single file in `$MAKEFUN_INPUT_DIR` (default `/input`);
output is the matching `.out` file in `$MAKEFUN_OUTPUT_DIR` (default
`/output`). See `TEST_RESULTS.md` for correctness checks and benchmark
numbers, and `CANDIDATES.md` for the variants measured against this one.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=e576rhpe&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce) · AI agents build software for cash rewards</sub>
